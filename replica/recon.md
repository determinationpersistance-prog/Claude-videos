# Recon map: Submagic (web, plus an iPhone app)

Scope: the whole app (captions editor, AI full edit, Magic Clips, presets and
brand kits, media library, publishing and analytics, teams, billing, API).
Sized below; the size says to cut it down for a first build.
For: the user's own business, an internal tool. Not for sale, so the
Entrepreneur, Launch and store-listing steps matter less.
Date: 2026-12-19

Method: public pages only. No Submagic account was used, nothing behind a
login was read, no app code or network calls were looked at. Screen layouts
and states are **inferred** from the public docs, which name the editor's
tabs and pages; none were seen directly. Walk through your own account (or a
free one) to confirm them before `/replica-design`, and drop screenshots in
`replica/screens/`.

## Sources

| # | source | URL | notes |
| --- | --- | --- | --- |
| 1 | site index for AI tools | https://www.submagic.co/llms.txt | product summary, page list, prices |
| 2 | full text of main pages | https://www.submagic.co/llms-full.txt | features, FAQs, credits, limits, UI tab names |
| 3 | pricing page | https://submagic.co/pricing | tiers, credits, what each tier gates |
| 4 | API docs index | https://docs.submagic.co/llms.txt | every endpoint |
| 5 | API docs, full | https://docs.submagic.co/llms-full.txt | request and response fields: the data model |
| 6 | public changelog | https://submagic.canny.io/changelog | B-roll rebuilt, 52 languages added (from search snippets only) |
| 7 | AI video editor page | https://www.submagic.co/ai-video-editor | the AI full edit (they call the agent "Iris") |
| 8 | Magic Clips page | https://www.submagic.co/features/magic-clips | long video to shorts, virality score |
| 9 | third-party reviews | https://www.g2.com/products/Submagic/reviews, https://www.capterra.com/p/10009489/submagic/ | for `/replica-entrepreneur` later; not read yet |
| 10 | the user's own account | (none yet) | not used; would confirm screens and states |

## Core loop

Upload a short talking video, get it back with animated word-by-word
captions (plus optional zooms, B-roll, silence cuts, music and sound
effects), fix any word or style, export a vertical MP4.

## What this repo already has

This repo is already a Remotion pipeline that does much of the core loop
**by hand-editing JSON**: faster-whisper word timings
(`scripts/transcribe.py`), word-timed captions with highlight words, a hook
title, callouts, a CTA, zooms, synthesized SFX, kept segments (cuts) and a
TikTok/Reels safe zone (`src/edit.json`, `src/components/`). The clone is
mostly a **web UI and job queue around that renderer**, plus the AI steps
that fill `edit.json` automatically.

## Screens

States are inferred from the docs (e.g. project statuses), not seen.

