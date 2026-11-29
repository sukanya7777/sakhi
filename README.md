# 🌸 Sakhi: your phone, by voice

**Sakhi is a voice agent that operates a smartphone for elderly people and people who cannot read.**
You speak in Hindi, English or Hinglish, the way you would talk to a grandchild, and Sakhi does the task: it reads the action back, waits for a "haan", and then does every step itself.

> "Kal wali photo Sunita ko bhejo" → Sakhi opens the Gallery, picks yesterday's photo, opens WhatsApp, chooses Sunita and sends it.

Built for the **Scaler × Wispr Flow "India Runs on Voice" hackathon**, theme: **Everyday access for all**.

## Try it live

**https://sukanya7777.github.io/sakhi/** (open in Google Chrome and allow the microphone; on an Android phone switch to ✅ Real phone mode). The live link uses the offline command rules. The optional AI only runs when you start the server yourself with a key.

## Run it

```bash
docker compose up
```

Open **http://localhost:3000** in **Google Chrome** (Chrome has the best Hindi speech recognition) and allow the microphone.

- No keys are needed. The app starts and every feature works offline, with its own Hindi, English and Hinglish command parser.
- No `.env` is needed. `.env.example` lists the one optional variable.
- Without Docker: `npm install && npm start` (Node 20+).

## What works in this prototype

| Say this | Sakhi does this |
|---|---|
| "Kal wali photo Sunita ko bhejo" / "कल वाली फोटो सुनीता को भेजो" | Gallery → photo → Share → WhatsApp → Sunita → Send |
| "Is number ko Ramesh beta ke naam se save karo" | Takes today's unknown caller, reads the number back digit by digit, saves the contact |
| "Hanuman Chalisa sunao" | Opens YouTube, searches, plays |
| "Meena ko phone lagao" | Two Meenas: asks "Meena Didi ya Meena Aunty?" with photos, then calls |
| "Mujhe UMANG app chahiye" | Play Store → checks it's the genuine app → installs → opens |
| "Pappu ka number Sunita ko bhejo" | Sends Pappu's contact card to Sunita on WhatsApp |
| **"Sakhi, main phas gaya"** | Describes the current screen, warns about and closes scam pop-ups, brings the user safely home |
| "Bank wale ko OTP bata do" | Refuses, and explains that banks never ask for OTPs |
| "Ramesh ko 500 rupaye bhejo" | Refuses money actions without family |

### Two modes
- **📱 Simulator:** the judges' view. A phone on screen where you watch Sakhi do every tap by itself.
- **✅ Real phone:** open the same link in Chrome on an Android phone. Sakhi opens the **real** YouTube, Phone dialler, Contacts, Play Store and WhatsApp share sheet. The user presses one green button to finish, because browsers do not let a web page tap inside other apps.

### Designed for people who cannot read
- One huge mic button, plus a big **✋ Ruko** (stop) and **🔁 Phir se** (repeat).
- Every reply is spoken slowly in a warm voice and shown as a large caption. Hindi replies are in Devanagari so the Hindi voice sounds natural.
- Contacts, photos and apps are shown as pictures, so choices can be made by tapping a face instead of reading.
- Allows long pauses: Sakhi waits for 1.8 seconds of silence before deciding you have finished.
- If Sakhi mishears twice, it switches to big picture buttons.
- Handles mixed Hindi and English, Devanagari and roman text, and misspelt names ("Suneeta" → Sunita), and asks when two people share a name.
- Clear guidance when the microphone is blocked, when there is no internet, or when the browser has no speech recognition.

## How it works

```
🎤 Chrome speech recognition (hi-IN / en-IN)
   → public/js/nlu.js     offline intent + detail extraction (Hindi, English, Hinglish, Devanagari)
   → public/js/app.js     dialogue: ask for missing details → read back → "haan" → act
   → simulator screens (public/js/screens.js)  or  real Android apps (real-phone mode)
   → 🔊 browser text-to-speech reply
Optional: server.js /api/understand → Claude, only for commands the offline rules miss
```

- **Speech in and out:** the browser's Web Speech API, which is free and needs no key.
- **Understanding:** a rule-based parser written for this hackathon (`npm test` runs 24 Hindi, English and Hinglish command tests).
- **Optional AI:** set `ANTHROPIC_API_KEY` and unclear commands go to Claude, which returns structured JSON. Without a key the app shows "key not set" and uses the offline rules.

## Project structure

```
server.js              tiny Node server: static files + optional /api/understand
public/index.html      page layout
public/style.css       phone + accessible UI styles
public/js/app.js       voice loop, dialogue, task runner, rescue, real-phone actions
public/js/nlu.js       Hindi / English / Hinglish understanding
public/js/screens.js   simulated Android screens
public/js/data.js      sample contacts, photos, videos, apps (all fictional)
test/nlu.test.js       command-understanding tests
```

## Honest limits of this prototype
- The simulator uses sample contacts and photos. In real-phone mode the photo shared is a generated sample image.
- Fully automatic tapping inside other apps on a real phone needs a native Android app using the Accessibility Service. That is the next step, after the hackathon.
- Speech recognition quality depends on Chrome's speech service and needs an internet connection.
