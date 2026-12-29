-- DayOne 2.0 医学学习模块增量迁移
-- 仅补充医学学习所需字段/表及权限；不删除、不重置任何现有数据。

create table if not exists public.study_subjects (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  name text not null, description text, created_at timestamptz not null default now()
);
alter table public.study_subjects add column if not exists name text;
alter table public.study_subjects add column if not exists description text;
alter table public.study_subjects add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table public.study_subjects add column if not exists created_at timestamptz default now();

create table if not exists public.knowledge_items (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.study_subjects(id) on delete set null, title text not null,
  knowledge_type text, content text, importance integer default 3, tags text[], mastery_level integer default 0,
  next_review_at date, last_reviewed_at timestamptz, created_at timestamptz not null default now()
);
alter table public.knowledge_items add column if not exists subject_id uuid references public.study_subjects(id) on delete set null;
alter table public.knowledge_items add column if not exists title text;
alter table public.knowledge_items add column if not exists knowledge_type text;
alter table public.knowledge_items add column if not exists content text;
alter table public.knowledge_items add column if not exists importance integer default 3;
alter table public.knowledge_items add column if not exists tags text[];
alter table public.knowledge_items add column if not exists mastery_level integer default 0;
alter table public.knowledge_items add column if not exists next_review_at date;
alter table public.knowledge_items add column if not exists last_reviewed_at timestamptz;
alter table public.knowledge_items add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table public.knowledge_items add column if not exists created_at timestamptz default now();

create table if not exists public.mistakes (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.study_subjects(id) on delete set null, question text not null,
  correct_answer text, my_answer text, error_reason text, created_at timestamptz not null default now()
);
alter table public.mistakes add column if not exists subject_id uuid references public.study_subjects(id) on delete set null;
alter table public.mistakes add column if not exists question text;
alter table public.mistakes add column if not exists correct_answer text;
alter table public.mistakes add column if not exists my_answer text;
alter table public.mistakes add column if not exists error_reason text;
alter table public.mistakes add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table public.mistakes add column if not exists created_at timestamptz default now();

create table if not exists public.review_logs (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  knowledge_item_id uuid references public.knowledge_items(id) on delete cascade, rating integer not null,
  reviewed_at timestamptz not null default now(), notes text
);
alter table public.review_logs add column if not exists knowledge_item_id uuid references public.knowledge_items(id) on delete cascade;
alter table public.review_logs add column if not exists rating integer default 3;
alter table public.review_logs add column if not exists reviewed_at timestamptz default now();
alter table public.review_logs add column if not exists notes text;
alter table public.review_logs add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table public.review_logs add column if not exists created_at timestamptz default now();

-- RLS：每个用户只能访问自己的学习数据
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['study_subjects','knowledge_items','mistakes','review_logs'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t||'_select_own', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t||'_insert_own', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t||'_update_own', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t||'_delete_own', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (user_id = auth.uid())', t||'_select_own', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid())', t||'_insert_own', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid())', t||'_update_own', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (user_id = auth.uid())', t||'_delete_own', t);
  END LOOP;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.study_subjects, public.knowledge_items, public.mistakes, public.review_logs TO authenticated;
