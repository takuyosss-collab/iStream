import express from "express";
import { createServer as createViteServer } from "vite";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

// 优先读取 .env.local，如果存在的话
dotenv.config({ path: ".env.local" });
// 继续读取普通的 .env 作为 fallback
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Supabase 客户端初始化
// NOTE: 使用 service_role_key 绕过 RLS，适合后端服务端调用
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("缺少 SUPABASE_URL 或 SUPABASE_SERVICE_ROLE_KEY 环境变量");
  process.exit(1);
}

const supabase: SupabaseClient = createClient(supabaseUrl, supabaseKey);

/**
 * 集合名到数据库表名的映射
 * NOTE: 前端使用 camelCase 集合名，数据库使用 snake_case 表名
 */
const COLLECTION_TABLE_MAP: Record<string, string> = {
  gratitudes: "gratitudes",
  moments: "moments",
  mindFlow: "mind_flows",
  goals: "goals",
  scripts: "scripts",
  anchors: "anchors",
  vision: "visions",
  streak: "streaks",
};

/**
 * 默认的示例沟通剧本
 * NOTE: 新用户注册时插入到 scripts 表
 */
const DEFAULT_EXAMPLE_SCRIPTS = [
  {
    scene: "拒绝不合理加班",
    text: "\u201c我很重视这项工作，但目前我的精力已经饱和。为了保证产出质量，我建议明天早上再处理，或者我们重新排一下优先级？\u201d",
    color: "border-primary",
    text_color: "text-primary",
    is_example: true,
  },
  {
    scene: "应对否定评价",
    text: "\u201c谢谢你的反馈。我希望能更具体地了解哪些部分需要改进，这样我可以更有针对性地调整方案。\u201d",
    color: "border-secondary",
    text_color: "text-secondary",
    is_example: true,
  },
];

/**
 * 将数据库行的 snake_case 字段转换为前端所需的 camelCase 字段
 */
function toCamelCase(row: Record<string, any>): Record<string, any> {
  const mapping: Record<string, string> = {
    user_id: "userId",
    image_url: "imageUrl",
    created_at: "createdAt",
    updated_at: "updatedAt",
    text_color: "textColor",
    is_example: "isExample",
  };
  const result: Record<string, any> = {};
  for (const [key, value] of Object.entries(row)) {
    const camelKey = mapping[key] || key;
    result[camelKey] = value;
  }
  return result;
}

/**
 * 将前端 camelCase 字段转换为数据库 snake_case 字段
 */
