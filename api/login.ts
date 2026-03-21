import { supabase, DEFAULT_EXAMPLE_SCRIPTS } from "../src/lib/db.js";

export default async function handler(req: any, res: any) {
  console.log("Login request received:", req.method, req.body);
  
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { username } = req.body;
  if (!username) return res.status(400).json({ error: "Username required" });

  try {
    const { data: existingUser } = await supabase
      .from("users")
      .select("*")
      .eq("username", username)
      .single();

    if (existingUser) {
      return res.json({ id: existingUser.id, username: existingUser.username });
    }

    const { data: newUser, error: insertError } = await supabase
      .from("users")
      .insert({ username })
      .select()
      .single();

    if (insertError) throw insertError;

    const userId = newUser.id;
    const exampleScripts = DEFAULT_EXAMPLE_SCRIPTS.map((s) => ({ ...s, user_id: userId }));
    await supabase.from("scripts").insert(exampleScripts);

    await supabase.from("anchors").insert({
      user_id: userId,
      data: { water: false, meal: false, sleep: false, sun: false },
    });

    await supabase.from("visions").insert({ user_id: userId, text: "", progress: 0 });
    await supabase.from("streaks").insert({ user_id: userId, count: 0 });

    res.json({ id: newUser.id, username: newUser.username });
  } catch (error: any) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
}
