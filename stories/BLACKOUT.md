# Blackout: UI handoff

Full story data: [`blackout.json`](blackout.json). This page covers what the UI needs.

**Contains spoilers.** The killer is Haripada.

## Keep the solution out of the browser

`blackout.json` has two parts:

- `public`: title, characters, scenes, beats, opening lines. Safe for the UI.
- `director`: killer, clues, endings, rules. **Server only.** Client components must not import the JSON file, or the solution ships in the page source. Read it on the server and pass down `public`.

Clue names, ending titles and all later lines reach the UI through `/api/director` as they happen.

## Mood

Calcutta, August 1943. Wartime blackout, monsoon rain, one lantern. Serious and quiet, never spooky-fun.

Images that repeat in the story, and can drive the visual design:

- **Lantern light.** Only the person speaking is lit. Everyone else is a silhouette.
- **Blackout paper** on the windows. No outside light until dawn.
- **The ledger.** Ruled pages and ink. A natural home for found clues.
- **A handful of rice.** The emotional centre. Show it only during the confession.
- **Step, stick, step, stick.** Haripada's limp. The player hears it before they know what it means.

## Screens and states

| State | What the player sees |
|---|---|
| Intro | Title, tagline, content note, start button (browsers need a click before audio plays) |
| Scene | Current scene, characters present, speaker lit |
| Listening | Mic held, player is speaking |
| Thinking | Waiting for the reply. Rain and clock keep going so silence feels intended |
| Speaking | Line plays, Hindi text with English subtitle |
| Clue found | New entry in the ledger. No explanation of what it proves |
| Accusation | Three suspects, player names one by voice (tap as backup) |
| Choice | Only two options: tell the police, or stay silent |
| Ending | Ending title, last lines, replay button |

Clock runs from 12:00 AM to 5:00 AM across 15 turns, 20 minutes per turn. The page can grow lighter as dawn nears.

## Endings

| Ending | How to reach it |
|---|---|
| The Law | Accuse Haripada with proof, tell the police |
| The Silence | Accuse Haripada with proof, stay silent |
| Half a Truth | Accuse Haripada without proof |
| The Wrong Name | Accuse Hemlata or Prabir |

Proof means two clues: `limp_steps` and `glass_seen`.

## Shortest full playthrough (for the demo video)

1. "मेज़ दिखाइए।" finds the milk ring
2. "बही में क्या लिखा है?" finds the rice ledger
3. "हेमलता जी, आपकी साड़ी गीली क्यों है?" finds the wet saree
4. "अंदर आते वक़्त क्या सुना?" finds the steps on the stairs
5. "प्रबीर, जेब में क्या है?" finds the spare key
6. "मेज़ पर गिलास था?" finds the missing glass
7. "हरिपद, गाँव में कौन है?" finds the letter
8. "क़ातिल हरिपद है।" makes Nirmal ask if you are sure (beat becomes `accusation`)
9. "हाँ, पक्का।" leads to the confession (beat becomes `choice`)
10. "सच बता दीजिए।" or "चुप रहते हैं।" leads to the ending

## Sound effects used

`siren_fading`, `door_creak`, `limp_and_stick`, `key_drop`, `rice_grains_falling`, `car_approaching`, `glass_set_down`

Ambience: `rain_on_shutters`, `rain_distant`, `rain_on_tin`, `rain_dripping`, `wall_clock`, `street_voices_faint`, `crows`

These are names only. No audio files exist yet.
