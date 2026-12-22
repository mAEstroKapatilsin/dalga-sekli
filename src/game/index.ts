import { CARDS } from '../data/cards';
import { createGameReducer } from './reducer';

export * from './types';
export * from './scoring';
export { newSeed, createDeck, draw2, shuffle } from './deck';
export { createGameReducer, validateSetup, upcomingTurn, scoresById, ffaGuessOrder } from './reducer';
export * from './selectors';
export * from './persistence';

/** The app's reducer, bound to the built-in deck. Use with useReducer(gameReducer, null, () => loadGame()). */
export const gameReducer = createGameReducer(CARDS);
