import { describe, expect, it } from 'vitest';
import { createDeck, draw2, nextRandom, randomInt, shuffle } from './deck';
import type { Card } from './types';

const cards: Card[] = Array.from({ length: 9 }, (_, i) => ({ id: `c${i}`, left: `L${i}`, right: `R${i}` }));

describe('seedable RNG', () => {
  it('is deterministic for a seed', () => {
    expect(nextRandom(123)).toEqual(nextRandom(123));
    expect(shuffle([1, 2, 3, 4, 5, 6], 99)).toEqual(shuffle([1, 2, 3, 4, 5, 6], 99));
  });
  it('produces values in [0,1)', () => {
    let s = 1;
    for (let i = 0; i < 1000; i++) {
      const [v, n] = nextRandom(s);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
      s = n;
    }
  });
  it('randomInt stays in range and covers both ends', () => {
    let s = 5;
    const seen = new Set<number>();
    for (let i = 0; i < 5000; i++) {
      const [v, n] = randomInt(s, 6, 94);
      expect(Number.isInteger(v)).toBe(true);
      expect(v).toBeGreaterThanOrEqual(6);
      expect(v).toBeLessThanOrEqual(94);
      seen.add(v);
      s = n;
    }
    expect(seen.has(6)).toBe(true);
    expect(seen.has(94)).toBe(true);
  });
  it('shuffle is a permutation and does not mutate input', () => {
    const input = [1, 2, 3, 4, 5, 6, 7];
    const [out] = shuffle(input, 3);
    expect(input).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect([...out].sort()).toEqual(input);
  });
});

describe('draw2', () => {
  it('never repeats a card until the deck runs out', () => {
    let [deck, rng] = createDeck(cards, 1);
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      const r = draw2(deck, cards, rng);
      deck = r.deck;
      rng = r.rng;
      seen.push(...r.options.map((c) => c.id));
    }
    expect(seen).toHaveLength(8);
    expect(new Set(seen).size).toBe(8);
    expect(deck.pile).toHaveLength(1);
  });

  it('reshuffles when exhausted and the two options are always distinct', () => {
    let [deck, rng] = createDeck(cards, 2);
    for (let i = 0; i < 50; i++) {
      const r = draw2(deck, cards, rng);
      expect(r.options[0].id).not.toBe(r.options[1].id);
      deck = r.deck;
      rng = r.rng;
    }
    expect(deck.shuffles).toBeGreaterThan(1);
  });

  it('after a reshuffle, a full cycle again has no repeats', () => {
    const even = cards.slice(0, 8);
    let [deck, rng] = createDeck(even, 3);
    for (let i = 0; i < 4; i++) {
      const r = draw2(deck, even, rng);
      deck = r.deck;
      rng = r.rng;
    }
    expect(deck.pile).toHaveLength(0);
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      const r = draw2(deck, even, rng);
      deck = r.deck;
      rng = r.rng;
      seen.push(...r.options.map((c) => c.id));
    }
    expect(new Set(seen).size).toBe(8);
    expect(deck.shuffles).toBe(2);
  });

  it('skips ids no longer in the card list', () => {
    const deck = { pile: ['gone', 'c0', 'c1'], shuffles: 1 };
    const r = draw2(deck, cards, 1);
    expect(r.options.map((c) => c.id)).toEqual(['c0', 'c1']);
  });

  it('is pure (does not mutate the deck)', () => {
    const [deck, rng] = createDeck(cards, 4);
    const copy = JSON.parse(JSON.stringify(deck));
    draw2(deck, cards, rng);
    expect(deck).toEqual(copy);
  });
});
