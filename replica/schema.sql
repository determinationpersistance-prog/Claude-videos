-- Schema for the caption editor (a rebuild of Submagic's core features).
-- Postgres 15+ on Supabase. Users live in auth.users (Supabase Auth).
-- Access: row level security, by workspace membership (see the end of this file).
-- The worker connects with the service role and bypasses RLS.
-- All times are timestamptz in UTC. Media times are seconds as numeric(10,3).

create extension if not exists pgcrypto;

-- updated_at trigger ------------------------------------------------------
create or replace function set_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

-- Workspaces --------------------------------------------------------------
-- One workspace for now (internal tool). Kept so teams (F11) need no migration.
create table workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table workspace_members (
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'editor' check (role in ('owner','editor','viewer')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index on workspace_members (user_id);

-- Media: every file in object storage (R2) ---------------------------------
-- Sources, your own B-roll and images, music, logos, fonts and renders.
create table media (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  uploaded_by uuid references auth.users(id) on delete set null,
  kind text not null check (kind in ('source','video','image','audio','font','logo','render','proxy','thumbnail')),
  storage_key text not null unique,          -- R2 object key, never a public URL
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  status text not null default 'uploading' check (status in ('uploading','ready','failed','deleted')),
  -- probed by the worker (ffprobe); null until then
  duration_s numeric(10,3),
  width int, height int, fps numeric(6,3),
  has_audio boolean, has_video boolean, is_hdr boolean,
  codec text, color_transfer text,
  sha256 text,                               -- dedupe and idempotent upload completion
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on media (workspace_id, kind, created_at desc);
create index on media (uploaded_by);
create trigger media_updated before update on media for each row execute function set_updated_at();

-- Caption styles: built-in and your own (Submagic calls these templates/themes)
create table styles (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references workspaces(id) on delete cascade,  -- null = built-in
  name text not null check (length(name) between 1 and 60),
  settings jsonb not null,                   -- font, sizes, colours, animation, highlight, emoji rules
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, name)
);
create index on styles (workspace_id);
create trigger styles_updated before update on styles for each row execute function set_updated_at();

create table brand_kits (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  name text not null check (length(name) between 1 and 60),
  colors text[] not null default '{}' check (array_length(colors, 1) is null or array_length(colors, 1) <= 12),
  font_media_ids uuid[] not null default '{}',
  logo_media_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, name)
);
create trigger brand_kits_updated before update on brand_kits for each row execute function set_updated_at();

-- Presets: a snapshot of project settings, applied when a project is created
create table presets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  name text not null check (length(name) between 1 and 60),
  style_id uuid references styles(id) on delete set null,
  brand_kit_id uuid references brand_kits(id) on delete set null,
  settings jsonb not null,                   -- same shape as projects.settings
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, name)
);
create index on presets (style_id);
create index on presets (brand_kit_id);
create trigger presets_updated before update on presets for each row execute function set_updated_at();

create table dictionary_terms (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  term text not null check (length(term) between 1 and 50),
  created_at timestamptz not null default now(),
  unique (workspace_id, term)
);
create index on dictionary_terms (workspace_id, created_at desc);  -- keep the newest N

-- Projects ------------------------------------------------------------------
-- kind 'edit'  : one short video you caption and edit (the core loop)
-- kind 'clips' : a long source video that Magic-Clips-style analysis splits;
--                each chosen clip becomes its own 'edit' project with parent_id set.
create table projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  kind text not null default 'edit' check (kind in ('edit','clips')),
  parent_id uuid references projects(id) on delete cascade,
  title text not null check (length(title) between 1 and 100),
  language text,                             -- BCP 47; null = auto-detect
  source_media_id uuid references media(id) on delete restrict,
  -- for a clip: its range in the parent's source
  source_start_s numeric(10,3),
  source_end_s numeric(10,3),
  status text not null default 'uploading'
    check (status in ('uploading','queued','transcribing','analyzing','ready','rendering','failed')),
  failure_code text,                         -- stable code: no_audio, too_long, unsupported_codec, ...
  failure_reason text,                       -- words you can show
  retryable boolean,
  style_id uuid references styles(id) on delete set null,
  preset_id uuid references presets(id) on delete set null,
  brand_kit_id uuid references brand_kits(id) on delete set null,
  settings jsonb not null default '{}',      -- auto zooms, broll %, silence pace, bad takes, clean audio, hook...
  current_version int,                       -- edit_versions.version that is live
  thumbnail_media_id uuid references media(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint clip_has_parent check ((source_start_s is null) = (parent_id is null)),
  constraint clip_range check (source_end_s is null or source_end_s > source_start_s)
);
create index on projects (workspace_id, created_at desc);
create index on projects (workspace_id, status);
create index on projects (parent_id);
create index on projects (created_by);
create index on projects (source_media_id);
create index on projects (style_id);
create index on projects (preset_id);
create index on projects (brand_kit_id);
create trigger projects_updated before update on projects for each row execute function set_updated_at();

