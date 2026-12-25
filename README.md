# Kahani Live 🎙️

**Live interactive audio drama in Indian languages, powered by Sarvam AI (Bulbul v4 Pro).**

Built for the [Sarvam Year-End Hackathon](https://www.sarvam.ai/year-end-hackathon) (Dec 25 – 30), **Beta Testers track**.

## The idea

A radio drama where **you are a character**. You speak, and the AI characters respond in their own expressive voices and emotions while the story branches in real time, in Hindi, Hinglish, Tamil and more.

> "Not a chatbot. A story that talks back."

## How it works

```
Mic → Sarvam STT (saaras:v4) → Story Director LLM (sarvam-105b) → Bulbul v4 Pro TTS (multi-voice, emotional) → Speaker
```

1. **Listen**: push-to-talk speech-to-text with code-mixed (Hinglish) input.
2. **Direct**: an LLM "director" keeps story state (plot, characters, scene) and returns the next lines as structured JSON: `{character, emotion, text}`.
3. **Perform**: each character is mapped to a distinct Bulbul v4 Pro voice and style.
4. **Branch**: the user's choices change the plot.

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
| Ajay Patel ([@eng-ajay](https://github.com/eng-ajay)) | Lead, voice pipeline (STT/TTS, audio), Voice Lab |
| Krishna Purwar ([@workwithpurwarkrishna](https://github.com/workwithpurwarkrishna)) | Story engine (LLM director), frontend UI |

## License

MIT