| ID | screen | route / how to reach | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S01 | Sign up / log in | public site, "Login" | account access | email + OAuth buttons | inferred: default, error |
| S02 | Projects dashboard | after login | list projects, start new | project cards with status, new-video button, search | inferred: empty, filled, processing |
| S03 | New video: upload | "new video" | add a file (MP4/MOV), from computer, phone or Google Drive | drop zone, progress bar, language picker | inferred: idle, uploading, too long for plan, wrong format |
| S04 | New video: options | after upload | pick template or preset, toggles for zooms, B-roll (%), silence pace, bad takes, clean audio, hook title | template grid, toggles, slider | inferred |
| S05 | Processing | after S04 | wait for transcription and render | progress, status text | processing, transcribing, failed (with reason, retryable) |
| S06 | Editor: transcript / captions tab | open project | edit words, delete a sentence to cut it, remove silences and filler words, low-confidence words in red | transcript list, word chips, video preview | inferred: loading, filled |
| S07 | Editor: style tab | editor tab | caption template, font, colours, highlight words, emojis, position X/Y, hook title | template grid, colour pickers, font picker, position sliders | inferred |
| S08 | Editor: B-roll tab | editor tab ("B-roll", "My videos") | auto B-roll, stock search, own media, AI B-roll from a prompt, layout (cover, split, picture-in-picture), transitions | media grid, layout picker, timeline markers | inferred |
| S09 | Editor: audio tab | editor tab ("Edit Audio", "Trendy Music") | background music, volume, fade, sound effects, clean audio | track list, volume slider | inferred |
| S10 | Editor: zooms / effects | editor tab | magic zooms (6 styles), transitions (12) | style picker, per-segment toggles | inferred |
| S11 | Export dialog | editor "Export" | resolution (720p to 4K by plan), fps, aspect (9:16, 4:5, 1:1, 16:9, original), SRT download | radio groups, export button | inferred: rendering, done, plan-locked options |
| S12 | AI edit chat | AI-edit project | ask for changes in plain words (20 messages per edit) | chat panel beside preview | inferred: thinking, answered, limit reached |
| S13 | Magic Clips: new | "Magic Clips" | file or YouTube link, clip length (auto, <30s, 30-59s, 60-89s), caption style, toggles | URL field, length picker | inferred |
| S14 | Magic Clips: results | after processing | clips ranked by virality score (hook, emotion, story, shareability), open any as a project | clip cards with score and title | inferred: processing, filled |
| S15 | Presets page | nav "Presets" | saved snapshots of project settings, copy ID | preset cards with menu | inferred: empty, filled |
| S16 | Brand kit | nav / settings | fonts, colours, logos, one per client | uploaders, colour swatches | inferred |
| S17 | Media library | B-roll "My videos" | user-uploaded video, image, audio | media grid, upload | inferred: empty, filled |
| S18 | Custom templates | from a reel link | build a style template from a pasted Reel/Short (10 s to 3 min) | URL field, status | inferred: building, ready, failed |
| S19 | Publish page | editor "Publish" | pick platforms and accounts, AI description and hashtags, schedule | platform toggles, date picker, caption fields | inferred |
| S20 | Published posts / analytics | nav | posts with per-platform status and stats, totals vs prior period | table, line chart | inferred |
| S21 | Connected social accounts | settings | connect YouTube, TikTok, Instagram, X, Facebook, LinkedIn | account rows, connect buttons | inferred |
| S22 | Team / workspace | settings | invite members, shared templates | member list, invite form | inferred |
| S23 | Billing / plan | settings | plan, credits left, upgrade | plan cards, credit meter | inferred: free, paid, out of credits |
| S24 | Custom dictionary | settings | words to improve transcription (keeps last 1,000) | word list | inferred |
| S25 | API keys | settings | create and revoke keys | key list | inferred |
| S26 | Public preview page | `/view/{projectId}` | watch or download an export without logging in | video player, download | inferred |

## Flows

```
F01 Caption a short video (the core loop)
    S02 -> S03 -> S04 -> S05 -> S06 -> S11
    happy path clicks: ~5 (new, drop file, pick template, export, download)
    edge: video longer than plan allows, no audio track, HDR source,
          wrong language detected, low-confidence words, render fails
F02 Fix the transcript before rendering
    S06: edit a word -> S11
    edge: editing a word changes its timing; deleting words cuts video
F03 Restyle captions
    S07: pick template -> change colour/font/position -> preview
    edge: long words overflow, captions under the platform buttons (safe zone)
F04 Clean up pacing
    S06: remove silences (natural / fast / extra-fast) or bad takes
    edge: cuts mid-word, music must keep playing over cuts
F05 Add B-roll, zooms, music, sound effects
    S08 / S09 / S10
    edge: B-roll overlapping another, AI B-roll over 12 s, music louder than voice
F06 Full AI edit of a talking-head video
    S03 -> pick style -> S05 (11-20 min) -> S12 chat changes -> S11
    edge: edit fails (credits refunded), chat limit reached
F07 Long video to shorts (Magic Clips)
    S13 -> S05 -> S14 -> open clip -> S06 -> S11
    edge: video up to 3 h, two speakers in frame (layout shows both), YouTube link unavailable
F08 Save and reuse a look
    editor -> save preset (S15) / brand kit (S16) -> apply on S04
F09 Make a template from a reel
    S18: paste link -> building (1-2 min) -> use on S04
F10 Publish or schedule
    S11 -> S19 (accounts from S21) -> scheduled -> S20 shows stats
    edge: token expired, platform rejects video, schedule in the past
F11 Team work
    S22 invite -> member uploads and edits in shared workspace
F12 Upgrade when out of credits
    any paid action -> S23
F13 Automate with the API
    S25 key -> create project by URL -> webhook on completed -> export
```