-- Transcript: what was said, in SOURCE time. Written once by the worker,
-- then only word text and flags change. One row per project.
create table transcripts (
  project_id uuid primary key references projects(id) on delete cascade,
  language text not null,
  model text not null,                       -- e.g. faster-whisper large-v3-turbo
  words jsonb not null,                      -- [{id, text, type: word|silence|punct, start, end, conf}]
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger transcripts_updated before update on transcripts for each row execute function set_updated_at();

-- Edit versions: the whole editable document, append-only.
-- doc is validated by the zod schema in packages/video before insert
-- (no overlapping B-roll, B-roll inside the video, cuts sorted, etc.).
-- Undo = point projects.current_version at an earlier row.
create table edit_versions (
  project_id uuid not null references projects(id) on delete cascade,
  version int not null check (version > 0),
  doc jsonb not null,                        -- kept words, cuts, captions, style overrides, broll, zooms, sfx, music, hook
  author text not null check (author in ('user','ai','system')),
  author_user_id uuid references auth.users(id) on delete set null,
  note text,                                 -- "removed silences (fast)", AI chat summary
  created_at timestamptz not null default now(),
  primary key (project_id, version)
);
create index on edit_versions (author_user_id);

alter table projects
  add constraint current_version_exists
  foreign key (id, current_version) references edit_versions(project_id, version)
  deferrable initially deferred;

-- Renders: each export request ---------------------------------------------
create table renders (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  version int not null,
  requested_by uuid references auth.users(id) on delete set null,
  format text not null default 'mp4' check (format in ('mp4','srt')),
  width int not null, height int not null,
  fps int not null check (fps in (24,25,30,50,60)),
  status text not null default 'queued' check (status in ('queued','rendering','done','failed','cancelled')),
  progress numeric(5,4) not null default 0 check (progress between 0 and 1),
  output_media_id uuid references media(id) on delete set null,
  failure_reason text,
  started_at timestamptz, finished_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (project_id, version) references edit_versions(project_id, version) on delete cascade
);
create index on renders (project_id, created_at desc);
create index on renders (status) where status in ('queued','rendering');
create index on renders (requested_by);
create index on renders (output_media_id);
-- the same export of the same version is rendered once: a double click returns the existing job
create unique index renders_once on renders (project_id, version, format, width, height, fps)
  where status in ('queued','rendering','done');

-- Clip suggestions from a long video ------------------------------------------
create table clip_suggestions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,  -- the 'clips' project
  start_s numeric(10,3) not null,
  end_s numeric(10,3) not null,
  title text not null,
  reason text,                               -- why the AI picked it
  scores jsonb not null,                     -- {total, hook, emotion, story, shareability} 0-100, an estimate
  clip_project_id uuid references projects(id) on delete set null,      -- once opened as a project
  created_at timestamptz not null default now(),
  constraint clip_len check (end_s > start_s and end_s - start_s <= 180)
);
create index on clip_suggestions (project_id, ((scores->>'total')::int) desc);
create index on clip_suggestions (clip_project_id);

-- AI chat edit messages ------------------------------------------------------
create table ai_messages (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  author_user_id uuid references auth.users(id) on delete set null,
  content text not null,
  status text not null default 'done' check (status in ('pending','running','done','failed')),
  result_version int,                        -- edit_versions.version the AI wrote, if any
  created_at timestamptz not null default now()
);
create index on ai_messages (project_id, created_at);
create index on ai_messages (author_user_id);

-- Row level security ----------------------------------------------------------
create or replace function is_member(ws uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from workspace_members m
                 where m.workspace_id = ws and m.user_id = auth.uid())
$$;

alter table workspaces        enable row level security;
alter table workspace_members enable row level security;
alter table media             enable row level security;
alter table styles            enable row level security;
alter table brand_kits        enable row level security;
alter table presets           enable row level security;
alter table dictionary_terms  enable row level security;
alter table projects          enable row level security;
alter table transcripts       enable row level security;
alter table edit_versions     enable row level security;
alter table renders           enable row level security;
alter table clip_suggestions  enable row level security;
alter table ai_messages       enable row level security;

create policy ws_read on workspaces for select using (is_member(id));
create policy wm_read on workspace_members for select using (is_member(workspace_id));

create policy media_all on media for all using (is_member(workspace_id)) with check (is_member(workspace_id));
create policy styles_read on styles for select using (workspace_id is null or is_member(workspace_id));
create policy styles_write on styles for all using (is_member(workspace_id)) with check (is_member(workspace_id));
create policy kits_all on brand_kits for all using (is_member(workspace_id)) with check (is_member(workspace_id));
create policy presets_all on presets for all using (is_member(workspace_id)) with check (is_member(workspace_id));
create policy dict_all on dictionary_terms for all using (is_member(workspace_id)) with check (is_member(workspace_id));
create policy projects_all on projects for all using (is_member(workspace_id)) with check (is_member(workspace_id));

create policy transcripts_all on transcripts for all
  using (exists (select 1 from projects p where p.id = project_id and is_member(p.workspace_id)));
create policy versions_read on edit_versions for select
  using (exists (select 1 from projects p where p.id = project_id and is_member(p.workspace_id)));
create policy versions_insert on edit_versions for insert
  with check (exists (select 1 from projects p where p.id = project_id and is_member(p.workspace_id)));
create policy renders_all on renders for all
  using (exists (select 1 from projects p where p.id = project_id and is_member(p.workspace_id)));
create policy clips_read on clip_suggestions for select
  using (exists (select 1 from projects p where p.id = project_id and is_member(p.workspace_id)));
create policy ai_all on ai_messages for all
  using (exists (select 1 from projects p where p.id = project_id and is_member(p.workspace_id)));
-- edit_versions has no update or delete policy: versions are append-only.
