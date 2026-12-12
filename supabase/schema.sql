-- Word Rally 학습 기록 테이블
-- Supabase 대시보드 → SQL Editor에 붙여 넣고 Run 하세요.

create table if not exists public.progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.progress enable row level security;

-- 로그인한 사용자에게 Data API로 이 표를 쓸 권한을 준다 (실제 행 단위 제한은 아래 RLS 규칙).
grant select, insert, update on public.progress to authenticated;

-- 각 사용자는 자기 기록만 읽고, 만들고, 고칠 수 있다.
drop policy if exists "progress_select_own" on public.progress;
create policy "progress_select_own" on public.progress
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "progress_insert_own" on public.progress;
create policy "progress_insert_own" on public.progress
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "progress_update_own" on public.progress;
create policy "progress_update_own" on public.progress
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
