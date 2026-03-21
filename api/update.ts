import { supabase, COLLECTION_TABLE_MAP, toSnakeCase } from "../src/lib/db.js";

/**
 * Vercel Handler: POST/PUT/DELETE /api/update
 * 统一处理数据更新逻辑
 */
export default async function handler(req: any, res: any) {
  const { userId, collection, id } = req.query;

  if (!userId || !collection) {
    return res.status(400).json({ error: "userId and collection are required" });
  }

  const tableName = COLLECTION_TABLE_MAP[collection];
  if (!tableName) {
    return res.status(400).json({ error: `Unknown collection: ${collection}` });
  }

  try {
    if (req.method === "POST") {
      const { data } = req.body;
      
      if (collection === "anchors") {
        const { error } = await supabase
          .from("anchors")
          .upsert(
            { user_id: userId, data, updated_at: new Date().toISOString() },
            { onConflict: "user_id" }
          );
        if (error) throw error;
      } else if (collection === "vision") {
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
        const insertData = toSnakeCase({
          ...data,
          user_id: userId,
        });
        delete insertData.id;
        const { error } = await supabase.from(tableName).insert(insertData);
        if (error) throw error;
      }
      return res.json({ success: true });

    } else if (req.method === "PUT") {
      if (!id) return res.status(400).json({ error: "id is required for PUT" });
      const { data } = req.body;
      const updateData = toSnakeCase(data);
      delete updateData.id;
      delete updateData.user_id;

      const { error } = await supabase
        .from(tableName)
        .update(updateData)
        .eq("id", id)
        .eq("user_id", userId);

      if (error) throw error;
      return res.json({ success: true });

    } else if (req.method === "DELETE") {
      if (!id) return res.status(400).json({ error: "id is required for DELETE" });
      const { error } = await supabase
        .from(tableName)
        .delete()
        .eq("id", id)
        .eq("user_id", userId);

      if (error) throw error;
      return res.json({ success: true });
    }

    res.status(405).json({ error: "Method not allowed" });
  } catch (error: any) {
    console.error("Update data error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
}
