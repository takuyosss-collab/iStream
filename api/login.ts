import { supabase, DEFAULT_EXAMPLE_SCRIPTS } from "../src/lib/db.js";

/**
 * Vercel Handler: POST /api/login
 * 登录或注册用户（基于用户名的简单认证）
 */
export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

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
}
