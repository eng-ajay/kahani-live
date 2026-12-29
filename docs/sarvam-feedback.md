# What we found while building on Sarvam

Notes for the Sarvam team, from building Kahani Live between Dec 25 and Dec 29, 2026. The numbers are from our own tests from India.

## Bulbul v4 Pro

We made more than 400 test takes on `/text-to-speech/stream` (24 kHz `linear16`), besides the game itself. Hiss was measured from the sound, clarity with Saaras, and how natural it is by ear.

### 1. The voice gets stuck on an "s"

The same request is fine one time and full of "shhh" the next time.

| Listen | Voice and tag | Text | Length | Hiss |
| --- | --- | --- | --- | --- |
| [Recording 1](evidence/zarina-happy-6s-hiss.mp3) | `zarina_en_conversation`, `<happy>` | `<happy>I was just sleeping. I really don't know anything about that bag.` | 11.8 s, others 4.1 to 6.4 s | 5.9 s |
| [Recording 2](evidence/zarina-fear-4s-hiss.mp3) | `zarina_en_conversation`, `<fear>` | `<fear>I... I was just sleeping, sir.</fear> I really don't know anything.` | 9.1 s, [a good take](evidence/zarina-fear-same-line-normal.mp3) is 4.7 s | about 4 s |
| [Recording 3](evidence/roopa-fear-2s-hiss.mp3) | `roopa_en_conversational`, `<fear>` | the same as recording 2 | 6.5 s | 1.9 s |

![Spectrograms of recordings 1, 2 and 3, and of a good take. In the three bad ones, a long block of noise starts at the s sounds of "was just sleeping". In the good one, the s is short.](evidence/hiss-spectrograms.jpg)

From top to bottom: recordings 1, 2 and 3, and a good take.

- **It starts at the "s" sounds of "wa*s* ju*st s*leeping".** In recording 1 the word is lost too: Saaras hears "I was leaping".
- **We tested that.** Zarina said the line 60 times with those sounds, and 60 times with "I went home early" in their place: a third each with `<happy>`, `<fear>` and no tag. Hiss over 1 second: **4 of 60** with them, **0 of 60** without. That is a small sample, but it points to the model repeating a sound that it should leave.
- **It is not only the tag, but the tag makes it worse.** The scared line hissed for over 1 second in 11 of 124 takes, and the same line without a tag in 2 of 24, so it is about as common. But without a tag the longest hiss was 1.6 seconds. With one, it was 5.9.

**What would help:** stop a sound that goes on for longer than speech can, and try that part again.

### 2. The length of a line is not stable

Eight takes of the same line, for each tag. Shortest to longest, in seconds:

| Tag | Zarina, English | Sarika, Hindi |
| --- | --- | --- |
| no tag | 3.3 to 5.1 | 2.6 to 3.9 |
| `<happy>` | 4.1 to 11.8 | 3.5 to 4.4 |
| `<sad>` | 4.3 to 6.2 | 3.4 to 4.0 |
| `<angry>` | 3.4 to 5.8 | 3.1 to 3.6 |
| `<fear>` | 3.9 to 7.0 | 3.4 to 3.9 |
| `<confused>` | 3.9 to 5.4 | 3.2 to 3.8 |
| `<whisper>` | 5.0 to 7.7 | 3.6 to 5.9 |
| `<shout>` | 4.2 to 7.7 | 3.3 to 4.2 |

The Hindi voice is much steadier than the English one. A line that can take twice as long is hard to use in a live talk, a dub or an animation.

### 3. Problems in the API

- **`seed` is accepted and does nothing.** Two requests with the same text, voice and `seed: 7` came back as 1.5 and 2.3 seconds of audio. An error would be clearer, and a working seed would be better: then a good take can be repeated.
- **An unknown tag is read out loud.** `<nervous>I did not take the bag.` is spoken as "Less than nervous, greater than I did not take the bag", in 6 of 6 takes. `[GASP]` is read too. A model that writes the lines will make up a tag sooner or later. An error, or silence, would be safer.
- **An emotion tag colours everything after it.** We close each tag after the first sentence, or the whole line sounds scared. This is not obvious from the guide.
- **It is hard to see which voice runs on which model.** We found out from errors. A `models` field in the voice list would solve it.

### 4. Voices

- **They do not sound like real people yet, by ear.** Calm lines are the best. With an emotion, one take is good and the next one is stretched or overdone. So most lines in our game are calm, and an emotion is used only when something just happened.
- **Native voices with emotion are missing in some languages.** Every Tamil woman we tried (`nila`, `meenakshi`, `thenmozhi`) runs only on v4 Flash, so our Tamil Meera cannot sound scared. In Kannada, `chetan` was the only man we found on v4 Pro. For Gujarati we use a Hindi voice for the inspector.

### 5. What is very good

- **Speed.** The first sound came after 0.22 seconds (middle of 128 requests), and 9 of 10 came within 0.24 seconds. That is fast enough to cut in on a character.
- **Numbers.** `₹1,25,000`, `₹40,000`, `12:45 AM` and `29/12/2026` were read right in 12 of 12 takes, in Hindi and English.
- **Station names and mixed speech.** Jogeshwari, Nalasopara and Bhayandar were right in 6 of 6 takes, and "मेरी first class ticket platform पर गिर गई थी" in 3 of 3.

## Saaras v4

- **It hears the voices well.** For 36 Bulbul lines in Hindi, English, Tamil and Kannada, 97 to 100% of the letters came back.
- **Key terms and silence:** with key terms set, silence and noise sometimes came back as one of those terms. We turned them off.

## Voice Agents browser SDK

- **The agent's voice clicks.** `BrowserAudioInterface.output` changes the sample rate of every 50 or 100 ms chunk on its own, from 16 kHz to the rate of the speaker. The chunks no longer meet at the joints, and we heard clicks. We counted 23 in one 20 second call. When we played the same kind of call through one 16 kHz `AudioContext`, the count was 0. This could be the default in the SDK.
- **The voice arrives slower than it plays.** In one 21 second call, the audio fell 1.8 seconds behind. After the first 50 ms chunk there was a wait of 0.28 seconds. In long stretches, each 100 ms of sound took about 102 to 104 ms to arrive. The SDK starts to play at once, so the voice can stop in the middle of a word. We wait 0.6 seconds first. Sending the audio a little faster than real time would solve it.

## Sarvam 105B

- With a JSON schema, the reply was often padded with empty lines until it ran out of tokens. `frequency_penalty: 0.1` stops it. A higher value broke Tamil spelling.

## Translate

- Mayura in `modern-colloquial` mode turned "sold chai to her" into "sold her chai". `classic-colloquial` keeps who did what.

## Try it

The [Voice Lab](https://kahani-live.vercel.app/lab) in this project says any line in any of our voices, times the first sound, and shows what Saaras heard.