## Components

| component | variants | states | used on |
| --- | --- | --- | --- |
| Button | primary, secondary, ghost, danger | default, hover, focus, disabled, loading | all |
| Upload drop zone | file, URL, Google Drive | idle, drag-over, uploading, error | S03, S13, S17 |
| Project card | video, magic clips, AI edit | processing, completed, failed | S02 |
| Video preview player | editor, public | playing, paused, loading | S06-S12, S26 |
| Transcript word chip | word, silence, punctuation, low-confidence (red), highlighted, deleted | default, selected, editing | S06 |
| Template grid / card | caption template, AI edit style, hook title style, preset | default, selected, locked by plan | S04, S07, S15 |
| Toggle + slider | on/off, percentage | default, disabled | S04, S08 |
| Colour picker, font picker | | | S07, S16 |
| Media grid | video, image, audio, stock, GIF | empty, loading, filled | S08, S09, S17 |
| Layout picker | cover, contain, rounded, square, split 50/50 and 35/65 (bordered or not), picture-in-picture | selected | S08 |
| Chat panel | | thinking, answered, limit | S12 |
| Clip card with score | | | S14 |
| Platform toggle row | per network | connected, not connected, error | S19, S21 |
| Credit meter / plan badge | | ok, low, empty | header, S23 |
| Toast | success, error, info | | all |
| Modal | confirm, upgrade | | all |
| Status pill | processing, transcribing, exporting, completed, failed | | S02, S05 |

## Inferred data model

From the public API reference (source 5) unless marked.

```
User        id, email, name, plan, credits_left, created_at
            evidence: pricing (credits per member), S23
            confidence: medium
Workspace   id, name, members[], owner
            evidence: "shared workspace", team pricing
            confidence: medium
Project     id, workspace_id, title, description (AI), language,
            status (processing | transcribing | exporting | completed | failed),
            transcription_status (PROCESSING | COMPLETED | FAILED),
            failure_reason, failure_code, retryable,
            template_name | user_theme_id | preset_id | ai_edit_template,
            magic_zooms, magic_brolls, magic_brolls_percentage,
            remove_silence_pace (natural | fast | extra-fast), remove_bad_takes,
            clean_audio, disable_captions, auto_render,
            caption_position_x, caption_position_y, hook_title (text, template, top, size),
            source_video_url, download_url, direct_url, preview_url,
            webhook_url, created_at, updated_at
            evidence: Create / Get / Update Project
            confidence: high
VideoMeta   project_id, width, height, original_width, original_height, duration,
            fps, file_size, codec, container, audio_codec, has_video, has_audio,
            is_hdr, color_space, color_transfer
            evidence: Get Project videoMetaData
            confidence: high
Word        id, project_id, text, type (word | silence | punctuation),
            start_time, end_time, (confidence, deleted, highlighted: guess)
            evidence: Get Project words; red low-confidence words; text-based trimming
            confidence: high (first fields), guess (bracketed)
Item        id, project_id, type (user-media | ai-broll), start_time, end_time,
            user_media_id | prompt, layout
            rule: items never overlap; ai-broll at most 12 s
            evidence: Create Project items
            confidence: high
Music       project_id, media_id, volume (1-100), start_from_time, fade
            confidence: high
MagicClip   id, parent_project_id, title, viral_analysis, duration,
            start_time, end_time, virality (total, shareability, hook,
            emotion, story) 0-100
            evidence: Get Project magicClips, Magic Clips page
            confidence: high
Template    name, kind (caption | hook_title | ai_edit), plan_tier
            confidence: medium
Theme       id, owner, caption style settings (custom template)
            confidence: medium
Preset      id, workspace_id, name, settings (snapshot of project settings)
            confidence: high
BrandKit    id, workspace_id, name, colors[], fonts[], logos[]
            confidence: high
UserMedia   id, workspace_id, type (VIDEO | IMAGE | AUDIO), url, name, duration
            confidence: high
DictionaryTerm  workspace_id, term (<=50 chars), added_at; keep last 1,000
            confidence: high
AiEditJob   id, project_id, message, answer, status
            evidence: Message Iris / Get Iris Job
            confidence: medium
SocialAccount  id, workspace_id, platform, profile (brand), token, status
            confidence: medium
Publication id, project_id, platforms{...}, profile_id, scheduled_at,
            per-platform post (status, url, stats)
            evidence: Publish Project, List Published Projects
            confidence: high
ApiKey      id, workspace_id, prefix, created_at, last_used_at
            confidence: medium
CreditLedger  user_id, action, credits (+/-), project_id, created_at
            evidence: per-action credit costs, refunds on failure
            confidence: guess
```

