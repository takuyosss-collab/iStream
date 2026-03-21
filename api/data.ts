import { supabase, toCamelCase } from "../src/lib/db.js";

/**
 * Vercel Handler: GET /api/data/:userId
 * 获取用户全部数据，聚合返回
 */
export default async function handler(req: any, res: any) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Vercel routes parameters might come from query or we might need a specific structure
  // For /api/data?userId=xxx or similar. But the frontend uses /api/data/${userId}
  // Vercel support dynamic path if the file is api/data/[userId].ts
  // Let's use query for now or handle the path manually if possible.
  // Actually, Vercel allows req.query to contain path params if configured in vercel.json
  // But without vercel.json, if I name it api/data.ts, then it's /api/data.
  // Let's check how the frontend calls it.
  
  const { userId } = req.query;
  
  if (!userId) {
    return res.status(400).json({ error: "userId is required" });
  }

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
}
