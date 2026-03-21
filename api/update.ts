import { supabase, COLLECTION_TABLE_MAP, toSnakeCase } from "../src/lib/db.js";

export default async function handler(req: any, res: any) {
  console.log("Update request received:", req.method, req.query, req.body);
  const { userId, collection, id } = req.query;
  if (!userId || !collection) return res.status(400).json({ error: "Missing params" });

  const tableName = COLLECTION_TABLE_MAP[collection];
  if (!tableName) return res.status(400).json({ error: "Unknown collection" });

  try {
    if (req.method === "POST") {
      const { data } = req.body;
      if (collection === "anchors") {
        await supabase.from("anchors").upsert({ user_id: userId, data, updated_at: new Date().toISOString() });
      } else if (collection === "vision") {
        await supabase.from("visions").upsert({ user_id: userId, text: data.text, progress: data.progress || 0 });
      } else if (collection === "streak") {
        await supabase.from("streaks").upsert({ user_id: userId, count: data });
      } else {
        const insertData = toSnakeCase({ ...data, user_id: userId });
        delete insertData.id;
        await supabase.from(tableName).insert(insertData);
      }
    } else if (req.method === "PUT") {
      const updateData = toSnakeCase(req.body.data);
      delete updateData.id;
      delete updateData.user_id;
      await supabase.from(tableName).update(updateData).eq("id", id).eq("user_id", userId);
    } else if (req.method === "DELETE") {
      await supabase.from(tableName).delete().eq("id", id).eq("user_id", userId);
    }
    res.json({ success: true });
  } catch (error: any) {
    console.error("Update error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
}
