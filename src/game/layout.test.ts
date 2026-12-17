import { describe, expect, it } from 'vitest';
import { createDeck } from './deck';
import { buildInitialCards } from './layout';
import { cardMap, isPlayable } from './rules';

describe('牌阵布局与叠压关系', () => {
  const cards = buildInitialCards(createDeck());
  const byId = cardMap(cards);

  it('中心 30 张，外围 24 张', () => {
    expect(cards).toHaveLength(54);
    expect(cards.filter((card) => card.zone === 'center')).toHaveLength(30);
    expect(cards.filter((card) => card.zone === 'outer')).toHaveLength(24);
  });

  it('开局恰好 9 张正面朝上，且这 9 张均可操作', () => {
    const faceUp = cards.filter((card) => card.faceUp);
    expect(faceUp).toHaveLength(9);
    expect(faceUp.every((card) => isPlayable(card, byId))).toBe(true);
  });

  it('中心顶牌直接压住第三层 4 张牌', () => {
    const top = cards.find((card) => card.zone === 'center' && card.layer === 3);
    expect(top).toBeTruthy();
    expect(top?.covers).toHaveLength(4);
    const covered = top?.covers.map((id) => byId.get(id)) ?? [];
    expect(covered.every((card) => card?.zone === 'center' && card.layer === 2)).toBe(true);
  });

  it('中心每一张上层牌都直接压住下一层 4 张牌', () => {
    const upper = cards.filter((card) => card.zone === 'center' && card.layer > 0);
    expect(upper).toHaveLength(14);
    for (const card of upper) {
      expect(card.covers).toHaveLength(4);
      for (const id of card.covers) {
        const lower = byId.get(id);
        expect(lower?.zone).toBe('center');
        expect(lower?.layer).toBe(card.layer - 1);
      }
    }
  });

  it('blockedBy 与 covers 互为反向关系', () => {
    for (const card of cards) {
      for (const coveredId of card.covers) {
        expect(byId.get(coveredId)?.blockedBy).toContain(card.id);
      }
      for (const blockerId of card.blockedBy) {
        expect(byId.get(blockerId)?.covers).toContain(card.id);
      }
    }
  });

  it('外围牌堆是独立的三张链式叠压', () => {
    for (let outerIndex = 0; outerIndex < 8; outerIndex += 1) {
      const stack = cards.filter(
        (card) => card.zone === 'outer' && card.outerIndex === outerIndex,
      );
      expect(stack).toHaveLength(3);
      const bottom = stack.find((card) => card.stackIndex === 0);
      const middle = stack.find((card) => card.stackIndex === 1);
      const top = stack.find((card) => card.stackIndex === 2);
      expect(bottom?.blockedBy).toEqual([middle?.id]);
      expect(middle?.blockedBy).toEqual([top?.id]);
      expect(bottom?.covers).toEqual([]);
      expect(middle?.covers).toEqual([bottom?.id]);
      expect(top?.covers).toEqual([middle?.id]);
    }
  });

  it('外围牌堆与中心叠阵不互相压牌', () => {
    const outer = cards.filter((card) => card.zone === 'outer');
    const centerIds = new Set(
      cards.filter((card) => card.zone === 'center').map((card) => card.id),
    );
    for (const card of outer) {
      expect(card.covers.some((id) => centerIds.has(id))).toBe(false);
      expect(card.blockedBy.some((id) => centerIds.has(id))).toBe(false);
    }
  });
});