import { describe, expect, it } from 'vitest';
import { createDeck, shuffle } from './deck';

describe('牌组', () => {
  it('总共有 54 张牌且 ID 唯一', () => {
    const deck = createDeck();
    expect(deck).toHaveLength(54);
    expect(new Set(deck.map((card) => card.id)).size).toBe(54);
  });

  it('包含 52 张普通牌和大小王', () => {
    const deck = createDeck();
    expect(deck.filter((card) => card.joker === null)).toHaveLength(52);
    expect(deck.filter((card) => card.joker === 'big')).toHaveLength(1);
    expect(deck.filter((card) => card.joker === 'small')).toHaveLength(1);
  });

  it('洗牌不会丢牌，也不修改原数组', () => {
    const deck = createDeck();
    const snapshot = JSON.stringify(deck);
    const shuffled = shuffle(deck, () => 0.37);
    expect(shuffled).toHaveLength(54);
    expect(new Set(shuffled.map((card) => card.id)).size).toBe(54);
    expect(JSON.stringify(deck)).toBe(snapshot);
  });
});