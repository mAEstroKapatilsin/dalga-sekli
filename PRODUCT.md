# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Delegated: React 18 + TypeScript (strict) + Vite + vite-plugin-pwa, plain CSS with custom-property tokens, no UI library, no backend. Chosen for a fully offline installable PWA with one pure reducer for game rules. Hosting is undecided; build must be static and work under a sub-path.

## Users

A group of friends playing together in person, sharing one phone (pass & play). Players have a mix of native languages and read the English UI and cards as a shared second language. At any moment one person holds the phone: the clue-giver privately peeking at a secret, a guesser setting their own dial, or the group gathered around one screen for the reveal.

## Product Purpose

Dalga Şekli is a party guessing game. Each round a spectrum card (two opposite poles) is drawn, a hidden target sits somewhere on a dial between them, the clue-giver says a clue out loud, and the others try to put the needle on the target. Success means a whole game runs on one phone with no rule lookups, no dead ends, and no secret ever shown to the wrong player.

## Positioning

An original game in the spectrum-guessing party genre with two modes: Team Battle (standard team rules with left/right counter-call and catch-up) and Free-for-all (secret individual guesses passed around one phone, clue-giver scores the guessers' average). All cards, art, and identity are original; it is not a copy of any existing game.

## Operating Context

- Played at home on a couch and in bars, cafés, and outdoors: noisy, dim light or bright sun, drinks on the table, phone passed hand to hand.
- Portrait phone, mostly one-handed; several people often look at the same screen during the reveal.
- Must work fully offline after first load; closing the app mid-game resumes it.
- Private steps (target peek, FFA guesses) alternate with public steps (clue, team discussion, reveal), separated by explicit "Pass to NAME" hand-off screens.

## Capabilities and Constraints

- Modes: Team Battle (2 teams, ≥2 players each, first to 10 by default) and Free-for-all (3–12 players, first to 15 by default). Full rules in `docs/PLAN.md`.
- Dial 0–100; zones score 4/3/2 within 2.5/7.5/12.5 of the target.
- Built-in original deck of ≥160 English spectrum pairs; no custom cards in v1.
- English UI only in v1.
- Settings: haptics, sound, reduced motion.
- Undecided: hosting target.

## Brand Commitments

- Name: **Dalga Şekli** ("waveform"), user-chosen.
- Visual direction requested by the user: bold retro-arcade, a dial that feels physical.

## Evidence on Hand

None. No testimonials, users, or metrics exist; do not invent any.

## Product Principles

1. The secret is sacred: whatever is private is never on screen for the wrong person, including after resuming.
2. Readable across the table: the main information reads at arm's length, in dim bars and bright sun.
3. One thumb, one decision per screen: each step asks for exactly one action.
4. Party pace: no rule lookups mid-game; the app tells the group what happens next.
5. Plain English: card and UI wording that a non-native speaker gets instantly.

## Accessibility & Inclusion

- Mixed-language group: plain, everyday English; avoid idioms and slang in cards and UI.
- High contrast and large tap targets for dim and bright conditions; respect `prefers-reduced-motion`.
