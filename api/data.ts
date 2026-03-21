import { supabase, toCamelCase } from "../src/lib/db.js";

export default async function handler(req: any, res: any) {
  console.log("Get data request received:", req.query);
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });

  const { userId } = req.query;
  if (!userId) return res.status(400).json({ error: "userId is required" });

  try {
    const [gRes, mRes, mfRes, aRes, goRes, vRes, sRes, esRes, stRes] = await Promise.all([
      supabase.from("gratitudes").select("*").eq("user_id", userId).order("created_at"),
      supabase.from("moments").select("*").eq("user_id", userId).order("created_at"),
      supabase.from("mind_flows").select("*").eq("user_id", userId).order("created_at"),
      supabase.from("anchors").select("*").eq("user_id", userId).single(),
      supabase.from("goals").select("*").eq("user_id", userId).order("created_at"),
      supabase.from("visions").select("*").eq("user_id", userId).single(),
      supabase.from("scripts").select("*").eq("user_id", userId).eq("is_example", false),
      supabase.from("scripts").select("*").eq("user_id", userId).eq("is_example", true),
      supabase.from("streaks").select("*").eq("user_id", userId).single(),
    ]);

    res.json({
      gratitudes: (gRes.data || []).map(toCamelCase),
      moments: (mRes.data || []).map(toCamelCase),
      mindFlow: (mfRes.data || []).map(toCamelCase),
      anchors: aRes.data?.data || { water: false, meal: false, sleep: false, sun: false },
      goals: (goRes.data || []).map(toCamelCase),
      vision: vRes.data ? { text: vRes.data.text, progress: vRes.data.progress } : { text: "", progress: 0 },
      scripts: (sRes.data || []).map(toCamelCase),
      exampleScripts: (esRes.data || []).map(toCamelCase),
      streak: stRes.data?.count || 0,
    });
  } catch (error: any) {
    console.error("Get data error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
}
