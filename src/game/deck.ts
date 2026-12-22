import type { Card, DeckState } from './types';

/** One mulberry32 step. Returns a float in [0, 1) and the next RNG state. Pure. */
export function nextRandom(state: number): [number, number] {
  const next = (state + 0x6d2b79f5) >>> 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [value, next];
}

/** Whole number in [min, max] inclusive. */
export function randomInt(state: number, min: number, max: number): [number, number] {
  const [r, next] = nextRandom(state);
  return [min + Math.floor(r * (max - min + 1)), next];
}

/** Impure helper for the UI: a fresh 32-bit seed for START_GAME. */
export function newSeed(): number {
  return Math.floor(Math.random() * 4294967296) >>> 0;
}

/** Fisher–Yates shuffle with the seedable RNG. Returns a new array. */
export function shuffle<T>(items: readonly T[], rng: number): [T[], number] {
  const arr = items.slice();
  let s = rng;
  for (let i = arr.length - 1; i > 0; i--) {
    const [j, next] = randomInt(s, 0, i);
    s = next;
    const tmp = arr[i] as T;
    arr[i] = arr[j] as T;
    arr[j] = tmp;
  }
  return [arr, s];
}

export function createDeck(cards: readonly Card[], rng: number): [DeckState, number] {
  const [pile, next] = shuffle(
    cards.map((c) => c.id),
    rng,
  );
  return [{ pile, shuffles: 1 }, next];
}

export interface DrawResult {
  options: [Card, Card];
  deck: DeckState;
  rng: number;
}

/**
 * Draw two distinct cards. Cards never repeat until the pile runs out; then the full deck is
 * reshuffled (excluding any card already drawn in this same draw) and drawing continues.
 * Ids in the pile that are no longer in `cards` (e.g. after a deck update) are skipped.
 */
export function draw2(deck: DeckState, cards: readonly Card[], rng: number): DrawResult {
  if (cards.length < 2) throw new Error('Deck needs at least 2 cards');
  const byId = new Map(cards.map((c) => [c.id, c]));
  let pile = deck.pile.filter((id) => byId.has(id));
  let shuffles = deck.shuffles;
  let s = rng;
  const drawn: Card[] = [];
  while (drawn.length < 2) {
    if (pile.length === 0) {
      const exclude = new Set(drawn.map((c) => c.id));
      const [fresh, next] = shuffle(
        cards.map((c) => c.id).filter((id) => !exclude.has(id)),
        s,
      );
      s = next;
      pile = fresh;
      shuffles += 1;
    }
    const id = pile[0] as string;
    pile = pile.slice(1);
    drawn.push(byId.get(id) as Card);
  }
  return { options: [drawn[0] as Card, drawn[1] as Card], deck: { pile, shuffles }, rng: s };
}
