-- ============================================================
-- 心漫流 iStream — Supabase 数据库建表脚本
-- 在 Supabase Dashboard → SQL Editor 中执行
-- ============================================================

-- 1. 用户表
CREATE TABLE IF NOT EXISTS users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. 感恩记录表（每日三件好事）
CREATE TABLE IF NOT EXISTS gratitudes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  items JSONB NOT NULL DEFAULT '[]',
  archived BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. 幸福时刻表（存储 base64 图片）
CREATE TABLE IF NOT EXISTS moments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. 心迹流转记录表
CREATE TABLE IF NOT EXISTS mind_flows (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  icon TEXT DEFAULT 'sentiment_satisfied',
  color TEXT DEFAULT 'text-primary',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. 自愈锚点状态表（JSON 存储打卡状态）
-- NOTE: 每用户一条，使用 upsert
CREATE TABLE IF NOT EXISTS anchors (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  data JSONB NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. 短期目标表
CREATE TABLE IF NOT EXISTS goals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  progress TEXT DEFAULT '进行中',
  completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. 长期愿景表（每用户一条，使用 upsert）
CREATE TABLE IF NOT EXISTS visions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  text TEXT DEFAULT '',
  progress INTEGER DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. 沟通剧本表
CREATE TABLE IF NOT EXISTS scripts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scene TEXT NOT NULL,
  text TEXT NOT NULL,
  color TEXT DEFAULT 'border-primary',
  text_color TEXT DEFAULT 'text-primary',
  is_example BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. 打卡连续天数表（每用户一条，使用 upsert）
CREATE TABLE IF NOT EXISTS streaks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  count INTEGER DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 索引（提升按 user_id 查询性能）
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_gratitudes_user ON gratitudes(user_id);
CREATE INDEX IF NOT EXISTS idx_moments_user ON moments(user_id);
CREATE INDEX IF NOT EXISTS idx_mind_flows_user ON mind_flows(user_id);
CREATE INDEX IF NOT EXISTS idx_goals_user ON goals(user_id);
CREATE INDEX IF NOT EXISTS idx_scripts_user ON scripts(user_id);

-- ============================================================
-- Row Level Security（RLS）
-- NOTE: 由于我们使用 service_role_key 从后端访问，
--       RLS 在 service_role 下会被绕过。
--       如果以后改为直接从前端用 anon key 访问，
--       需要启用并配置 RLS 策略。
-- ============================================================
-- 以下为预留的 RLS 策略模板（当前注释状态）：
-- ALTER TABLE users ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE gratitudes ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE moments ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE mind_flows ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE anchors ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE goals ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE visions ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE scripts ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE streaks ENABLE ROW LEVEL SECURITY;
