-- DayOne 生活记忆升级：个人记忆、私人照片与情绪天气
-- 在 Supabase SQL Editor 中以项目管理员身份执行一次。
create table if not exists public.memory_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  memory_date date not null default current_date,
  location_name text,
  story text,
  photos text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.memory_entries add column if not exists title text;
alter table public.memory_entries add column if not exists memory_date date default current_date;
alter table public.memory_entries add column if not exists location_name text;
alter table public.memory_entries add column if not exists story text;
alter table public.memory_entries add column if not exists photos text[] not null default '{}';
alter table public.memory_entries add column if not exists created_at timestamptz default now();
alter table public.memory_entries add column if not exists updated_at timestamptz default now();
create index if not exists memory_entries_user_date_idx on public.memory_entries(user_id, memory_date desc);

create table if not exists public.daily_moods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mood_date date not null,
  weather text not null default 'cloudy',
  mood_score integer not null default 3 check (mood_score between 1 and 5),
  tags text,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, mood_date)
);
alter table public.daily_moods add column if not exists weather text default 'cloudy';
alter table public.daily_moods add column if not exists mood_score integer default 3;
alter table public.daily_moods add column if not exists tags text;
alter table public.daily_moods add column if not exists note text;
alter table public.daily_moods add column if not exists created_at timestamptz default now();
alter table public.daily_moods add column if not exists updated_at timestamptz default now();
create index if not exists daily_moods_user_date_idx on public.daily_moods(user_id, mood_date desc);

alter table public.memory_entries enable row level security;
alter table public.daily_moods enable row level security;
drop policy if exists memory_entries_select_own on public.memory_entries;
drop policy if exists memory_entries_insert_own on public.memory_entries;
drop policy if exists memory_entries_update_own on public.memory_entries;
drop policy if exists memory_entries_delete_own on public.memory_entries;
create policy memory_entries_select_own on public.memory_entries for select to authenticated using (user_id = auth.uid());
create policy memory_entries_insert_own on public.memory_entries for insert to authenticated with check (user_id = auth.uid());
create policy memory_entries_update_own on public.memory_entries for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy memory_entries_delete_own on public.memory_entries for delete to authenticated using (user_id = auth.uid());

drop policy if exists daily_moods_select_own on public.daily_moods;
drop policy if exists daily_moods_insert_own on public.daily_moods;
drop policy if exists daily_moods_update_own on public.daily_moods;
drop policy if exists daily_moods_delete_own on public.daily_moods;
create policy daily_moods_select_own on public.daily_moods for select to authenticated using (user_id = auth.uid());
create policy daily_moods_insert_own on public.daily_moods for insert to authenticated with check (user_id = auth.uid());
create policy daily_moods_update_own on public.daily_moods for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy daily_moods_delete_own on public.daily_moods for delete to authenticated using (user_id = auth.uid());
grant select, insert, update, delete on public.memory_entries, public.daily_moods to authenticated;

-- 私有 Bucket：不生成公开照片 URL，应用使用短期 Signed URL 展示。
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dayone-memories', 'dayone-memories', false, 15728640, array['image/jpeg','image/png','image/webp','image/heic','image/heif'])
on conflict (id) do update set public=false, file_size_limit=15728640,
  allowed_mime_types=array['image/jpeg','image/png','image/webp','image/heic','image/heif'];

drop policy if exists dayone_memory_objects_select on storage.objects;
drop policy if exists dayone_memory_objects_insert on storage.objects;
drop policy if exists dayone_memory_objects_update on storage.objects;
drop policy if exists dayone_memory_objects_delete on storage.objects;
create policy dayone_memory_objects_select on storage.objects for select to authenticated
using (bucket_id='dayone-memories' and (storage.foldername(name))[1]=auth.uid()::text);
create policy dayone_memory_objects_insert on storage.objects for insert to authenticated
with check (bucket_id='dayone-memories' and (storage.foldername(name))[1]=auth.uid()::text);
create policy dayone_memory_objects_update on storage.objects for update to authenticated
using (bucket_id='dayone-memories' and (storage.foldername(name))[1]=auth.uid()::text)
with check (bucket_id='dayone-memories' and (storage.foldername(name))[1]=auth.uid()::text);
create policy dayone_memory_objects_delete on storage.objects for delete to authenticated
using (bucket_id='dayone-memories' and (storage.foldername(name))[1]=auth.uid()::text);
