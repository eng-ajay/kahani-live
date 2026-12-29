# Kahani Live: Project Plan

## 1. Problem

- Indian-language audio entertainment is passive (radio, audiobooks) and English-first.
- Voice AI demos are mostly flat, single-voice assistants.
- Nobody offers an **interactive, multi-character, emotional** story experience in Indian languages.

## 2. Solution

A real-time voice app where the user plays a character in an audio drama. AI characters with distinct Bulbul v4 Pro voices react with emotion, and the story branches based on what the user says.

## 3. MVP scope (must ship by Dec 30)

- [x] 1 polished story: e.g. *"Mumbai Local Mystery"* (detective, Hinglish)
- [x] 3–4 characters, each with its own voice + emotion range
- [x] Voice input (STT) without a button, in 11 languages
- [x] Story Director LLM with story state + branching (3+ endings)
- [x] Multi-voice emotional TTS playback (Bulbul v4 Pro)
- [x] Simple web UI: scene, character avatars, transcript, mic button
- [x] **Voice Lab** at `/lab`: compare voices/emotions, latency, STT round-trip accuracy
- [x] Feedback report for Sarvam team: [docs/sarvam-feedback.md](docs/sarvam-feedback.md)
- [x] Demo video: [kahani-live.vercel.app/watch](https://kahani-live.vercel.app/watch)

**Stretch:** barge-in (interrupt characters), background music/SFX, second story (mythology), Tamil/Telugu, shareable episode recording.

## 4. Architecture

```
[Browser UI]
  mic ──► /api/turn (audio)
           │
           ├─ Sarvam STT (saaras:v4) ─► user text
           ├─ Story Director (sarvam-105b, JSON output)
           │     input: story state + user text
           │     output JSON: [{character, emotion, text}], new state, choices
           ├─ Bulbul v4 Pro TTS per line (voice = character map)
           └─► stream audio clips + transcript back to UI
```

### Director output contract

```json
{
  "lines": [
    {"character": "Inspector Rao", "emotion": "suspicious", "text": "Tum kal raat kahan the?"},
    {"character": "Meera", "emotion": "nervous", "text": "Main... main ghar pe thi."}
  ],
  "state": {"scene": "station", "clues": ["torn ticket"], "suspicion": {"Meera": 2}},
  "hint": "Ask Meera about the ticket",
  "ending": null
}
```

### Stack (decided)

- **App:** Next.js 16 (App Router, TypeScript, Tailwind). UI in `src/app`, API routes in `src/app/api/*` call Sarvam server-side so the key never reaches the browser.
- **Sarvam models** (per docs.sarvam.ai, Dec 2026):
  - STT: `saaras:v4`
  - LLM: `sarvam-105b` (try `sarvam-105b-conversations` for faster turns). `sarvam-m` / `sarvam-30b` are deprecated, do not use.
  - TTS: Bulbul v4 Pro (beta, model id from Discord guide). Fallback: `bulbul:v4-flash`.
  - Optional: Mayura / Sarvam Translate for multi-language stories (extra leaderboard points).
- **DB: Supabase, only if needed.** MVP keeps story state in the client and sends it with each turn. Use Supabase for: saved episodes, shareable replay links, Voice Lab results.
- **Config:** `stories/*.json` (characters, voice ids, plot beats, endings)
- **Secrets:** `.env.local` (`SARVAM_API_KEY`, Supabase keys). Never commit. Template in `.env.example`.
- **Deploy:** Vercel (needed for a live demo link).

## 5. Repo structure

```
kahani-live/
├── src/
│   ├── app/
│   │   ├── page.tsx          # story player UI
│   │   ├── lab/page.tsx      # Voice Lab (test harness)
│   │   └── api/
│   │       ├── stt/route.ts      # audio → text
│   │       ├── director/route.ts # text + state → lines JSON
│   │       └── tts/route.ts      # line → audio
│   └── lib/                  # sarvam client, director prompt, types
├── stories/                  # story configs
├── voicelab/                 # harness scripts + test sentences
├── docs/                     # feedback report, demo assets
├── README.md
└── PLAN.md
```

## 6. Team split

| Lane | Owner | Cards |
|------|-------|-------|
| Lead / coordination | Ajay | Reviews, Sarvam comms, Discord, unblocking |
| Story engine + Voice Lab | Jeeva | #3, #10, #12, #16, #17, #18, #20, #21, checkpoints (#30), stretch #26 |
| Voices + UI | Krishna | #11, #13, #14, #15 |
| Ship + demo | Ossai | #19 deploy, #22 video, #24 social |
| Shared | All | #23 final README + submission, daily posts |

Note: PR #29 replaced separate `/api/stt` + `/api/director` with one `/api/turn` route, story lives in `src/lib/story.ts`, game is at `/play`.

Shared contract first (Dec 26 morning): agree on types in `src/lib/types.ts` so lanes can work in parallel with mocks.

## 7. Timeline (tracked as GitHub milestones)

Task cards: https://github.com/eng-ajay/kahani-live/issues · Today's work: label `today`

| Milestone | Due | Exit criteria |
|-----------|-----|---------------|
| [Phase 1 - Foundation + Checkpoint 2](https://github.com/eng-ajay/kahani-live/milestone/1) | Dec 26 | Checkpoint 2 submitted (Sarvam TTS working, 15s recording) |
| [Phase 2 - Core story loop](https://github.com/eng-ajay/kahani-live/milestone/2) | Dec 27 | Speak → STT → director → multi-voice TTS → play, full story |
| [Phase 3 - Polish + Voice Lab + Deploy](https://github.com/eng-ajay/kahani-live/milestone/3) | Dec 28 | Polished UI + endings, Voice Lab, live Vercel URL |
| [Phase 4 - Demo + Submit](https://github.com/eng-ajay/kahani-live/milestone/4) | Dec 30 | Feedback report, demo video, final README, submitted |
| [Stretch (only if ahead)](https://github.com/eng-ajay/kahani-live/milestone/5) | Dec 29 | Dropped if open at feature freeze |

Daily checkpoints from Sarvam (email/Discord) get their own card in that day's milestone.

## 8. Hackathon scoring checklist

Judges = 90% (pick track winners), leaderboard = 10%.

- [ ] Repo **public**, at least one commit **every day** Dec 25–30 (scanner counts commit days + Sarvam products used in code)
- [x] Use multiple Sarvam products in code (STT, LLM, TTS, + Translate)
- [ ] Daily posts on X/LinkedIn/Instagram tagging **@SarvamAI @SarvamForDevs**, log each via the update form
- [ ] Send leaderboard updates with the Luma-registered email
- [ ] Product feedback (+10 pts): https://tally.so/r/EqK2bo
- [ ] Final submission per Discord instructions, before Dec 30 deadline

## 9. Risks

| Risk | Mitigation |
|------|-----------|
| Bulbul v4 Pro access delayed or flaky | Build against `bulbul:v4-flash`, swap model id via env var |
| Slow turns (STT + LLM + TTS) | Short lines, TTS lines in parallel, play first line while rest generate, streaming TTS |
| LLM breaks JSON | Strict schema in prompt, validate + retry once, fallback line |
| Story derails | Director gets fixed plot beats + endings, only free-form inside a beat |
| Scope creep | Freeze features Dec 29 night |

## 10. Open questions

- Bulbul v4 Pro model id, voice list, how emotion/style is controlled (Discord guide)
- Exact submission deadline time + format (Discord)
- Story theme + language for the MVP (default: Hinglish Mumbai mystery)
