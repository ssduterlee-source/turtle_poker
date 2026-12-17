import type { CardIdentity, Rank, Suit } from './types';

const SUITS: Suit[] = ['spade', 'heart', 'club', 'diamond'];

const RANKS: Rank[] = [
  'A',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  'J',
  'Q',
  'K',
];

export function createDeck(): CardIdentity[] {
  const deck: CardIdentity[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({
        id: `${suit}-${rank}`,
        rank,
        suit,
        joker: null,
      });
    }
  }
  deck.push({ id: 'joker-big', rank: 'BIG', suit: 'joker', joker: 'big' });
  deck.push({ id: 'joker-small', rank: 'SMALL', suit: 'joker', joker: 'small' });
  return deck;
}

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}