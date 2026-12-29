-- VOIX 스키마. 빈 프로젝트와, 표를 손으로 만들어 둔 프로젝트 모두에서 돌릴 수 있다.

create table if not exists public.survey_responses (
  id uuid primary key default gen_random_uuid(),
  survey_id text not null,
  answers jsonb not null default '[]'::jsonb,
  status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists survey_responses_survey_created_idx
  on public.survey_responses (survey_id, created_at desc);

create table if not exists public.dashboard_insights (
  id uuid primary key default gen_random_uuid(),
  survey_id text not null,
  insight_type text not null check (insight_type in ('overview', 'sentiment', 'topics', 'voice')),
  data jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists dashboard_insights_survey_idx
  on public.dashboard_insights (survey_id);

-- 정책을 만들지 않으므로 공개(anon) 키로는 아무 행도 읽거나 쓸 수 없다.
-- 서버는 서비스 역할 키를 써서 이 제한을 받지 않는다.
alter table public.survey_responses enable row level security;
alter table public.dashboard_insights enable row level security;

-- 손으로 만든 표에 공개 접근 정책이 남아 있어도 막히도록 권한 자체를 회수한다.
revoke all on public.survey_responses, public.dashboard_insights from public, anon, authenticated;

-- 참여자의 목소리라 비공개 버킷에 둔다. 이미 공개로 만들었다면 비공개로 바꾼다.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('voice-recordings', 'voice-recordings', false, 4194304, array['audio/webm', 'audio/mp4'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
