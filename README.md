# Kahani Live 🎙️

**Live interactive audio drama in Indian languages, powered by Sarvam AI (Bulbul v4 Pro).**

Built for the [Sarvam Year-End Hackathon](https://www.sarvam.ai/year-end-hackathon) (Dec 25 – 30), **Beta Testers track**.

## The idea

A radio drama where **you are a character**. You speak, and the AI characters respond in their own expressive voices and emotions while the story branches in real time, in Hindi, Hinglish, Tamil and more.

> "Not a chatbot. A story that talks back."

## How it works

```
Mic → Saaras (saaras:v4) → Story director (sarvam-105b-conversations) → Bulbul (bulbul:v4-pro) → Speaker
```

1. **Listen**: tap to speak. Saaras turns your voice into text and keeps mixed speech such as Hinglish.
2. **Direct**: Sarvam 105B plays the characters. It returns each line as JSON: `{character, emotion, text, english}`.
3. **Perform**: every character has their own Bulbul v4 Pro voice, and each line carries an emotion tag.
4. **Branch**: clues, the arrest and the four endings are decided in our code, not by the model.

## The story: The last local to Virar

A red bag vanishes on the last Mumbai local of the night. You are the detective. Inspector Rao is on the case with you, and there are two suspects to question: Meera and Chotu. Each question moves the train one stop, so you have 12 before Virar. Find two clues, then name the thief.

You can play in Hindi, English, Tamil, Telugu, Bengali, Marathi, Gujarati, Kannada, Malayalam, Punjabi or Odia, with English subtitles.

| Path | What it does |
|------|--------------|
| `src/app/play/player.tsx` | The game screen, at `/play` |
| `src/app/page.tsx` | A scene to listen to, at `/` |
| `src/app/api/turn/route.ts` | One turn: voice or text in, the characters' lines out |
| `src/app/api/tts/route.ts` | One line in, MP3 out |
| `src/lib/director.ts` | Prompts, clue rules and endings |
| `src/lib/story.ts` | Cast, voices, stations and shared types |
| `src/lib/sarvam.ts` | All Sarvam API calls |

Stack: Next.js (App Router, TypeScript, Tailwind), Supabase (optional), deployed on Vercel.

## Run locally

```bash
cp .env.example .env.local   # add SARVAM_API_KEY
npm install
npm run dev                  # http://localhost:3000
```

See [PLAN.md](PLAN.md) for the full plan, tasks and team split.

## Team

| Name | Role |
|------|------|
| Ajay Patel ([@eng-ajay](https://github.com/eng-ajay)) | Lead, voice pipeline, Voice Lab, feedback report, checkpoints |
| Jeevarathinam V ([@Jeevav62](https://github.com/Jeevav62)) | Game loop, story director (LLM), latency + robustness |
| Krishna Purwar ([@workwithpurwarkrishna](https://github.com/workwithpurwarkrishna)) | Voices + emotions, frontend UI and polish |
| Ossai ([@ArockiyaOssia](https://github.com/ArockiyaOssia)) | Deploy, demo video, social + leaderboard |

## License

MIT
