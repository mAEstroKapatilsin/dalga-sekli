---
name: Dalga Şekli
description: A pass-and-play party guessing game played on a bar pinball table.
colors:
  backglass-navy: "#141a4a"
  violet-navy: "#2b0f5c"
  ground-glow: "#25106b"
  playfield-blue: "#0e3a7a"
  playfield-edge: "#091640"
  well: "#0a0f33"
  ink: "#0a0b1e"
  hot-pink: "#ff2e88"
  hot-pink-deep: "#b0105a"
  hot-pink-skirt: "#6e0838"
  hot-pink-hi: "#ff7ab5"
  plate-pink: "#dc1570"
  lamp-yellow: "#ffd23f"
  lamp-yellow-deep: "#c99a00"
  lamp-yellow-skirt: "#7a5c00"
  lamp-yellow-hi: "#fff19a"
  lane-cyan: "#1fc2ff"
  lane-cyan-deep: "#0a6fa3"
  chrome: "#cfd6e6"
  chrome-dim: "#8d97b3"
  chrome-dark: "#5a6383"
  reel-cream: "#f4f1e6"
  text-soft: "#c4c9e4"
  danger: "#ff6b6b"
typography:
  display:
    fontFamily: "Bungee Inline, Bungee, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 400
    lineHeight: 1.1
  headline:
    fontFamily: "Bungee, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 400
    lineHeight: 1.1
  title:
    fontFamily: "Bungee, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.1
  body:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 500
    lineHeight: 1.45
  body-strong:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 800
    lineHeight: 1.25
  label:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 900
    letterSpacing: "0.04em"
rounded:
  reel: "4px"
  field: "10px"
  plate: "12px"
  panel: "14px"
  card: "20px"
  marquee: "26px"
  pill: "999px"
spacing:
  gap: "14px"
  gutter: "16px"
  tap: "48px"
  table-max: "430px"
components:
  backglass:
    backgroundColor: "{colors.violet-navy}"
    textColor: "{colors.lamp-yellow}"
    typography: "{typography.display}"
    rounded: "{rounded.panel}"
    padding: "14px 14px 16px"
  reel-window:
    backgroundColor: "{colors.reel-cream}"
    textColor: "{colors.ink}"
    rounded: "{rounded.reel}"
    width: "28px"
    height: "36px"
  plate:
    backgroundColor: "{colors.plate-pink}"
    textColor: "#ffffff"
    typography: "{typography.headline}"
    rounded: "{rounded.plate}"
    padding: "10px 14px 11px"
  plate-lane:
    backgroundColor: "{colors.lane-cyan}"
    textColor: "{colors.ink}"
    rounded: "{rounded.plate}"
  flipper-hot:
    backgroundColor: "{colors.hot-pink}"
    textColor: "#ffffff"
    rounded: "{rounded.pill}"
    height: "106px"
  flipper-lit:
    backgroundColor: "{colors.lamp-yellow}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "106px"
  flipper-wide:
    backgroundColor: "{colors.hot-pink}"
    textColor: "#ffffff"
    rounded: "{rounded.pill}"
    height: "88px"
  rail-button:
    backgroundColor: "#33137a"
    textColor: "{colors.reel-cream}"
    rounded: "{rounded.plate}"
    padding: "8px 16px"
    height: "56px"
  rail-button-lit:
    backgroundColor: "#33137a"
    textColor: "{colors.lamp-yellow}"
    rounded: "{rounded.plate}"
  rail-button-danger:
    backgroundColor: "#4a1238"
    textColor: "#ffb0b0"
    rounded: "{rounded.plate}"
  panel:
    backgroundColor: "{colors.violet-navy}"
    textColor: "{colors.reel-cream}"
    rounded: "{rounded.panel}"
    padding: "16px"
  marquee:
    backgroundColor: "#3d1789"
    textColor: "{colors.lamp-yellow}"
    rounded: "{rounded.marquee}"
    padding: "38px 30px"
  field-input:
    backgroundColor: "{colors.well}"
    textColor: "{colors.reel-cream}"
    rounded: "{rounded.field}"
    padding: "0 14px"
    height: "52px"
  segment:
    backgroundColor: "{colors.well}"
    textColor: "{colors.chrome}"
    rounded: "{rounded.plate}"
    height: "64px"
  segment-on:
    backgroundColor: "{colors.lamp-yellow}"
    textColor: "{colors.ink}"
  toggle-track:
    backgroundColor: "{colors.well}"
    rounded: "{rounded.pill}"
    width: "62px"
    height: "36px"
  icon-button:
    textColor: "{colors.chrome}"
    rounded: "{rounded.pill}"
    width: "48px"
    height: "48px"
