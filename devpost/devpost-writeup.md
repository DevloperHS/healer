# HEALER

HEALER is a calm and relaxing meditative companion in your room that guides you through a short meditation, using Vedic methodologies (Shatchakra Nirupana) in this stressful world.

- Demo video: [add your YouTube link]
- Code: [add your repository link]

---

## Inspiration

We live in a stressful world, and a calm moment is hard to find. Most meditation apps live on a phone, where notifications are one swipe away.

I wanted a calm, relaxing companion that sits in your room and guides you through a short meditation.

HEALER draws on Vedic methods, from the Shatchakra Nirupana, an old text on the chakras:

- Each chakra has its own orb colour and its own seed sound to chant.
- You choose one and spend a short session with it.
- The chant and the colour give your mind one gentle thing to follow.

Spectacles suit this well. You sit, look up and keep your hands in your lap.

So how about is a quiet companion that waits in your room, with almost nothing to read and nothing to hold.

---

## What it does

HEALER is that calm companion. It is a soft, glowing orb that floats about one metre in front of you and guides a short meditation, one chakra at a time.

### The start screen

When you open HEALER, the orb is already there, small and quiet. It waits for you.

- The name HEALER floats above it.
- Two small dot symbols show how to use it: one dot for a tap and two dots for a double tap.
- There is no other text, so there is nothing to read before you begin.

A tap wakes the orb. It grows, quiet music fades in, and two arrows appear, ready for you to choose a chakra.

### Choosing a chakra

The arrows take you from one chakra to the next, and the orb changes colour as you go.

- Each chakra has its own chant: LAM, VAM, RAM, YAM, HAM, OM and AUM.
- A short preview of the chant plays, so you can hear it before you choose.

When one feels right, you are ready to begin.

### Starting a session

You choose the chakra, then set the time.

- Tap the orb to choose the chakra.
- Tap again to open the timer.
- Pick 5, 10, 25 or 30 minutes and press the tick.
- Double tap the orb to begin.

The full chant now plays and loops until the time is up.

### During and after

Now the orb stays with you, and the controls fade away.

- The progress bar becomes a faint line above the orb.
- Tap the orb and the bar brightens for a few seconds, so you can check the time.
- When the timer ends, soft confetti drifts out and a short round of applause fades away.

### Glow setting

Every room is different, so the orb's brightness can change too. A small gear at the top opens a Glow menu with Low, Med and High.

Pick Low for a dark room and High for a bright one.

---

## How I built it

I built HEALER in Lens Studio 5.25 using claude-code as my coding patner and TypeScript as my support. 

The Spectacles Interaction Kit and the UI Kit handle the pinches and buttons while I handled the manual feature testing to meet quality standards.

### The look

I wanted the orb to feel calm in any room. The Spectacles display adds light on top of the real world, so white is the brightest colour and black shows up as clear.

- The buttons are frosted white.
- The chakra colours are soft pastels, because strong reds and blues glare in a dark room.
- The orb is see-through, with a soft glow around its edge.

### The sound

Sound matters a lot in a meditation, so I kept it gentle.

- The chants and the background music are my own recordings. I cut one section for each chakra.
- The applause comes from Pixabay.
- The click sound is a small bubble pop that I generated with a script.

### The tests

A calm app still has to work every time. I wrote 12 automated scenarios with Snap's LEAF framework. They cover:

- the full flow from the start screen to the confetti
- every timer length
- the fading progress bar
- the Glow menu

---

## Challenges I ran into

A few things took real work to get right.

### The timer had to be exact

A meditation timer that runs fast is useless.

- I tied the countdown to the system clock and tested all four lengths.
- In a real 5 minute run, the bar matched Lens Studio's own clock to a hundredth of a second over 150 seconds.
- I also found a bug of my own. Some tests turned on a fast demo clock in the preview and left it on, so a later timer finished in seconds.
- That clock now switches itself off.

### The orb jumped when it woke up

At first the orb did not wake up smoothly. A screen recording showed me what I could not see by eye.

- The music file loaded at the moment of the tap and froze the Lens for 0.8 seconds.
- The glow ring stayed full size while the orb was still small.
- Now the audio loads early and the glow grows with the orb.
- A test measures the biggest jump between frames. It went from 2.2 units to 0.2.

### Outlines popped in

Buttons appeared hard while their text faded in softly. Lens Studio fades the fill of a rounded shape and leaves its outline at full strength.

I wrote a small helper that fades both.

### The 25 MB limit

Spectacles Lenses must stay under 25 MB, and my audio pushed the project to 25.7 MB.

I re-encoded the chants and the music smaller and brought it down to 13.4 MB.

---

## Accomplishments that I'm proud of

Here is what I am happiest with:

- A start screen that uses no words except the name.
- Timers that follow the real clock, checked against a clock the Lens does not control.
- A wake up that stays smooth, backed by a measurement.
- A calm look designed for both dark and bright rooms.
- 12 automated tests that run in the preview.

---

## What I learned

Two lessons stayed with me:

- Measuring beats guessing. Watching my own screen recording frame by frame found problems I had looked past for hours.
- An additive display feels different. Brightness works like opacity, so a design that looks gentle on a monitor can look harsh in a dark room.

---

## What's next for HEALER

So far I have tested HEALER in the Lens Studio preview. I have not run it on a pair of Spectacles yet.

First, test it on real glasses:

- Is the double tap easy with real hands?
- Are the buttons comfortable to reach?
- Does the orb look right in real rooms?

After that:

- Remember the Glow setting between sessions.
- Add a way to pause or stop a session.
- Add more chants.

The goal stays the same: a calm companion that helps you slow down in a stressful world.

---

## Built with

Lens Studio, TypeScript, Spectacles Interaction Kit, Spectacles UI Kit, LEAF testing framework, Claude Code, ffmpeg, Python

---

## Audio credits

- Chants and background music: my own recordings ("Meditative Mind").
- Applause: Pixabay, used under the Pixabay licence.
- Click sound: generated for this project.
