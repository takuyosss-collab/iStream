import { createClient, SupabaseClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

// 优先读取 .env.local，如果存在的话
dotenv.config({ path: ".env.local" });
// 继续读取普通的 .env 作为 fallback
dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Supabase configuration missing!");
  console.error("SUPABASE_URL:", supabaseUrl ? "Defined" : "MISSING");
  console.error("SUPABASE_SERVICE_ROLE_KEY:", supabaseKey ? "Defined" : "MISSING");
}

export const supabase: SupabaseClient = createClient(supabaseUrl || "", supabaseKey || "");

/**
 * 集合名到数据库表名的映射
 */
export const COLLECTION_TABLE_MAP: Record<string, string> = {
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
 */
export const DEFAULT_EXAMPLE_SCRIPTS = [
  {
    scene: "拒绝不合理加班",
    text: "“我很重视这项工作，但目前我的精力已经饱和。为了保证产出质量，我建议明天早上再处理，或者我们重新排一下优先级？”",
    color: "border-primary",
    text_color: "text-primary",
    is_example: true,
  },
  {
    scene: "应对否定评价",
    text: "“谢谢你的反馈。我希望能更具体地了解哪些部分需要改进，这样我可以更有针对性地调整方案。”",
    color: "border-secondary",
    text_color: "text-secondary",
    is_example: true,
  },
];

/**
 * 将数据库行的 snake_case 字段转换为前端所需的 camelCase 字段
 */
export function toCamelCase(row: Record<string, any>): Record<string, any> {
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
export function toSnakeCase(data: Record<string, any>): Record<string, any> {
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
