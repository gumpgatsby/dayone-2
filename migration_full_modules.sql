-- DayOne 2.0 完整模块增量迁移
-- 可重复执行；只新增缺失表/字段、索引、RLS 策略与权限，不删除任何用户数据。

-- 任务与习惯
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS status text DEFAULT 'pending';
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS due_at timestamptz;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS priority text DEFAULT 'medium';
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS category text;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
ALTER TABLE public.habits ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE public.habits ADD COLUMN IF NOT EXISTS target_count integer DEFAULT 1;
ALTER TABLE public.habits ADD COLUMN IF NOT EXISTS color text;
ALTER TABLE public.habits ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
CREATE TABLE IF NOT EXISTS public.habit_logs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 habit_id uuid NOT NULL REFERENCES public.habits(id) ON DELETE CASCADE, log_date date NOT NULL DEFAULT CURRENT_DATE,
 count integer NOT NULL DEFAULT 1, note text, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id,habit_id,log_date)
);
ALTER TABLE public.habit_logs ADD COLUMN IF NOT EXISTS log_date date DEFAULT CURRENT_DATE;
ALTER TABLE public.habit_logs ADD COLUMN IF NOT EXISTS count integer DEFAULT 1;
ALTER TABLE public.habit_logs ADD COLUMN IF NOT EXISTS note text;
ALTER TABLE public.habit_logs ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();

-- 专注记录
ALTER TABLE public.focus_sessions ADD COLUMN IF NOT EXISTS title text;
ALTER TABLE public.focus_sessions ADD COLUMN IF NOT EXISTS started_at timestamptz;
ALTER TABLE public.focus_sessions ADD COLUMN IF NOT EXISTS ended_at timestamptz;
ALTER TABLE public.focus_sessions ADD COLUMN IF NOT EXISTS duration_seconds integer DEFAULT 0;
ALTER TABLE public.focus_sessions ADD COLUMN IF NOT EXISTS status text DEFAULT 'completed';
ALTER TABLE public.focus_sessions ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();

-- 科研项目、日志与文献
ALTER TABLE public.research_projects ADD COLUMN IF NOT EXISTS title text;
ALTER TABLE public.research_projects ADD COLUMN IF NOT EXISTS status text DEFAULT 'active';
ALTER TABLE public.research_projects ADD COLUMN IF NOT EXISTS start_date date;
ALTER TABLE public.research_projects ADD COLUMN IF NOT EXISTS end_date date;
ALTER TABLE public.research_projects ADD COLUMN IF NOT EXISTS progress integer DEFAULT 0;
ALTER TABLE public.research_projects ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE public.research_projects ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
CREATE TABLE IF NOT EXISTS public.research_logs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 project_id uuid REFERENCES public.research_projects(id) ON DELETE SET NULL, title text NOT NULL,
 log_date date DEFAULT CURRENT_DATE, stage text, content text, created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.research_logs ADD COLUMN IF NOT EXISTS project_id uuid REFERENCES public.research_projects(id) ON DELETE SET NULL;
