import { describe, expect, it } from 'vitest';
import { createDeck } from './deck';
import { buildInitialCards } from './layout';
import {
  autoFlip,
  canMatch,
  cardMap,
  evaluateStatus,
  findPlayablePair,
  getPlayableCards,
  isPlayable,
} from './rules';
import { clickCard } from './session';
import { idsForRank, sessionWithRemaining } from './test-helpers';
import type { Card } from './types';

const baseCards = buildInitialCards(createDeck());

function markRemoved(cards: Card[], ids: string[]): Card[] {
  const removed = new Set(ids);
  return cards.map((card) => (removed.has(card.id) ? { ...card, removed: true } : card));
}

describe('核心规则', () => {
  it('某张牌仍有一个压牌未移除时不会翻开', () => {
    const target = baseCards.find(
      (card) => card.zone === 'center' && card.layer === 1 && card.blockedBy.length === 4,
    );
    expect(target).toBeTruthy();
    if (!target) return;

    const threeBlockers = target.blockedBy.slice(0, 3);
    const almost = autoFlip(markRemoved(baseCards, threeBlockers));
    expect(cardMap(almost).get(target.id)?.faceUp).toBe(false);

    const allBlockers = autoFlip(markRemoved(baseCards, target.blockedBy));
    expect(cardMap(allBlockers).get(target.id)?.faceUp).toBe(true);
  });

  it('外围移走顶牌后，中间牌翻开，底牌仍不翻开', () => {
    const stack = baseCards.filter(
      (card) => card.zone === 'outer' && card.outerIndex === 0,
    );
    const top = stack.find((card) => card.stackIndex === 2);
    const middle = stack.find((card) => card.stackIndex === 1);
    const bottom = stack.find((card) => card.stackIndex === 0);
    expect(top && middle && bottom).toBeTruthy();
    if (!top || !middle || !bottom) return;

    const next = cardMap(autoFlip(markRemoved(baseCards, [top.id])));
    expect(next.get(middle.id)?.faceUp).toBe(true);
    expect(next.get(bottom.id)?.faceUp).toBe(false);
  });

  it('同点数不同花色能匹配，不同点数不能匹配', () => {
    const byId = cardMap(baseCards);
    const spadeA = byId.get('spade-A');
    const heartA = byId.get('heart-A');
    const spadeK = byId.get('spade-K');
    expect(spadeA && heartA && spadeK).toBeTruthy();
    if (!spadeA || !heartA || !spadeK) return;

    expect(canMatch(spadeA, heartA)).toBe(true);
    expect(canMatch(spadeA, spadeK)).toBe(false);
  });

  it('大小王能匹配，王和普通牌不能匹配', () => {
    const byId = cardMap(baseCards);
    const big = byId.get('joker-big');
    const small = byId.get('joker-small');
    const spadeA = byId.get('spade-A');
    expect(big && small && spadeA).toBeTruthy();
    if (!big || !small || !spadeA) return;

    expect(canMatch(big, small)).toBe(true);
    expect(canMatch(big, spadeA)).toBe(false);
    expect(canMatch(small, spadeA)).toBe(false);
  });

  it('三张同点数明牌可以任选两张消除，第三张保留', () => {
    const ids = idsForRank('7', 3);
    let session = sessionWithRemaining(ids);

    const first = clickCard(session, ids[0]).session;
    const second = clickCard(first, ids[1]).session;
    const byId = cardMap(second.cards);

    expect(byId.get(ids[0])?.removed).toBe(true);
    expect(byId.get(ids[1])?.removed).toBe(true);
    expect(byId.get(ids[2])?.removed).toBe(false);
    expect(byId.get(ids[2])?.faceUp).toBe(true);
    expect(second.removalStack).toHaveLength(1);
  });

  it('卡局判断只依据当前可操作明牌', () => {
    const ids = ['spade-7', 'heart-7'];
    const hidden = sessionWithRemaining(ids, false);
    expect(evaluateStatus(hidden.cards)).toBe('stuck');

    const visible = sessionWithRemaining(ids, true);
    expect(evaluateStatus(visible.cards)).toBe('playing');
    expect(findPlayablePair(visible.cards)).not.toBeNull();
  });

  it('全部移除后判定胜利', () => {
    const allRemoved = baseCards.map((card) => ({ ...card, removed: true, faceUp: true }));
    expect(evaluateStatus(allRemoved)).toBe('won');
  });

  it('被压住的正面牌仍不可操作', () => {
    const target = baseCards.find(
      (card) => card.zone === 'center' && card.layer === 0 && card.blockedBy.length > 0,
    );
    expect(target).toBeTruthy();
    if (!target) return;
    const withFaceUp = baseCards.map((card) =>
      card.id === target.id ? { ...card, faceUp: true } : card,
    );
    expect(isPlayable(cardMap(withFaceUp).get(target.id)!, cardMap(withFaceUp))).toBe(false);
    expect(getPlayableCards(withFaceUp).some((card) => card.id === target.id)).toBe(false);
  });
});