function toSnakeCase(data: Record<string, any>): Record<string, any> {
  const mapping: Record<string, string> = {
    userId: "user_id",
    imageUrl: "image_url",
    createdAt: "created_at",
    updatedAt: "updated_at",
    textColor: "text_color",
    isExample: "is_example",
  };
  const result: Record<string, any> = {};
  for (const [key, value] of Object.entries(data)) {
    const snakeKey = mapping[key] || key;
    result[snakeKey] = value;
  }
  return result;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "50mb" }));

  // ===== API Routes =====

  /**
   * POST /api/login
   * 登录或注册用户（基于用户名的简单认证）
   */
  app.post("/api/login", async (req, res) => {
    const { username } = req.body;
    if (!username) return res.status(400).json({ error: "Username required" });

    try {
      // 尝试查找已存在的用户
      const { data: existingUser } = await supabase
        .from("users")
        .select("*")
        .eq("username", username)
        .single();

      if (existingUser) {
        return res.json({
          id: existingUser.id,
          username: existingUser.username,
        });
      }

      // 创建新用户
      const { data: newUser, error: insertError } = await supabase
        .from("users")
        .insert({ username })
        .select()
        .single();

      if (insertError) throw insertError;

      // 为新用户初始化默认数据
      const userId = newUser.id;

      // 插入默认示例剧本
      const exampleScripts = DEFAULT_EXAMPLE_SCRIPTS.map((s) => ({
        ...s,
        user_id: userId,
      }));
      await supabase.from("scripts").insert(exampleScripts);

      // 初始化锚点状态
      await supabase.from("anchors").insert({
        user_id: userId,
        data: { water: false, meal: false, sleep: false, sun: false },
      });

      // 初始化愿景
      await supabase.from("visions").insert({
        user_id: userId,
        text: "",
        progress: 0,
      });

      // 初始化打卡天数
      await supabase.from("streaks").insert({
        user_id: userId,
        count: 0,
      });

      res.json({ id: newUser.id, username: newUser.username });
    } catch (error: any) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * GET /api/data/:userId
   * 获取用户全部数据，聚合返回
   * NOTE: 并行查询所有表以提升性能
   */
  app.get("/api/data/:userId", async (req, res) => {
    const { userId } = req.params;

    try {
      // 并行查询所有关联数据
      const [
        gratitudesRes,
        momentsRes,
        mindFlowRes,
        anchorsRes,
        goalsRes,
        visionRes,
        scriptsRes,
        exampleScriptsRes,
        streakRes,
      ] = await Promise.all([
        supabase
          .from("gratitudes")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: true }),
        supabase
          .from("moments")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: true }),
        supabase
          .from("mind_flows")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: true }),
        supabase.from("anchors").select("*").eq("user_id", userId).single(),
        supabase
          .from("goals")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: true }),
        supabase.from("visions").select("*").eq("user_id", userId).single(),
        supabase
          .from("scripts")
          .select("*")
          .eq("user_id", userId)
          .eq("is_example", false)
          .order("created_at", { ascending: true }),
        supabase
          .from("scripts")
          .select("*")
          .eq("user_id", userId)
          .eq("is_example", true)
          .order("created_at", { ascending: true }),
        supabase.from("streaks").select("*").eq("user_id", userId).single(),
      ]);

      const result = {
        gratitudes: (gratitudesRes.data || []).map(toCamelCase),
        moments: (momentsRes.data || []).map(toCamelCase),
        mindFlow: (mindFlowRes.data || []).map(toCamelCase),
        anchors: anchorsRes.data?.data || {
          water: false,
          meal: false,
          sleep: false,
          sun: false,
        },
        goals: (goalsRes.data || []).map(toCamelCase),
        vision: visionRes.data
          ? { text: visionRes.data.text, progress: visionRes.data.progress }
          : { text: "", progress: 0 },
        scripts: (scriptsRes.data || []).map(toCamelCase),
        exampleScripts: (exampleScriptsRes.data || []).map(toCamelCase),
        streak: streakRes.data?.count || 0,
      };

      res.json(result);
    } catch (error: any) {
      console.error("Get data error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * POST /api/data/:userId/:collection
   * 新增或更新集合数据
   * NOTE: anchors、vision、streak 为单条记录，使用 upsert
   */
  app.post("/api/data/:userId/:collection", async (req, res) => {
    const { userId, collection } = req.params;
    const { data } = req.body;
    const tableName = COLLECTION_TABLE_MAP[collection];

    if (!tableName) {
      return res.status(400).json({ error: `Unknown collection: ${collection}` });
    }

    try {
      if (collection === "anchors") {
        // 锚点状态：upsert 到 anchors 表
        const { error } = await supabase
          .from("anchors")
          .upsert(
            { user_id: userId, data, updated_at: new Date().toISOString() },
            { onConflict: "user_id" }
          );
        if (error) throw error;
      } else if (collection === "vision") {
        // 长期愿景：upsert 到 visions 表
        const { error } = await supabase
          .from("visions")
          .upsert(
            {
              user_id: userId,
              text: data.text,
              progress: data.progress || 0,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id" }
          );
        if (error) throw error;
      } else if (collection === "streak") {
        // 打卡天数：upsert 到 streaks 表
        const { error } = await supabase
          .from("streaks")
          .upsert(
            {
              user_id: userId,
              count: data,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id" }
          );
        if (error) throw error;
      } else {
        // 普通集合：插入新记录
        const insertData = toSnakeCase({
          ...data,
          user_id: userId,
        });
        // 移除前端传递的 id 字段，让数据库自动生成 UUID
        delete insertData.id;

        const { error } = await supabase.from(tableName).insert(insertData);
        if (error) throw error;
      }

      res.json({ success: true });
    } catch (error: any) {
      console.error("Post data error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * PUT /api/data/:userId/:collection/:id
   * 更新指定集合中的指定记录
   */
  app.put("/api/data/:userId/:collection/:id", async (req, res) => {
    const { userId, collection, id } = req.params;
    const { data } = req.body;
    const tableName = COLLECTION_TABLE_MAP[collection];

    if (!tableName) {
      return res.status(400).json({ error: `Unknown collection: ${collection}` });
    }

    try {
      const updateData = toSnakeCase(data);
      // 防止意外覆盖关键字段
      delete updateData.id;
      delete updateData.user_id;

      const { error, count } = await supabase
        .from(tableName)
        .update(updateData)
        .eq("id", id)
        .eq("user_id", userId);

      if (error) throw error;

      res.json({ success: true });
    } catch (error: any) {
      console.error("Update data error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * DELETE /api/data/:userId/:collection/:id
   * 删除指定集合中的指定记录
   */
  app.delete("/api/data/:userId/:collection/:id", async (req, res) => {
    const { userId, collection, id } = req.params;
    const tableName = COLLECTION_TABLE_MAP[collection];

    if (!tableName) {
      return res.status(400).json({ error: `Unknown collection: ${collection}` });
    }

    try {
      const { error } = await supabase
        .from(tableName)
        .delete()
        .eq("id", id)
        .eq("user_id", userId);

      if (error) throw error;

      res.json({ success: true });
    } catch (error: any) {
      console.error("Delete data error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // ===== Vite 开发服务器中间件 =====
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