ALTER TABLE public.research_logs ADD COLUMN IF NOT EXISTS title text;
ALTER TABLE public.research_logs ADD COLUMN IF NOT EXISTS log_date date DEFAULT CURRENT_DATE;
ALTER TABLE public.research_logs ADD COLUMN IF NOT EXISTS stage text;
ALTER TABLE public.research_logs ADD COLUMN IF NOT EXISTS content text;
ALTER TABLE public.research_logs ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
CREATE TABLE IF NOT EXISTS public.research_references (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 project_id uuid REFERENCES public.research_projects(id) ON DELETE SET NULL, title text NOT NULL,
 authors text, journal text, year integer, doi text, url text, notes text, created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.research_references ADD COLUMN IF NOT EXISTS project_id uuid REFERENCES public.research_projects(id) ON DELETE SET NULL;
ALTER TABLE public.research_references ADD COLUMN IF NOT EXISTS title text;
ALTER TABLE public.research_references ADD COLUMN IF NOT EXISTS authors text;
ALTER TABLE public.research_references ADD COLUMN IF NOT EXISTS journal text;
ALTER TABLE public.research_references ADD COLUMN IF NOT EXISTS year integer;
ALTER TABLE public.research_references ADD COLUMN IF NOT EXISTS doi text;
ALTER TABLE public.research_references ADD COLUMN IF NOT EXISTS url text;
ALTER TABLE public.research_references ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE public.research_references ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();

-- 恋爱纪念册扩展
ALTER TABLE public.love_moments ADD COLUMN IF NOT EXISTS title text;
ALTER TABLE public.love_moments ADD COLUMN IF NOT EXISTS happened_at timestamptz;
ALTER TABLE public.love_moments ADD COLUMN IF NOT EXISTS location_name text;
ALTER TABLE public.love_moments ADD COLUMN IF NOT EXISTS story text;
ALTER TABLE public.love_moments ADD COLUMN IF NOT EXISTS mood text;
ALTER TABLE public.love_moments ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
CREATE TABLE IF NOT EXISTS public.love_places (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 name text NOT NULL, address text, visited_at date, rating integer, notes text, created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.love_places ADD COLUMN IF NOT EXISTS name text;
ALTER TABLE public.love_places ADD COLUMN IF NOT EXISTS address text;
ALTER TABLE public.love_places ADD COLUMN IF NOT EXISTS visited_at date;
ALTER TABLE public.love_places ADD COLUMN IF NOT EXISTS rating integer;
ALTER TABLE public.love_places ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE public.love_places ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
CREATE TABLE IF NOT EXISTS public.love_anniversaries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 title text NOT NULL, anniversary_date date NOT NULL, repeat_yearly boolean DEFAULT true, notes text, created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.love_anniversaries ADD COLUMN IF NOT EXISTS title text;
ALTER TABLE public.love_anniversaries ADD COLUMN IF NOT EXISTS anniversary_date date;
ALTER TABLE public.love_anniversaries ADD COLUMN IF NOT EXISTS repeat_yearly boolean DEFAULT true;
ALTER TABLE public.love_anniversaries ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE public.love_anniversaries ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
CREATE TABLE IF NOT EXISTS public.date_ideas (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 title text NOT NULL, category text, estimated_cost text, notes text, created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.date_ideas ADD COLUMN IF NOT EXISTS title text;
ALTER TABLE public.date_ideas ADD COLUMN IF NOT EXISTS category text;
ALTER TABLE public.date_ideas ADD COLUMN IF NOT EXISTS estimated_cost text;
ALTER TABLE public.date_ideas ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE public.date_ideas ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
CREATE TABLE IF NOT EXISTS public.date_plans (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 title text NOT NULL, plan_date date, location text, status text DEFAULT '想去', details text, created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.date_plans ADD COLUMN IF NOT EXISTS title text;
ALTER TABLE public.date_plans ADD COLUMN IF NOT EXISTS plan_date date;
ALTER TABLE public.date_plans ADD COLUMN IF NOT EXISTS location text;
ALTER TABLE public.date_plans ADD COLUMN IF NOT EXISTS status text DEFAULT '想去';
ALTER TABLE public.date_plans ADD COLUMN IF NOT EXISTS details text;
ALTER TABLE public.date_plans ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
CREATE TABLE IF NOT EXISTS public.love_wishlist (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 title text NOT NULL, target_date date, status text DEFAULT '想做', notes text, created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.love_wishlist ADD COLUMN IF NOT EXISTS title text;
ALTER TABLE public.love_wishlist ADD COLUMN IF NOT EXISTS target_date date;
ALTER TABLE public.love_wishlist ADD COLUMN IF NOT EXISTS status text DEFAULT '想做';
ALTER TABLE public.love_wishlist ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE public.love_wishlist ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();

-- 所有模块统一开启行级安全；每个用户只能访问自己的记录。
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['tasks','habits','habit_logs','focus_sessions','research_projects','research_logs','research_references','love_moments','love_places','love_anniversaries','date_ideas','date_plans','love_wishlist'] LOOP
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I',t||'_dayone_select',t);
  EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I',t||'_dayone_insert',t);
  EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I',t||'_dayone_update',t);
  EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I',t||'_dayone_delete',t);
  EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (user_id = auth.uid())',t||'_dayone_select',t);
  EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid())',t||'_dayone_insert',t);
  EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid())',t||'_dayone_update',t);
  EXECUTE format('CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (user_id = auth.uid())',t||'_dayone_delete',t);
 END LOOP;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasks,public.habits,public.habit_logs,public.focus_sessions,public.research_projects,public.research_logs,public.research_references,public.love_moments,public.love_places,public.love_anniversaries,public.date_ideas,public.date_plans,public.love_wishlist TO authenticated;
