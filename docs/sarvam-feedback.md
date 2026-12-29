# What we found while building on Sarvam

Notes for the Sarvam team, from building Kahani Live between Dec 25 and Dec 29, 2026. The numbers are from our own tests from India.

## Bulbul v4 Pro

### A scared line sometimes turns into a long "shhh"

- Text: `<fear>I... I was just sleeping, sir.</fear> I really don't know anything.`
- Voice `zarina_en_conversation`, `en-IN`, `bulbul:v4-pro`, `/text-to-speech/stream`, 24 kHz `linear16`.
- One reply was 9.1 seconds long and has about 4 seconds of hiss in it: [listen](evidence/zarina-fear-4s-hiss.mp3). The same request at another time is fine, 4.7 seconds: [listen](evidence/zarina-fear-same-line-normal.mp3).
- We sent the same line 58 more times for each of two voices. The long one did not come back, but shorter hiss did:

| Voice                     | Tries | Hiss over 1 second | Longest hiss | Length of the same line |
| ------------------------- | ----- | ------------------ | ------------ | ----------------------- |
| `roopa_en_conversational` | 58    | 9                  | 1.9 s        | 4.3 to 7.0 s            |
| `zarina_en_conversation`  | 58    | 2                  | 1.3 s        | 4.3 to 8.2 s            |

**What would help:** a limit on non-speech sound, and a `seed` so that a good take can be repeated.

### Other points

- **An emotion tag colours everything after it.** We close each tag after the first sentence, or the whole line sounds scared. This is not obvious from the guide.
- **Lines with an emotion often sound less natural than calm ones.** This is by ear. One take is good, and the next one is stretched. So most lines in our game are calm, and an emotion is used only when something just happened.
- **An unknown tag is read out loud.** An error, or silence, would be safer.
- **Native voices with emotion are missing in some languages.** Every Tamil woman we tried (`nila`, `meenakshi`, `thenmozhi`) runs only on v4 Flash, so our Tamil Meera cannot sound scared. In Kannada, `chetan` was the only man we found on v4 Pro. For Gujarati we use a Hindi voice for the inspector.
- **It is hard to see which voice runs on which model.** We found out from errors. A `models` field in the voice list would solve it.
- **It is fast.** The first sound came after 0.13 to 0.28 seconds in our Voice Lab.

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