Relationships: Workspace 1-n User (members), Workspace 1-n Project,
Project 1-n Word, Project 1-n Item, Project 0-1 Music, Project 1-1 VideoMeta,
Project (magic clips parent) 1-n MagicClip, each MagicClip 1-1 Project,
Workspace 1-n Preset / BrandKit / UserMedia / DictionaryTerm / SocialAccount,
Project 1-n Publication.

Credit costs seen publicly: AI full edit 8, Magic Clips run 8, template from a
reel 4, clean audio from chat 2, eye contact 3, 20 more chat messages 8,
exports free. Captioning: 15 credits/month on free covers 1 Magic Clips run.

## Feature matrix

See `features.csv`. Priorities are set for an internal tool built on this
repo's renderer: the core loop is must, the AI full edit and Magic Clips are
should, the SaaS parts (billing, teams, public API) are could or skip.
Must: 16, should: 20, could: 14, skip: 7.

## Out of scope (cannot or should not be cloned)

- **Stock B-roll, GIF, music and SFX catalogues** (Storyblocks and their own
  libraries) are licensed content. Use this repo's synthesized SFX, your own
  media, and properly licensed stock (e.g. an API you have a key for).
- **Their template designs and names** (caption styles, the named AI edit
  styles, hook title styles) are their work. Design your own styles.
- **"Iris"** is their agent's name; the AI edit is a feature you can build,
  under your own name.
- **AI avatars and voice clones** rely on third-party models and consent
  flows; a separate product.
- **Eye contact correction** needs a specialised model; skip unless you have one.
- **The iPhone app**: web first.
- **Their 4M users, reviews and partner integrations** are not product.
- **YouTube link import**: downloading from YouTube conflicts with YouTube's
  terms; accept uploaded files instead.

## Size

Screens 26, flows 13, entities 19. Hard parts:
1. Rendering at scale: a job queue around Remotion with progress, failure codes
   and retries (the renderer itself already exists here).
2. The AI steps: silence and bad-take detection, auto zooms, B-roll matching,
   picking clips and scoring them, and a chat edit agent that changes
   `edit.json` from plain words.
3. Speaker-tracking reframe from 16:9 to 9:16 for Magic Clips.
4. Social publishing: six platforms' OAuth and upload APIs, each with app
   review.

Size: **XL** for the whole app, so rescope it. Recommended first build
(**M**, a few weeks, since the renderer exists): F01 to F05 plus F08, as a
single-user internal web app. Then F07 Magic Clips, then F06 the AI chat
edit. Leave billing, teams, public API and publishing for last or never.
