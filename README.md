# कहानी Live (Kahani Live)

**An interactive audio drama in 11 languages, inside a 3D train. You are the detective: question the suspects out loud, and they answer in their own voices, in the language you just spoke.**

### [Play it now](https://kahani-live.vercel.app) · [Watch the demo (2:53)](https://kahani-live.vercel.app/watch) · [What we found in Sarvam's models](docs/sarvam-feedback.md)

Free, in the browser, on a phone or a computer. No sign-up.

[![A silent clip of the game, in a 3D train coach at night. The detective asks Chotu a question in English, the next one in Hindi and the next one in Tamil. Each time, the characters answer in that language, with English subtitles.](docs/images/languages.gif)](https://kahani-live.vercel.app/watch)

Speak **Hindi, Tamil, Telugu, Bengali, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Odia or English**, or mix them, as in Hinglish. Change the language in the middle of the story, and the same scene goes on in the new one.

Built for the [Sarvam Year-End Hackathon](https://www.sarvam.ai/year-end-hackathon), December 25 to 30, 2026. Track: **Beta Testers**.

## The problem

Stories in Indian languages are something you listen to: radio plays, audiobooks, podcasts. They talk **at** you. You cannot ask Meera why she is nervous. Voice assistants do listen, but they have one flat voice and no story.

Kahani Live puts you in the story. It is for people who love a good mystery in their own language, and for families and friends who speak more than one. After you board the train, you can play the whole case by voice, from the first question to the arrest.

## What is different

1. **The language can change at any moment.** There is nothing to press. Ask in English, then in Tamil: Saaras hears the change, and the cast goes on in Tamil without losing the story.
2. **You can cut in.** Start talking while a character talks. They stop, and answer what you just said.
3. **The model acts, and our code judges.** Sarvam 105B plays the characters, but clues, proof and the four endings are rules in code. Meera is never arrested without two clues, whatever you say.
4. **The characters react to paper.** Hold up a torn ticket, the chai seller's account book or a photo of your own. They read it, and it can go badly for them.
5. **It ends in the newspaper.** A reporter agent writes tomorrow's front page about how *you* solved the case, or did not. Read it in any of the 11 languages.
6. **You sit in the coach with them.** The carriage is a live 3D scene. The camera turns to whoever speaks, their mouths move with the voice, and their faces show the same emotion that Bulbul acts.
7. **It is also a test bench.** The [Voice Lab](https://kahani-live.vercel.app/lab) says any line with any voice and emotion in the cast, times the first sound, and shows what Saaras heard back.

## Try it in two minutes

1. Open [kahani-live.vercel.app/play](https://kahani-live.vercel.app/play), pick a language, press **Board the train** and allow the microphone.
2. Ask: *"Chotu, what did you see?"* You get the first clue, a torn ticket.
3. Ask the next one in another language: *"छोटू, मीरा के दुपट्टे पर क्या लगा है?"* He answers in Hindi.
4. Talk while somebody is talking, and they stop.
5. Press **Show a paper** and show the torn ticket. Or press **Call for a hint**, and Savita in the control room picks up the phone.
6. With two clues, say *"Meera is the thief"*, and say yes to the arrest. Then read the paper.

No microphone? You can type every question.

## The story: The last local to Virar

A red bag vanishes on the last Mumbai local of the night. Inspector Rao is on the case with you, and there are two suspects: Meera, a nervous passenger, and Chotu, a chai seller who notices everything. Each question moves the train one stop, so you have 12 questions before Virar. There are three clues and four endings: solved, no proof, the wrong person, and the last stop.

| Show them a paper (Document AI) | Phone Savita for a hint (Voice Agents) |
| --- | --- |
| ![The detective shows a torn first class ticket, and Meera answers that it is her ticket, and that she tore it by mistake](docs/images/paper.jpg) | ![A phone call with Savita in the control room, who tells the detective to start with Chotu, and ask what he found on the floor](docs/images/phone.jpg) |

When the case is over, you read about it. This is the paper of a detective who ran out of stations:

![The front page of The Virar Local Times, in English: Detective Out Of Stations, Red Bag Rides To Virar](public/demo/front-page-en.jpg)

## How it works

```mermaid
flowchart TB
    You([You speak]) --> Mic[Voice detector<br/>in the browser]
    Mic --> Saaras[Saaras v4<br/>words and language]
    Paper([You show a paper]) --> Doc[Document AI]
    Saaras --> Director
    Doc --> Director[Sarvam 105B<br/>plays the characters]
    Saaras --> Prism[Prism<br/>question or accusation?]
    Director --> Rules{Rules in our code<br/>clues, proof, endings}
    Prism --> Rules
    Rules --> Bulbul[Bulbul v4 Pro<br/>a voice and an emotion]
    Rules --> Sub[Mayura<br/>subtitles]
    Rules -->|case closed| Cowork[Cowork reporter<br/>front page]
    Bulbul --> Hear([You hear them answer])
```

1. **Listen.** There is no button to hold. A small detector in the browser tells a voice from a fan or a click ([speech-detector.ts](src/app/play/speech-detector.ts)). Saaras returns the words and the language, and keeps mixed speech as it is.
2. **Direct.** Sarvam 105B decides who answers and returns each line as strict JSON: `{character, emotion, text, english}` ([director.ts](src/lib/director.ts)).
3. **Check.** An answer in the script of another language is thrown away. If 105B is slow or its answer fails the check, a second model starts, and the first good answer wins.
4. **Perform.** Every line is streamed from Bulbul, with that character's voice and emotion. The same emotion moves the brows and eyelids of the 3D character ([people.ts](src/components/coach/people.ts)).
5. **Do not hear yourself.** The game knows how loud its own speaker is, and compares that with the mic, so it does not take its own voices for the player ([speaker.ts](src/app/play/speaker.ts)).

## All 11 Sarvam products, and why each one is here

Each one has its own job in the game.

| Sarvam product | What it does in the game | Why this one | Code |
| --- | --- | --- | --- |
| **Saaras** (`saaras:v4`, speech to text) | Hears the detective, hands-free, and tells which of the 11 languages it was | One call gives the words *and* the language, so the player never has to switch | `transcribeAny` in [sarvam.ts](src/lib/sarvam.ts) |
| **Sarvam 105B** (`sarvam-105b-conversations`) | Plays Rao, Meera and Chotu, and directs the scene | Talks like people do in all 11 languages, and follows a JSON schema | [director.ts](src/lib/director.ts) |
| **Bulbul** (`bulbul:v4-pro`, text to speech) | Gives each character a voice and feelings: fear, anger, a whisper | Emotion tags turn a line into acting. Streaming starts it fast | [tts/route.ts](src/app/api/tts/route.ts) |
| **Sarvam Prism** (`sarvam-prism`) | Is this an accusation? Did you say yes to the arrest? | "Did you take it?" must never end the game. A small model that only decides is better at it | `decide` in [sarvam.ts](src/lib/sarvam.ts) |
| **Token Factory** (`gemma4`) | Second model, for when 105B is slow or fails | The scene never stops for one bad answer | `chatJson` in [sarvam.ts](src/lib/sarvam.ts) |
| **Mayura and Sarvam Translate** | Subtitles in any of the 11 languages | Mayura keeps slang. Sarvam Translate steps in when it fails | [translate/route.ts](src/app/api/translate/route.ts) |
| **Dictate** | "Take a note": a spoken note as clean text | Drops the "um" and spells Meera and Chotu right | [note/route.ts](src/app/api/note/route.ts) |
| **Document AI** | "Show a paper": reads the ticket, or your own photo or PDF | The characters react to what is really written there | `readPaper` in [sarvam.ts](src/lib/sarvam.ts) |
| **Voice Agents** | "Call for a hint": a live phone call with Savita | A real conversation, apart from the story | [control-room.ts](src/app/play/control-room.ts) |
| **Cowork** (managed agent) | A reporter writes the front page about your case | A long, creative job that may take 10 to 35 seconds | [newsroom.ts](src/lib/newsroom.ts) |
| **Content Studio** (dubbing) | The trailer in Hindi, Tamil, Telugu and Bengali | Rao and Meera keep their own voices | [dub-trailer.mjs](scripts/dub-trailer.mjs) |

## Does it work?

On December 29 we asked the **live site** all three clue questions, by voice, in all 11 languages. Every question came in the middle of a game in another language.

| What we measured | Result |
| --- | --- |
| Language heard right | **33 of 33** |
| Characters answered in that language | **33 of 33** |
| The answer gave the clue that was asked for | **32 of 33** |
| Time from sending the recording to the written answer | middle **0.6 s**, 9 of 10 under **2.6 s**, slowest **2.7 s** |

Every question and answer is in [the log](docs/evidence/languages-live-2026-12-29.txt). In the one miss, Meera gave her answer in Gujarati, but Chotu did not contradict her. Run it yourself: `npm run check:languages -- https://kahani-live.vercel.app`.

The rules have their own tests, with no API key: `npm test` checks all 16 ways to accuse somebody, the last stop, and that no language is missing a voice or a question.

## Beta testing Bulbul v4 Pro

An audio drama is a hard test for a voice model: short lines, fast turns, sudden feelings, 11 languages. We wrote down what broke, with the exact text and the audio: **[What we found while building on Sarvam](docs/sarvam-feedback.md)**.

- **The voice can get stuck on an "s".** One `<happy>` line came out at 11.8 seconds, with 5.9 seconds of "shhh". [Listen](docs/evidence/zarina-happy-6s-hiss.mp3). With the "s" sounds, 4 of 60 takes got stuck. Without them, 0 of 60.
- **`seed` does nothing.** The API accepts it, but the same seed gave 1.5 and 2.3 seconds of audio.
- **An unknown tag is read out loud**, in 6 of 6 takes: "Less than nervous, greater than".
- **The Voice Agents browser SDK clicks.** We counted 23 clicks in one 20 second call, found the cause, and got it to 0.
- **105B can pad its JSON with empty lines.** `frequency_penalty: 0.1` stops it. A higher value breaks Tamil spelling.
- **It is fast.** The first sound from Bulbul came after 0.22 seconds, the middle of 128 requests.

## Known limits

- The check above uses computer voices, not recordings of real players. Noise and accents are harder.
- There is one story so far.
- Malayalam, Odia and three single voices (Tamil Meera, Telugu Chotu, Kannada Rao) run on Bulbul v4 Flash, which has no emotion tags.
- Gujarati Rao and Punjabi Meera use Hindi voices.
- The newspaper takes 10 to 35 seconds.
- We tested in Chrome. Other browsers and older phones are less sure.
- The characters' voices are made with Bulbul. The narrator and the detective in the demo video were made with a different voice tool.

**Privacy:** no accounts and no database. Your voice and papers go to Sarvam to be understood, and our server does not store them. What players say stays out of our logs by default. The API key never reaches the browser.

## Run it locally

You need Node.js 20 or newer (22.18 for `npm test`) and a [Sarvam API key](https://indus.sarvam.ai/key-management).

```bash
git clone https://github.com/eng-ajay/kahani-live.git
cd kahani-live
npm install
cp .env.example .env.local   # add SARVAM_API_KEY
npm run dev                  # http://localhost:3000/play
```

That is enough to play the whole case. Two extras need their own settings in `.env.local`:

| Extra | Settings | How to get them |
| --- | --- | --- |
| Morning newspaper | `SARVAM_NEWSROOM_AGENT_ID` | Run `npm run setup:newsroom`. It prints the ID. |
| Control room call | `SARVAM_VOICE_AGENTS_KEY`, `SARVAM_ORG_ID`, `SARVAM_WORKSPACE_ID`, `SARVAM_CONTROL_ROOM_AGENT_ID` | Make an agent in Sarvam Voice Agents, then copy its IDs and key. |

| Command | What it does |
| --- | --- |
| `npm test` | Tests the rules of the story. No key needed |
| `npm run check:languages` | Asks 33 spoken questions in 11 languages. Uses your credits |
| `npm run lint`, `npm run build` | Checks the code and builds the app |

On Vercel, add the same settings under Environment Variables, then deploy `main`. The app runs in Mumbai (`vercel.json`), close to the players and to Sarvam. From the US region, each reply took about 1.4 seconds longer in our test.

## Where things are

| Path | What it does |
| --- | --- |
| [src/lib/director.ts](src/lib/director.ts) | Prompts, clue rules and endings |
| [src/lib/sarvam.ts](src/lib/sarvam.ts) | The calls to Sarvam's speech, language and document APIs, with backups |
| [src/lib/story.ts](src/lib/story.ts) | Cast, voices, stations and shared types |
| [src/app/api/turn/route.ts](src/app/api/turn/route.ts) | One turn: voice, text or paper in, the characters' lines out |
| [src/app/play/](src/app/play) | The game: microphone, cutting in, script, phone call, newspaper |
| [src/app/lab/](src/app/lab) | The Voice Lab, at `/lab` |
| [src/components/coach/](src/components/coach) | The 3D coach: people, camera, light and the city outside |
| [src/components/](src/components) | The drawn coach for devices without 3D, and shared parts of the pages |
| [tests/](tests), [scripts/](scripts) | Rule tests, the language check, newsroom setup, trailer dubbing |

Stack: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Three.js, Vercel. See [PLAN.md](PLAN.md) for the plan and the team split.

## The 3D coach

The coach is one Three.js scene in `src/components/coach/`, and the pages share it. A still picture shows first, and the scene fades in behind it. A device without WebGL gets the drawn coach instead.

- **People:** Rao, Meera and Chotu are sculpted in code, in `people.ts`. They blink, look around and act eight emotions.
- **Less motion:** if your device asks for it, the train does not sway and the camera cuts without gliding.
- **Props:** modelled in [Sculta](https://sculta.org) (`models/coach.sculta`). To build them again: `npx -y sculta-3d eval --scene --out public/models/coach.glb models/coach.sculta`
- **Sounds:** `public/sfx/` has CC0 sounds from [free-sfx-library](https://github.com/Robj1925/free-sfx-library).
- **Fonts:** Anek, under the SIL Open Font License. `src/app/fonts/` has one file for each regional script, and `public/fonts/` only the letters of the language names.

## Team

| Name | Role |
| --- | --- |
| Ajay Patel ([@eng-ajay](https://github.com/eng-ajay)) | Lead, coordination, reviews |
| Jeevarathinam V ([@Jeevav62](https://github.com/Jeevav62)) | Game loop, story director (LLM), Voice Lab, feedback report, checkpoints |
| Krishna Purwar ([@workwithpurwarkrishna](https://github.com/workwithpurwarkrishna)) | Voices and emotions, frontend UI and polish |

## License

[MIT](LICENSE)