---

# Design System: Dalga Şekli

## Overview

**Creative North Star: "The Bar Pinball Table"**

The phone is a pinball cabinet seen from the player's spot. A backglass at the top keeps the score on cream mechanical reels. Under it the playfield, an arched dial under a chrome rail, is the instrument the game is played on. Flipper buttons sit at thumb height. Every screen is the same cabinet with different lamps lit, so a group passing one phone around a dim bar always knows where to look: title and score up top, one instruction on a plate, one big physical button at the bottom.

Density is low and the type is large. One phone-width column (max 430px) holds one decision per screen. Color comes from lamps on a dark navy ground. Hot pink means the main action. Lamp yellow means lit, selected, or scoring. Lane cyan means the playfield and the left pole. Chrome rails mark the edges of things. Depth comes from the hardware: inset chrome rails, a sunken playfield, and buttons that sit on a solid skirt and drop into it when pressed.

Motion is quick, mechanical and driven by lamps. Inserts chase, reels roll one digit at a time, flippers snap. Each round gets one orchestrated reveal. Reduced motion turns every animation into an instant swap.

**Key Characteristics:**
- One dark navy ground. Every panel sits inside a chrome rail.
- Three lamp colors, each with one job: pink is the action, yellow is lit or scoring, cyan is the lane.
- Bungee caps for everything engraved or lit. Figtree for everything you read.
- Physical buttons with a skirt underneath. They sink on press and snap back.
- One phone-width column. On desktop it becomes a railed cabinet on a dotted backdrop.

## Colors

Dark backglass navy lit by three saturated lamp colors, framed in cool chrome, with cream used only for reel windows and body text.

