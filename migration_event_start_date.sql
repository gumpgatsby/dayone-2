-- DayOne 2.0: 为事件增加可自定义的倒计时起始日期
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS start_date date;
UPDATE public.events SET start_date = COALESCE(created_at::date, CURRENT_DATE) WHERE start_date IS NULL;
ALTER TABLE public.events ALTER COLUMN start_date SET DEFAULT CURRENT_DATE;
ALTER TABLE public.events ALTER COLUMN start_date SET NOT NULL;
