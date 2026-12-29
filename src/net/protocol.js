/** What the browsers of an online room agree on. */

/** Letters and digits which can't be mistaken for each other. */
export const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 4;

/** Rooms with another version of the game can't be entered: they would drift apart. Raise it with every change to src/sim. */
export const VERSION = 1;

/** The host sends this many ticks at once, 30 times a second. */
export const TICKS_PER_MESSAGE = 2;

export const HASH_EVERY = 300;

/** Everybody says something at least this often, and is gone after this long a silence. */
export const ALIVE_MS = 2000;
export const SILENCE_MS = 10000;
