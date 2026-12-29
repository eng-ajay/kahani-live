# Kahani Live 🎙️

**Live interactive audio drama in Indian languages, powered by Sarvam AI (Bulbul v4 Pro).**

**Play it now: [kahani-live.vercel.app](https://kahani-live.vercel.app)**. Allow the microphone and talk.

**Watch the demo (2:49): [kahani-live.vercel.app/watch](https://kahani-live.vercel.app/watch)**

Built for the [Sarvam Year-End Hackathon](https://www.sarvam.ai/year-end-hackathon) (Dec 25 – 30), **Beta Testers track**.

## The idea

A radio drama where **you are a character**. You speak, and the AI characters respond in their own expressive voices and emotions while the story branches in real time, in Hindi, Hinglish, Tamil and more.

> "Not a chatbot. A story that talks back."

## How it works

```
Mic → Saaras (saaras:v4) → Story director (sarvam-105b-conversations) → Bulbul (bulbul:v4-pro) → Speaker
```

1. **Listen**: just talk, no button. You can also interrupt. Saaras turns your voice into text and keeps mixed speech such as Hinglish.
2. **Direct**: Sarvam 105B plays the characters. It returns each line as JSON: `{character, emotion, text, english}`.
3. **Perform**: every character has their own Bulbul v4 Pro voice, and each line carries an emotion tag.
4. **Branch**: clues, the arrest and the four endings are decided in our code, not by the model.

## All 11 Sarvam products, and what each one does here

| Product | In the game | Code |
|---------|-------------|------|
| Saaras | Hears the detective, hands-free, in 11 languages | `transcribe` in `src/lib/sarvam.ts` |
| Sarvam 105B | Plays the characters and directs the scene | `src/lib/director.ts` |
| Token Factory | Serves 105B, with Gemma 4 as the backup | `chatJson` in `src/lib/sarvam.ts` |
| Sarvam Prism | Decides fast: is this an accusation? Did you say yes to the arrest? | `decide` in `src/lib/sarvam.ts` |
| Bulbul | Gives each character a voice and emotions, streamed | `src/app/api/tts/route.ts` |
| Mayura / Sarvam Translate | Subtitles in any of the 11 languages | `src/app/api/translate/route.ts` |
| Dictate | "Take a note": your spoken note as clean text, names spelled right | `src/app/api/note/route.ts` |
| Document AI | "Show a paper": pick a paper from the story or your own photo, and the characters react to it | `readPaper` in `src/lib/sarvam.ts` |
| Voice Agents | "Call for a hint": phone Savita in the control room for one hint | `src/app/play/control-room.ts` |
| Cowork | A reporter agent writes tomorrow's front page about your case | `src/lib/newsroom.ts`, `scripts/setup-newsroom.mjs` |
| Content Studio | Dubs the trailer, with the voices kept | `scripts/dub-trailer.mjs`, `public/trailer/` |

## The story: The last local to Virar

A red bag vanishes on the last Mumbai local of the night. You are the detective. Inspector Rao is on the case with you, and there are two suspects to question: Meera and Chotu. Each question moves the train one stop, so you have 12 before Virar. Find two clues, then name the thief.

You can play in Hindi, English, Tamil, Telugu, Bengali, Marathi, Gujarati, Kannada, Malayalam, Punjabi or Odia, with subtitles in any of them. You can also change the language in the middle of the story: just talk in another one.

| Path | What it does |
|------|--------------|
| `src/app/play/player.tsx` | The game screen, at `/play` |
| `src/app/page.tsx` | The home page, at `/` |
| `src/app/watch/page.tsx` | The demo video, at `/watch` |
| `src/app/lab/` | Voice Lab, at `/lab`: say any line, time it, and see what Saaras heard |
| `src/components/` | The carriage, and the characters as moving drawings |
| `src/app/api/turn/route.ts` | One turn: voice or text in, the characters' lines out |
| `src/app/api/tts/route.ts` | One line in, MP3 out |
| `src/lib/director.ts` | Prompts, clue rules and endings |
| `src/lib/story.ts` | Cast, voices, stations and shared types |
| `src/lib/sarvam.ts` | All Sarvam API calls |

Stack: Next.js (App Router, TypeScript, Tailwind), deployed on Vercel in Mumbai (`vercel.json`), close to the players and to Sarvam. From the US region, each reply took about 1.4 seconds longer in our test.

## Run locally

You need Node.js 20 or newer and a [Sarvam API key](https://indus.sarvam.ai/key-management).

```bash
npm install
cp .env.example .env.local   # add SARVAM_API_KEY
npm run dev                  # http://localhost:3000/play
```

That is enough to play the whole case. Two extras need their own settings in `.env.local`:

| Extra             | Settings                                                                                          | How to get them                                                  |
| ----------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Morning newspaper | `SARVAM_NEWSROOM_AGENT_ID`                                                                        | Run `npm run setup:newsroom`. It prints the ID.                  |
| Control room call | `SARVAM_VOICE_AGENTS_KEY`, `SARVAM_ORG_ID`, `SARVAM_WORKSPACE_ID`, `SARVAM_CONTROL_ROOM_AGENT_ID` | Make an agent in Sarvam Voice Agents, then copy its IDs and key. |

On Vercel, add the same settings under Environment Variables, then deploy `main`.

See [PLAN.md](PLAN.md) for the full plan, tasks and team split.

## The 3D coach

The coach is one Three.js scene in `src/components/coach/`, and the pages share it. A still picture shows first, and the scene fades in behind it. A device without WebGL gets the drawn coach instead.

- **Props:** modelled in [Sculta](https://sculta.org) (`models/coach.sculta`). To build them again: `npx -y sculta-3d eval --scene --out public/models/coach.glb models/coach.sculta`
- **Sounds:** `public/sfx/` has CC0 sounds from [free-sfx-library](https://github.com/Robj1925/free-sfx-library).
- **Mic:** `src/app/play/speaker.ts` knows how loud the game is. `speech-detector.ts` compares that with the mic, so the game never takes its own voices or sounds for the player.
- **Fonts:** Anek, under the SIL Open Font License. `src/app/fonts/` has one file for each regional script, and `public/fonts/` only the letters of the language names.

## Team

| Name | Role |
|------|------|
| Ajay Patel ([@eng-ajay](https://github.com/eng-ajay)) | Lead, coordination, reviews |
| Jeevarathinam V ([@Jeevav62](https://github.com/Jeevav62)) | Game loop, story director (LLM), Voice Lab, feedback report, checkpoints |
| Krishna Purwar ([@workwithpurwarkrishna](https://github.com/workwithpurwarkrishna)) | Voices + emotions, frontend UI and polish |
| Ossai ([@ArockiyaOssia](https://github.com/ArockiyaOssia)) | Deploy, demo video, social + leaderboard |

## License

MIT