### Primary
- **Hot Pink** (hot-pink): the main flipper cap, the selection color, the input caret, the bullseye band (4 points) and the "pick" chip on cards. The cap is built as a radial ramp from hot-pink-hi through hot-pink to hot-pink-deep, and it sits on a hot-pink-deep to hot-pink-skirt base.
- **Plate Pink** (plate-pink, gradient to #cc0f65): the clue plate only. It is deeper than Hot Pink so the white Bungee text on it stays legible.

### Secondary
- **Lamp Yellow** (lamp-yellow): lit inserts, the needle hub cap, the secondary flipper (Nudge rocker), backglass titles, marquee names, points, panel titles, selected segments, the toggle lamp and the focus ring. When something is yellow, it is lit. Its hi, deep and skirt steps build the lit flipper the same way the pink steps build the hot one.

### Tertiary
- **Lane Cyan** (lane-cyan): playfield lane strokes (22% opacity at rest, 70% for the guide), the 2-point band, the left card pole, the lane plate variant and the Resume button. Lane-cyan-deep is the Resume button's skirt.

### Neutral
- **Backglass Navy** (backglass-navy): the page ground and the theme color. **Violet Navy** (violet-navy) runs as a vertical gradient into Backglass Navy on the backglass and on panels. **Ground Glow** (ground-glow) is the radial bloom at the top of the ground.
- **Playfield Blue / Playfield Edge**: a radial gradient centred low in the dial arch and on pick cards.
- **Well** (well): the recessed fill under inputs, segments and toggle tracks.
- **Ink** (ink): digits and text on lit surfaces (reels, yellow, cyan), and the outer bezel of the desktop cabinet.
- **Chrome / Chrome Dim / Chrome Dark**: rails (Chrome), quiet ranks and scrollbar hover (Dim), and inactive strokes, icon-button rings and unlit lamps (Dark).
- **Reel Cream** (reel-cream): reel windows and primary body text on navy. **Text Soft** (text-soft): secondary copy and hints.
- **Danger** (danger): the destructive rail stroke and error frames.
- **Seat palette** (seats only): twelve player colors (cyan, yellow, pink #ff7ab5, lime #8cf06a, orange #ff9a52, lilac #c3a6ff, cream, aqua #3df2d0, coral, sky #8fbcff, brass #e8c36a, rose #ffb3de). Each one always comes with a shape and a letter label, and the second lap of seats uses hollow badges.

### Named Rules
**The Lamp Has A Job Rule.** Pink is the one action. Yellow is lit, selected or scoring. Cyan is the lane. Never use a lamp color as decoration.
**The Lit Means Ink Rule.** Text on yellow, cyan or cream is Ink (#0a0b1e). Text on pink is white. Text on navy is Reel Cream.

## Typography

**Display Font:** Bungee Inline (falls back to Bungee)
**Plate Font:** Bungee
**Body Font:** Figtree (500, 700, 800, 900)

All three are self-hosted through @fontsource and loaded in `main.tsx`.

**Character:** Bungee reads like engraved and backlit cabinet lettering. Figtree is a plain, sturdy sans that a mixed-language group reads at arm's length.

### Hierarchy
- **Display** (Bungee Inline 400, 30px, 1.1; 23px compact, 34px on hand-off; marquee names scale 26–56px with name length): backglass titles and the marquee name. Always Lamp Yellow with a yellow text glow.
- **Headline** (Bungee 400, 20–24px, 1.1): the plate title, flipper labels (22px, 18px on wide or pass flippers), card poles (21px), points (20–24px) and reel digits (25px).
- **Title** (Bungee 400, 16–20px): panel titles, How-to section heads and dial poles (17px).
- **Body** (Figtree 500, 17px, 1.45; prose limited to 65ch): running text. Strong text is weight 800 in Lamp-yellow-hi.
- **Body strong** (Figtree 800, 17–20px): player names, toggle labels, rail button labels and the hand-off line.
- **Secondary** (Figtree 600–700, 14–15px, Text Soft): hints, notes and the "why" lines on results.
- **Label** (Figtree 900, 13px, 0.04em, uppercase): reel name plates only.

### Named Rules
**The Bungee Is Caps Rule.** Bungee only draws capitals. Display strings go through uppercase mapping with a Turkish dotted İ (the app name renders as DALGA ŞEKLİ). Never set Bungee on running sentences.
**The Tabular Table Rule.** The table column sets `tabular-nums`, so scores and counts never shift sideways.

## Layout

The layout is a single column: `width: 100%`, max 430px (table-max), 16px gutters (respecting safe areas), and a 14px vertical gap between stacked components. Every screen stacks in the same order: backglass, plate or panel, then playfield or content, then the flipper row pushed to the bottom (`margin-top: auto`). On long screens the flipper row is sticky and fades the ground in behind it.

The playfield sizes itself to fit the viewport: its width is `min(100%, (100dvh − 390px) × 1.125)` at an aspect ratio of 360/320, with a 260px minimum. Screen variants (home, FFA reveal) only change the subtracted height.

Flipper rows use two equal columns 14px apart, or one column for single actions. Touch targets are at least 48px; list rows are 56px, toggles 68px, and flippers 88–112px.

From 600px up, the column becomes a cabinet: 30px corners, a 6px chrome ring plus a 9px ink bezel, a deep drop shadow, and a 28px dot grid on the backdrop behind it.

## Elevation & Depth

Depth here is hardware, not floating cards. Panels are framed with inset double rails: chrome on the outside edge, then a dark seam inside it. Each panel also casts a soft drop shadow offset downward. Glows come from lamps: yellow text glow on titles, a colored bloom under plates, and drop-shadow filters on lit inserts and bulbs.

### Shadow Vocabulary
- **Rail** (`inset 0 0 0 4px chrome, inset 0 0 0 6px rgba(10,11,30,.55)`): backglass, panels, marquee, pick cards.
- **Rail thin** (`inset 0 0 0 3px chrome, inset 0 0 0 5px rgba(10,11,30,.5)`): plates, rail buttons, mode notes.
- **Drop** (`0 8px 18px rgba(3,4,20,.45)`) and **Drop sm** (`0 4px 10px rgba(3,4,20,.4)`): soft cast shadows under railed surfaces.
- **Skirt**: a solid gradient base (`::before`, offset 9px for flippers and 7px for Resume) under a pill cap, with `0 12px 20px rgba(3,4,20,.45)`. This is the physical body of the button, and pressing moves the cap down onto it.
- **Lamp glow**: text-shadow `0 2px 14px rgba(255,210,63,.5)` on yellow titles; `drop-shadow(0 1px 5px rgba(255,210,63,.95))` on hot inserts.

### Named Rules
**The Every Panel Has A Rail Rule.** Every panel, plate, card and the playfield gets a chrome rail. The only things without one are the flippers, which sit on their skirts.
**The Press Is Travel Rule.** Pressed buttons move down (flipper cap 7px, Resume 5px, rail button 2px, icon button 1px). They do not change color or show a ripple.

## Shapes

Corners are rounded throughout and grow with the size of the object: 4px on reel windows, 10px on inputs, 12px on plates, rail buttons and segments, 14px on panels and the backglass, 18px on Resume, 20px on pick cards, 26px on the marquee, 30px on the desktop cabinet. Flippers, toggles, icon buttons and chips are full pills or circles. The playfield is the signature shape: a semicircular arch over a squared base (`50% 50% 22px 22px / 56.25% 56.25% 22px 22px`). The peek cover repeats that arch as two diagonally striped doors (violet stripes, 135°, 14px).

## Components

### Backglass and reels
A cabinet header that sits at the top of every screen. A violet-navy to navy gradient with a rail and a drop shadow. A three-column grid (48px back, title, 48px menu) holds a centred yellow Bungee Inline title. Under it the reel bank: one entry per team or player, with an uppercase name plate in the entry's accent color (a 3px underline marks the active turn) and two cream windows with an inner shadow and a chrome-dark ring. The digits sit on a 0–9 strip that rolls with `transform 720ms snap`, the higher digit lagging 140ms. The compact variant shrinks the title to 23px and the windows to 24×31px.

### Plate
A full-width instruction slab under the backglass: a Bungee title plus a Figtree 700 subline, centred. The default is the deep pink gradient with a thin rail and a pink bloom. The lane variant is cyan with ink text, used when the call is about direction (counter-call).

### Flippers
Big pill buttons, 106px tall, in two tones. Hot is the main action (LOCK, confirm, "I'm NAME"). Lit is secondary (Nudge, alternate choices). The cap is a radial gradient lit from the upper left, with a top highlight and an inner bottom shade, sitting on a 9px skirt. On press the cap drops 7px in 40ms, then springs back over 180ms on the snap curve. Each tap fires a haptic thunk. Variants: wide (88px, single action), icon-end, pass (18px label, no wrap), and the **Nudge rocker**, a lit flipper split into two ≥48px halves (← →) that share one press. Disabled caps go to a flat violet (#4a3a8a) with a chrome-dark ring and no glow.

### Rail buttons
Full-width menu and secondary actions: at least 56px tall, a violet gradient (#33137a to #1d1560), a thin rail, Figtree 800 at 17px, and a yellow leading SVG icon. Hover lightens the gradient; press moves it 2px. Tones: plain (cream text), lit (yellow text), danger (#ffb0b0 text, a danger-red rail and a plum gradient).

### Panel (table panel)
The content container: 14px radius, 16px padding, a translucent violet-to-navy gradient with a rail and a soft drop. The panel title is Bungee 16px in the accent color (yellow by default). Rows inside are divided by 1px chrome lines at 16% opacity.

### Playfield (dial)
The arched instrument. A radial blue field with lane arcs in cyan and a ring of insert triangles. Unlit inserts are #4b3c12, the passed range is #9a7a18, and the insert under the needle is full yellow with a glow. The needle is white with a soft shadow on a chrome hub with a yellow cap, and the two poles are yellow Bungee in the lower corners. Dragging the needle lights inserts as it passes them, with a 6ms haptic tick at each detent. The focus ring goes around the whole arch. **Attract mode** chases the inserts in 1.6s steps, staggered 70ms per insert. The **peek cover** is two striped doors with a dark label pill ("tap to peek"); on hover the label ring turns yellow.

### Marquee (hand-off)
Each "Pass to NAME" screen is a backglass "PLAYER UP" / "TEAM UP" attract screen. The name is in Bungee Inline lights, auto-sized to fit, inside a 26px railed frame with a ring of bulbs. Dim bulbs (#6b5418) sit every 20px, and lit yellow bulbs every 40px step around the frame every 760ms. Below it, a panel tells the next player what to do, and a wide hot flipper ("I'm NAME", "Start guessing") hands over the phone.

### Reveal sequence
The one orchestrated moment per round. The cover doors slide apart (560ms), then the scoring bands light outward: 2-point cyan at 450ms, 3-point yellow, then 4-point pink by 1250ms. Each band flashes in at `brightness 2.2 → 1` over 520ms. At 1800ms the reels roll from the old totals to the new ones, a chime and haptic pattern play, and the results panel rises 8px over 380ms. In FFA, player needles fade in staggered by 110ms, and results show as two-column chips with seat badges. With reduced motion the reveal jumps straight to the final state.

### Inputs and choices
- **Field input:** 52px tall, Well fill, a 2px chrome-dark inset ring, Figtree 700 at 18px. Focus switches to a 3px yellow inset ring. The team-name field uses Bungee in the team accent. The add button is a solid yellow 52px block with ink text.
- **Segments** (target score, etc.): Well tiles at least 64px tall with a Bungee number and a unit word. Selected tiles turn solid yellow with a chrome ring and ink text.
- **Toggle:** a 62×36 Well track with a 26px chrome-dark lamp. When on, the track tints yellow at 20% with a yellow ring, and the lamp moves 26px, turns yellow and glows.
- **Icon button:** a 48px circle with an 8% chrome fill, a chrome-dark ring and a chrome glyph (inline SVG). Inside player rows it is ringless.

### Pick card
Each card choice is a railed playfield-blue tile (20px radius) with a small arc glyph, the two poles in Bungee (cyan left, yellow right), and a pink pill CTA. Hover swaps the chrome rail for a yellow one; press scales it to 0.98.

## Do's and Don'ts

### Do:
- **Do** put every panel inside a chrome rail (`--rail` or `--rail-thin`) on the navy ground.
- **Do** keep one hot-pink flipper per screen as the action, at thumb height in the bottom flipper row.
- **Do** use Lamp Yellow for whatever is lit, selected or scoring, and set Ink text on it.
- **Do** make presses physical: the cap travels down in 40ms and snaps back on `cubic-bezier(0.22, 1, 0.36, 1)`.
- **Do** run hand-offs as a backglass attract screen with the name in marquee lights.
- **Do** honor reduced motion (system setting or the in-app toggle) with instant swaps.
- **Do** pair every seat color with its shape and letter label.

### Don't:
- **Don't** put a panel straight on bare ground without a rail. Flippers on their skirts are the only exception.
- **Don't** set white text on Hot Pink (#ff2e88) at plate size. Use Plate Pink for any pink slab that carries white text.
- **Don't** set sentences in Bungee, or Bungee in lowercase.
- **Don't** use the purple-gradient party-app look with white rounded cards. This world has no white surfaces.
- **Don't** use color alone to tell players or teams apart.
