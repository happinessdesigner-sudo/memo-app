-- 메모 테이블. 사용자(익명 로그인 포함)마다 자기 메모만 보고 고칠 수 있다.

create table if not exists public.memos (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- 새 메모는 UUID, 예시 메모를 고친 것은 예시 id("design-review" 등)
  id text not null,
  title text not null,
  label text not null check (label in ('blue', 'green', 'orange', 'pink')),
  category text not null,
  body jsonb not null default '[]'::jsonb,
  -- 마지막으로 저장한 시각
  saved_at timestamptz not null default now(),
  -- 처음 쓴 시각. 비어 있으면 saved_at과 같다.
  created_at timestamptz,
  -- 예시 메모를 고친 경우 원래 작성 시각 문구
  created_label text,
  pinned boolean not null default false,
  primary key (user_id, id)
);

create index if not exists memos_user_saved_at_idx on public.memos (user_id, saved_at desc);

alter table public.memos enable row level security;

grant select, insert, update, delete on public.memos to authenticated;

drop policy if exists "자기 메모 보기" on public.memos;
create policy "자기 메모 보기" on public.memos
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "자기 메모 만들기" on public.memos;
create policy "자기 메모 만들기" on public.memos
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "자기 메모 고치기" on public.memos;
create policy "자기 메모 고치기" on public.memos
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "자기 메모 지우기" on public.memos;
create policy "자기 메모 지우기" on public.memos
  for delete to authenticated using ((select auth.uid()) = user_id);
