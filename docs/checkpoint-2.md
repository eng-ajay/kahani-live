# Checkpoint 2 submission (Dec 26)

Submit: https://tally.so/r/q5Pq27 · Due Dec 26, 11:59 PM IST

**Problem + what we're building**
Indian-language audio stories are passive and voice AI sounds flat. Kahani Live is a live interactive audio drama: you speak as a character, and AI characters reply in expressive Hindi/Hinglish voices while the story branches.

**Sarvam product**
Sarvam's latest TTS model

**What it does in our project**
It gives every character (narrator, inspector, suspect) a voice and an emotion (angry, fearful, whispering, sighing), so a written scene becomes a radio-drama performance.

**How it's connected**
A Next.js API route (`/api/tts`) calls Sarvam's streaming text-to-speech endpoint server-side with the line, voice id, language and emotion tag. The browser plays the scene line by line from the returned MP3 audio.

**15-second recording**
<link: screen recording of localhost:3000 → "Play scene", set to anyone-with-link>
