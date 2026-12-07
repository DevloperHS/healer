<div align="center">

<img src="devpost/healer-icon.png" alt="HEALER logo" width="96" height="96">

# HEALER

**A calm chakra meditation companion for Snap Spectacles.**

A soft glowing orb floats in your room. Pick a chakra, hear its chant, set a timer<br>
and meditate with almost nothing to read or hold.

<br>

![Lens Studio](https://img.shields.io/badge/Lens_Studio_5.25-FFFC00?style=flat-square&logo=snapchat&logoColor=black)
![Spectacles](https://img.shields.io/badge/Snap_Spectacles-111111?style=flat-square&logo=snapchat&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
<br>
![Interaction Kit](https://img.shields.io/badge/Spectacles_Interaction_Kit-555555?style=flat-square)
![UI Kit](https://img.shields.io/badge/Spectacles_UI_Kit-555555?style=flat-square)
![LEAF](https://img.shields.io/badge/LEAF_tests-12_scenarios-5AA469?style=flat-square)
![Size](https://img.shields.io/badge/Lens_size-13.4_MB-lightgrey?style=flat-square)
![Status: preview](https://img.shields.io/badge/Status-Tested_in_preview-F59E0B?style=flat-square)

[**Demo**](#demo) · [**Features**](#features) · [**How it works**](#how-it-works) · [**Getting started**](#getting-started) · [**Project structure**](#project-structure) · [**Credits**](#credits)

<br>

<img src="devpost/media-gallery/04-tap-wakes-the-orb.png" alt="HEALER: the orb awake with chakra arrows in the Lens Studio preview" width="100%">

</div>

<br>

> [!IMPORTANT]
> **HEALER is tested in the Lens Studio preview, not yet on real Spectacles.** It works end to end in the preview, but a few things need real glasses to judge:
> - How easy the **double tap** is with real hands.
> - Whether the **gear and arrows** are comfortable to reach.
> - How the orb looks in a **dark room and a bright room**.

---

<a id="demo"></a>

## 🎬 Demo

<p align="center">
  <a href="https://youtu.be/zIOHLIbSajo">
    <img src="devpost/media-gallery/00-video-thumbnail.png" alt="Watch the HEALER demo on YouTube" width="80%">
  </a>
  <br>
  <sub><b>▶ Click to watch the 2:16 demo on YouTube</b></sub>
</p>

The video is recorded in the Lens Studio Spectacles preview, with the Lens's own sound. For the video only, the demo clock is on, so 5 minutes plays in 30 seconds. In normal use the timer runs in real time.

---

<a id="features"></a>

## ✨ Features

| Feature | What you get |
|:---|:---|
| 🌅 **Wordless start screen** | The orb waits with the name HEALER above it. One dot means tap, two dots mean double tap. No other text. |
| 🌈 **Seven chakras** | Root to Crown. Each has its own soft pastel orb colour and its own chant: LAM, VAM, RAM, YAM, HAM, OM, AUM. |
| 🔊 **Chant preview** | A short preview plays as you browse, so you can hear a chant before you choose it. |
| ⏱️ **Real-time timers** | 5, 10, 25 or 30 minutes, tied to the system clock. The bar takes exactly that long. |
| 🌫️ **Fading controls** | In a session the controls fade away and the progress bar becomes a faint line. Tap the orb to brighten it for a few seconds. |
| 🎉 **A gentle ending** | Soft confetti and a short fade of applause when the time is up. |
| 🔆 **Glow setting** | A small gear opens Low, Med and High, for dark and bright rooms. |

> [!NOTE]
> Spectacles add light on top of the real world, so white is the brightest colour and black shows as clear. That is why the buttons are frosted white, the chakra colours are soft pastels, and the orb is see-through with a soft glow.

### How to use it

1. **Tap** the orb to wake it.
2. Use the **arrows** to pick a chakra and listen to its preview.
3. **Tap** the orb, open the timer, pick a length and press the tick.
4. **Double tap** the orb to begin. The full chant loops until the time is up.

---

<a id="how-it-works"></a>

## ⚙️ How it works

```mermaid
flowchart LR
    A["🌅 Start<br/>tap to wake"] --> B["🌈 Choose<br/>chakra + preview"]
    B --> C["⏱️ Set time<br/>5 · 10 · 25 · 30 min"]
    C --> D["🧘 Run<br/>full chant loops,<br/>controls fade"]
    D --> E["🎉 Finish<br/>confetti + applause"]
```

1. **Start:** the orb is already in the room, small and quiet. A tap wakes it and quiet music fades in.
2. **Choose and set:** the arrows change the chakra and the orb colour. A tap opens the timer.
3. **Run:** a double tap begins. The progress bar follows the system clock, not a frame counter, so a long session stays accurate.
4. **Finish:** confetti drifts out and applause fades away.

Audio is loaded early, and the orb's glow grows with the orb, so waking it never freezes or jumps.

---

<a id="getting-started"></a>

## 🚀 Getting started

**Requirements:** [Lens Studio 5.25](https://ar.snap.com/download) or newer with Spectacles support.

```text
1. Clone this repository
2. Open specs.esproj in Lens Studio
3. Set the preview to Spectacles and press Preview Lens
4. Pinch the orb with the simulated hand to begin
```

<details>
<summary><b>Tests (LEAF)</b></summary>

<br>

HEALER has 12 automated scenarios written with Snap's LEAF framework, in `Assets/LeafTests/`. They cover:

- the full flow from the start screen to the confetti
- every timer length
- the fading progress bar
- the Glow menu
- a smooth wake-up (the biggest jump between frames went from 2.2 units to 0.2)
- a real-clock soak test: a real 5 minute run matched Lens Studio's own clock to a hundredth of a second over 150 seconds

To run them, open the LEAF panel in Lens Studio and run the scenarios. The first run after refreshing the preview can time out; run it again. Full results are in [`devpost/leaf-test-report.md`](devpost/leaf-test-report.md).

</details>

---

<a id="project-structure"></a>

## 🗂️ Project structure

```text
specs/
├── Assets/
│   ├── Scripts/        # The Lens, in TypeScript
│   ├── LeafTests/      # 12 automated LEAF scenarios
│   ├── GeneratedSFX/   # Chants, music, applause, click (13.4 MB total project)
│   └── Icons/          # Gear, arrows, tick, timer
├── Packages/           # Spectacles Interaction Kit, UI Kit, LEAF
├── devpost/            # Hackathon material: brief, write-up, chakra guide,
│                       # audio credits, test report, media gallery
└── specs.esproj        # Lens Studio project
```

| Script | Role |
|:---|:---|
| `FocusOrbMain.ts` | Ties everything together and runs the session timer on the system clock |
| `FocusOrbState.ts` | The state machine for the flow |
| `FocusOrbUI.ts` | Start screen, arrows, timer panel, progress bar, Glow menu |
| `FocusOrbOrbController.ts` | The orb, its halo, breathing and wake animation |
| `FocusOrbAudioController.ts` | Chant previews, full chants, music fade-in, click and applause |
| `FocusOrbChakras.ts` | Chakra names, colours and chants |
| `FocusOrbConfetti.ts` | End-of-session confetti |
| `FocusOrbTapDetector.ts` | Tap and double-tap timing |

The design reasoning is in [`devpost/design-brief.md`](devpost/design-brief.md), and the chakra notes are in [`devpost/chakra-guide.md`](devpost/chakra-guide.md).

---

## 🛣️ What's next

- Test on real Spectacles
- Remember the Glow setting between sessions
- Add a way to pause or stop a session
- Add more chants

---

<a id="credits"></a>

## 🎧 Credits

- **Chants and background music:** my own recordings + ("Cozy Cycles").
- **Applause:** Pixabay, used under the Pixabay licence.
- **Click sound:** a small bubble pop generated for this project (`devpost/audio-tools/gen_bubble_pop.js`).

More detail is in [`devpost/audio-credits.md`](devpost/audio-credits.md).

---

## 🏆 Hackathon

Made for the Spectacles hackathon on Devpost. The write-up is in [`devpost/devpost-writeup.md`](devpost/devpost-writeup.md). Built with Lens Studio, TypeScript, the Spectacles Interaction Kit and UI Kit, LEAF and Claude Code.

<div align="center">
<br>
<sub>Slow down. Breathe. Begin.</sub>
</div>
