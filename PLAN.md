# Kahani Live: Project Plan

## 1. Problem

- Indian-language audio entertainment is passive (radio, audiobooks) and English-first.
- Voice AI demos are mostly flat, single-voice assistants.
- Nobody offers an **interactive, multi-character, emotional** story experience in Indian languages.

## 2. Solution

A real-time voice app where the user plays a character in an audio drama. AI characters with distinct Bulbul v4 Pro voices react with emotion, and the story branches based on what the user says.

## 3. MVP scope (must ship by Dec 30)

- [ ] 1 polished story: e.g. *"Mumbai Local Mystery"* (detective, Hinglish)
- [ ] 3–4 characters, each with its own voice + emotion range
- [ ] Push-to-talk voice input (STT), Hindi/Hinglish/English
- [ ] Story Director LLM with story state + branching (3+ endings)
- [ ] Multi-voice emotional TTS playback (Bulbul v4 Pro)
- [ ] Simple web UI: scene, character avatars, transcript, mic button
- [ ] **Voice Lab tab** (test harness): compare voices/emotions, latency, STT round-trip accuracy
- [ ] Feedback report for Sarvam team
- [ ] 2-min demo video

**Stretch:** barge-in (interrupt characters), background music/SFX, second story (mythology), Tamil/Telugu, shareable episode recording.

## 4. Architecture

```
[Browser UI]
  mic ──► /api/turn (audio)
           │
           ├─ Sarvam STT (Saarika) ─► user text
           ├─ Story Director (Sarvam-M)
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

### Proposed stack (team to confirm)

- **Backend:** Python FastAPI (or Node), Sarvam SDK/REST
- **Frontend:** React/Next.js or simple Vite app
- **Config:** `stories/*.yaml` (characters, voices, plot beats, endings)
- **Secrets:** `.env` with `SARVAM_API_KEY` (never commit)

## 5. Repo structure (planned)

```
kahani-live/
├── backend/        # API, Sarvam clients, director
├── frontend/       # web UI
├── stories/        # story + character configs
├── voicelab/       # test harness + results
├── docs/           # feedback report, demo assets
├── README.md
└── PLAN.md
```

## 6. Team split

| Lane | Owner | Tasks |
|------|-------|-------|
| Voice pipeline | Ajay | STT + TTS clients, streaming, latency |
| Story engine | TBD | Director prompt, state, branching, story YAML |
| Frontend | TBD | UI, mic, playback queue, avatars |
| Voice Lab + demo | TBD | Test harness, feedback report, video, social posts |

## 7. Timeline

| Day | Goal |
|-----|------|
| **Dec 25** | Repo, plan, API keys, Discord, read Bulbul v4 Pro guide |
| **Dec 26** | End-to-end loop: speak → STT → LLM → TTS → play (1 character) |
| **Dec 27** | Multi-character voices + emotions, story state, first full story |
| **Dec 28** | UI polish, branching endings, Voice Lab tab |
| **Dec 29** | Stretch features, feedback report, demo video |
| **Dec 30** | Final fixes, submit |

## 8. Hackathon scoring checklist

- [ ] Repo **public**, commit **every day** (scanner tracks streak + Sarvam products)
- [ ] Use multiple Sarvam products (STT, LLM, TTS, Translate)
- [ ] Daily posts on X/LinkedIn tagging **@SarvamAI @SarvamForDevs**, log via update form
- [ ] Submit product feedback (+5 pts): https://tally.so/r/EqK2bo
- [ ] Final submission via Discord instructions before Dec 30

## 9. Open questions

- Bulbul v4 Pro API details, voice list, emotion controls (check Discord guide)
- Streaming support for STT/TTS?
- Backend language: Python vs Node?
