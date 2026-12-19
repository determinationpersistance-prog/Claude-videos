# Architecture: your caption editor (a rebuild of Submagic's core features)

Built on what this repo already is: a Remotion composition that renders
captions, highlights, a hook title, callouts, zooms, SFX and cuts from one
JSON document (`src/edit.json`, typed in `src/types.ts`). The clone is a web
app and a render worker around that composition. The original's architecture
doesn't matter here. What matters is its features (`replica/recon.md`).

Working name: **the app** (`/replica-brand` names it later). Internal tool,
one workspace, no billing.

## Stack

| layer | choice | why |
| --- | --- | --- |
| repo | npm workspaces: `packages/video` (today's `src/`), `apps/web`, `apps/worker` | the same composition drives the browser preview and the render, so what you see is what exports |
| web | Next.js (App Router) + TypeScript | server actions for the CRUD, route handlers for uploads and webhooks; you already use TS/React |
| preview | `@remotion/player` | plays the composition live in the editor, no render needed for each change |
| styling | Tailwind, tokens from `/replica-design` | |
| validation | zod schema for the edit document, in `packages/video` | one definition checks user edits, AI edits and worker output |
| database | Postgres on Supabase | one database for data, auth and the job queue |
| ORM | Drizzle | typed SQL and plain migrations; `replica/schema.sql` is migration 0001 |
| auth | Supabase Auth, Google sign-in plus an email allow-list | internal tool: only your people get in |
| access rules | Postgres row level security by workspace membership | written in `schema.sql`; the worker uses the service role |
| files | Cloudflare R2 (S3 API), presigned multipart uploads from the browser | videos are big; R2 has no egress fees for previews and downloads |
| jobs | pg-boss on the same Postgres | a queue with retries and singleton keys, no extra service to run |
| worker | Node + `@remotion/renderer` + ffmpeg + Python faster-whisper, in one Docker image on a Fly.io machine (8 GB, 4 vCPU), scale to zero | rendering needs Chromium, ffmpeg and minutes of CPU, which serverless can't give; transcription reuses `scripts/transcribe.py` |
| AI | Claude API (`claude-opus-5-5`), via `@anthropic-ai/sdk` in the worker | picking clips, hooks, B-roll queries, the chat edit |
| email | none at first; Resend if you want "render done" emails | |
| payments | none | internal tool (features.csv: billing is `skip`) |
| hosting | Vercel for `apps/web`, Fly.io for `apps/worker` | the web app is light; the worker is the heavy part |

Run the worker on your own computer instead of Fly when it's just you: the
same image, `docker run` with the database and R2 env vars.

## How an edit is stored

The core design decision. It keeps undo, AI edits and rendering simple.

- `transcripts.words`: what was said, in **source** time, written once by the
  worker. Fixing a word's spelling changes only its text.
- `edit_versions.doc`: the whole editable document, **append-only**. Each
  change (a word deleted, silences removed, a style changed, an AI chat edit)
  writes version n+1. `projects.current_version` points at the live one.
  Undo moves the pointer back.
- `packages/video/compile.ts` turns transcript + doc into today's `EditData`:
  kept source ranges become `segments`, kept words are re-timed to timeline
  time, B-roll, zooms and SFX come along with them. The Player and the
  renderer both call `compile()`, so they can't disagree.
- The doc is checked against the zod schema before every insert: B-roll items
  don't overlap and stay inside the video, AI B-roll is at most 12 s, cuts are
  sorted and don't overlap, every referenced media id exists.

## Schema

Tables: 13 (`workspaces`, `workspace_members`, `media`, `styles`,
`brand_kits`, `presets`, `dictionary_terms`, `projects`, `transcripts`,
`edit_versions`, `renders`, `clip_suggestions`, `ai_messages`). Access rules:
RLS. Full SQL in `replica/schema.sql`. It loads cleanly in Postgres (checked
with PGlite against stub `auth` tables).

Hard constraints in the database, not the UI:

- the same export of the same version renders once (`renders_once`
  partial unique index), so a double click or a retried request can't
  start two renders
- versions are append-only (no update or delete policy on `edit_versions`)
- `projects.current_version` must name a real version (deferred foreign key)
- a clip project always has a parent and a valid source range

pg-boss creates its own `pgboss` schema on first start.

## API

Server actions unless marked as a route. "Member" means a member of the
project's workspace; RLS enforces it again in the database.

### F01 caption a short video, F02 fix the transcript

| method path | does | who | input | output | flow |
| --- | --- | --- | --- | --- | --- |
| `POST /api/uploads` (route) | create a `media` row and a presigned multipart upload to R2 | member | file name, size, mime | media id, part URLs | F01 |
| `POST /api/uploads/:id/complete` (route) | finish the multipart upload, queue `probe` | member | part ETags | media | F01 |
| `createProject` | create the project, queue `transcribe` | member | title, source media id, language or auto, style or preset, settings | project | F01 |
| `getProject` | project, transcript, current doc, latest render | member | id | all of it | F01-F05 |
| `listProjects` | projects by newest, with status | member | cursor, status filter | page | F01 |
| `saveEdit` | validate and write version n+1 | member | project id, base version, new doc | version | F02-F05 |
| `fixWord` | change a word's text in the transcript, optionally add it to the dictionary | member | project id, word id, text | transcript | F02 |
| `setVersion` | undo / redo by moving `current_version` | member | project id, version | project | F02 |
| `requestRender` | insert a `renders` row (or return the existing one), queue `render` | member | project id, version, size, fps, format mp4 or srt | render | F01 |
| `GET /api/renders/:id/download` (route) | signed R2 download link | member | | 302 | F01 |
| `GET /api/projects/:id/events` (route, SSE) | live status and render progress | member | | events | F01 |

### F03 to F05 styling, pacing, B-roll, audio

| method path | does | who | input | output | flow |
| --- | --- | --- | --- | --- | --- |
| `removeSilences` | queue `detect-silences`, which writes a new version | member | project id, pace natural / fast / extra-fast | job | F04 |
| `removeBadTakes` | queue `detect-bad-takes` (Claude reads the transcript) | member | project id | job | F04 |
| `autoZooms` | queue `place-zooms` | member | project id, intensity | job | F05 |
| `autoBroll` | queue `suggest-broll`: Claude picks moments and search terms, then matches your media library | member | project id, percentage | job | F05 |
| `listMedia` / `deleteMedia` | your B-roll, images, music, fonts, logos | member | kind, cursor | page | F05, F08 |
| `listStyles` / `saveStyle` | built-in and your own caption styles | member | style | style | F03 |

### F07 long video to clips

| method path | does | who | input | output | flow |
| --- | --- | --- | --- | --- | --- |
| `createClipsProject` | a `clips` project, queue `transcribe` then `find-clips` | member | source media id, clip length, style, settings | project | F07 |
| `listClipSuggestions` | suggestions by score | member | project id | list | F07 |
| `openClip` | make an `edit` child project for one suggestion, queue `reframe` | member | suggestion id | project | F07 |

### F08 presets and brand kits, F11 team

| method path | does | who | input | output | flow |
| --- | --- | --- | --- | --- | --- |
| `savePreset` / `listPresets` / `deletePreset` | snapshot of a project's settings | member | name, project id | preset | F08 |
| `saveBrandKit` / `listBrandKits` | colours, fonts, logos | member | kit | kit | F08 |
| `listDictionary` / `addTerms` / `removeTerm` | custom words passed to transcription | member | terms (max 50 chars) | list | F02 |
| `inviteMember` / `removeMember` | workspace members (owner only) | owner | email, role | member | F11 |

### F06 AI chat edit

| method path | does | who | input | output | flow |
| --- | --- | --- | --- | --- | --- |
| `sendAiMessage` | store the message, queue `ai-edit` | member | project id, text | message | F06 |
| `listAiMessages` | the chat, newest last | member | project id | list | F06 |

Webhooks in: none at first. Later, if you publish to social platforms,
each platform's upload-status callbacks (F10).
Webhooks out: none needed for an internal tool. The SSE stream covers the UI.

Jobs (pg-boss queues; every job is idempotent and keyed so it runs once):

| job | trigger | what it does |
| --- | --- | --- |
| `probe` | upload complete | ffprobe the file into `media`; flag HDR, no audio, too long |
| `proxy` | after probe, when the source is HDR, over 1080p or not H.264 | tone-map HDR to SDR (the filter in the README), make a 1080p H.264 proxy for the Player |
| `transcribe` | project created | extract mono 16 kHz audio, run faster-whisper with the dictionary as the initial prompt, write `transcripts`, write version 1 (all words kept, the chosen style) |
| `detect-silences` | request | cut silences at the pace (0.1-0.2 s / 0.2-0.6 s / 0.6 s+ kept) from word timings; write a version |
| `detect-bad-takes` | request | Claude marks repeated or abandoned sentences; write a version |
| `place-zooms` | request or project setting | zoom on emphasised words and sentence starts; write a version |
| `suggest-broll` | request or project setting | Claude picks moments and what to show; match your library by name and tags; write a version |
| `find-clips` | clips project transcribed | Claude reads the transcript and returns clip ranges, titles, reasons and scores (structured output) |
| `reframe` | clip opened | face tracking on the clip range, write crop keyframes into the doc |
| `ai-edit` | chat message | the chat agent edits the doc through tools; writes a version |
| `render` | render requested | `compile()` then `renderMedia()`, report progress, upload to R2, write `media` and finish the `renders` row |
| `cleanup` | nightly | delete R2 objects whose `media` rows are `deleted` or orphaned for 7 days, abandoned multipart uploads, `uploading` projects older than a day |

## AI calls

Model: `claude-opus-5-5` for both, with adaptive thinking (always on for this
model), streaming, and server-side refusal fallbacks
(`betas: ["server-side-fallback-2026-07-01"]`, `fallbacks: "default"`). Set
effort explicitly: this model defaults to `medium`.

- **Find clips, bad takes, B-roll moments** (single calls, a workflow your
  code controls). Send the word-level transcript, get JSON back with
  **structured outputs** (`output_config.format` with a JSON schema; in
  TypeScript, `client.messages.parse()` validates it). Effort `medium`. Cache
  the transcript with `cache_control` so a second pass (titles, scores) reads
  it cheaply. A one-hour podcast transcript is roughly 15-20k tokens, well
  inside the context window: send it whole, never truncate. The scores are
  the model's estimate; the UI says so.
- **AI chat edit** (an agent: the model picks its own tool calls over several
  turns). Tools like `get_edit`, `cut_range`, `restore_range`,
  `set_caption_style`, `add_broll`, `add_zoom`, `add_sfx`, `set_music`, each
  with `strict: true` so arguments match the schema, `tool_choice: auto`
  (this model rejects forced tool choice). Every tool call goes through the
  same zod check as user edits, and the whole turn writes **one** new version,
  so a bad AI edit is one undo away. Effort `medium` to start; raise it if
  edits miss.
  - Default per Anthropic's guidance for agents: **Managed Agents** (beta),
    where Anthropic runs the loop and your worker answers the custom tool
    calls. It bills session runtime on top of tokens and keeps session
    history until deleted.
  - Alternative if you'd rather host the loop: the Messages API with the SDK's
    tool runner, inside the `ai-edit` job. Tools here only touch your own
    database, so either works; pick at build time.
- Credentials: `ANTHROPIC_API_KEY` on the worker (Fly secret). Locally, `ant
  auth login` or set `ANTHROPIC_API_KEY`.

## The parts that bite

- **time zones:** none in the product; store UTC, show local in the browser.
- **idempotency:** pg-boss singleton keys per (job, project, version); the
  `renders_once` index; upload completion keyed by media id. A retried job
  must find its own output and stop, not write a second version.
- **races:** two tabs editing the same project. `saveEdit` takes the base
  version and fails if `current_version` moved; the UI reloads and replays.
  An AI edit running while you edit by hand does the same.
- **file size limits:** cap uploads (2 GB, 3 h for clips, a few minutes for
  edits, to start), check duration in `probe`, not just in the browser.
  Multipart upload so a dropped connection resumes.
- **HDR and odd codecs:** phones record HDR10; it looks grey after export
  without the tone-map. iPhone HEVC and variable frame rate need the proxy
  step. Probe everything.
- **render time and cost:** a 60 s 1080p render takes a few minutes of CPU;
  4K/60 much more. One render at a time per worker machine; scale machines,
  not concurrency inside one.
- **sync:** captions must stay on the words after cuts. `compile()` is the
  only place timing is converted; test it hard (word on a cut edge, cut
  inside a word, B-roll across a cut).
- **search:** project list by title only (`ilike`), enough for one team.
- **realtime:** SSE for status and progress. No live collaboration in the
  editor.
- **offline:** none.
- **rate limits:** Claude API 429s are retried by the SDK; pg-boss retries
  the job with backoff after that.
- **multi-tenancy:** one workspace now; every table carries `workspace_id` so
  more can come later without a migration.
- **deletion:** deleting a project marks its media `deleted`; `cleanup` removes
  the R2 objects. Remove a person's data by deleting their membership and
  their uploads.
- **licences:** stock B-roll and music need a source you're licensed for. Your
  own library and this repo's synthesized SFX are fine. No YouTube downloads.

## Build order

1. **Vertical slice** (the core loop, ugly). Move `src/` into
   `packages/video` with `compile()` and the zod schema (keep `npm run studio`
   and `npm run render` working), sign in, upload, transcribe, see captions in
   the Player, export an MP4.
   Screens S01, S02, S03, S05, S06 (read-only), S11. Tables `workspaces`,
   `workspace_members`, `media`, `projects`, `transcripts`, `edit_versions`,
   `renders`. Routes: uploads, `createProject`, `getProject`, `listProjects`,
   `requestRender`, download, events. Jobs `probe`, `proxy`, `transcribe`,
   `render`.
2. **Must-haves** (`features.csv`, 16 rows). Transcript editing (fix word,
   delete to cut, undo), silence removal, caption styles with font, colour,
   size, position and highlight words, safe zone, SRT export, failure
   reasons.
   Screens S04, S06, S07. Tables `styles`, `dictionary_terms`. Routes
   `saveEdit`, `fixWord`, `setVersion`, `removeSilences`, styles. Job
   `detect-silences`.
3. **Should-haves** (20 rows), in this order:
   - hook title, emojis, auto zooms, SFX, music (S07, S09, S10, `place-zooms`)
   - your own B-roll with layouts and transitions, media library, auto B-roll
     (S08, S17, `suggest-broll`)
   - bad takes, clean audio, low-confidence words, dictionary (`detect-bad-takes`)
   - presets and brand kits (S15, S16, tables `presets`, `brand_kits`)
   - clips from long videos with reframe and scores (S13, S14, tables
     `clip_suggestions`, jobs `find-clips`, `reframe`)
4. **Could-haves**: the AI chat edit (S12, `ai_messages`, `ai-edit`), templates
   from a reel, translation, 2K/4K/60 fps, other aspect ratios, Google Drive
   import, team invites, public preview page. Social publishing last, if ever:
   six platforms' APIs and app reviews.
5. **Fixes from replica-entrepreneur**: run `/replica-entrepreneur` after the
   slice works, then add its fix list here.
