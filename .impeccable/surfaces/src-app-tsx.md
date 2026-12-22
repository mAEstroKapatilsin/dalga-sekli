---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: []
---

Scope: the whole Dalga Şekli app (all game screens). Mode: Experience. Build path: code-led (no image generation).
Audience/job: friends passing one phone at home or in a bar; one decision per screen; secrets never shown to the wrong player. Rules in docs/PLAN.md.
Memorable moment: the reveal plays like a multiball jackpot: playfield inserts light up band by band, score reels spin to the new totals.
Chosen sketch (composition the build matches): .impeccable/mocks/decision/model-pick.html. User picked this on the decision page (the earlier Deco click was a misclick to preview, since reversed).

## Direction contract

THESIS: The phone is a bar pinball table: backglass on top keeps the score, the playfield below is the dial, and the controls are flipper buttons under the thumbs. Refuses the category default of a purple-gradient party app with white rounded cards.

OWN-WORLD: Deep backglass navy (#141A4A) and violet-navy (#2B0F5C) ground, hot pink (#FF2E88) for the clue plate and the main flipper, lamp yellow (#FFD23F) for lit inserts, the needle hub and the secondary flipper, lane cyan (#1FC2FF) for playfield lanes, chrome (#CFD6E6) rails framing every panel, cream reel windows (#F4F1E6) with navy digits. Every panel is framed by a chrome rail; nothing sits on bare ground. Bungee Inline for backglass titles, Bungee for the clue plate and reel digits, Figtree for body text, all self-hosted.

STORY: Players know whose turn it is, what to do, and who gets the phone next, without asking.

FIRST VIEWPORT: Guess screen as in the sketch: backglass panel at the top (title plus a score reel per team or player), a hot-pink clue plate across the width, an arched playfield dial filling the middle with the poles lit at its base, two big round flipper buttons at thumb height (secondary left, primary LOCK right).

FORM: pick card, my top-ranked grounded candidate (pinball backglass); seed:0dc172108acf108f.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Signature interaction: dragging the needle across the playfield lights the insert lamps it passes, with detent haptic ticks; the LOCK flipper has a physical press (it sinks, then snaps).
Motion grammar: quick, mechanical, lamp-driven: inserts chase, reels roll digit by digit, flippers snap. One orchestrated reveal moment per round; respects reduced motion (instant swaps).
Hand-offs: each "Pass to NAME" screen is the backglass "PLAYER UP" attract screen with the name in lights; tap to start.
