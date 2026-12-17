import { describe, expect, it } from 'vitest';
import { createDeck } from './deck';
import { buildInitialCards } from './layout';
import { getPeekCandidates, getPeekInfo } from './peek';
import { autoFlip } from './rules';
import { idsForRank, sessionWithRemaining } from './test-helpers';
import type { Card } from './types';

const baseCards = buildInitialCards(createDeck());

function markRemoved(cards: Card[], ids: string[]): Card[] {
  const removed = new Set(ids);
  return cards.map((card) => (removed.has(card.id) ? { ...card, removed: true } : card));
}

describe('窥牌信息', () => {
  it('中心顶牌只能窥看直接压着的第三层 4 张牌', () => {
    const top = baseCards.find((card) => card.zone === 'center' && card.layer === 3);
    expect(top).toBeTruthy();
    if (!top) return;

    const info = getPeekInfo(baseCards, top.id);
    expect(info?.revealed).toHaveLength(4);
    expect(
      info?.revealed.every(
        (item) => item.card.zone === 'center' && item.card.layer === 2,
      ),
    ).toBe(true);
    expect(
      info?.revealed.every(
        (item) => item.card.zone === 'center' && item.card.layer === 1,
      ),
    ).toBe(false);
  });

  it('外围顶牌只能窥看它直接压着的中间牌，不能看到底牌', () => {
    const top = baseCards.find(
      (card) => card.zone === 'outer' && card.outerIndex === 0 && card.stackIndex === 2,
    );
    expect(top).toBeTruthy();
    if (!top) return;

    const info = getPeekInfo(baseCards, top.id);
    expect(info?.revealed).toHaveLength(1);
    expect(info?.revealed[0]?.card.stackIndex).toBe(1);
    expect(info?.revealed[0]?.card.stackIndex).not.toBe(0);
  });

  it('窥看不改变任何牌的 faceUp 和 removed 状态', () => {
    const top = baseCards.find((card) => card.zone === 'center' && card.layer === 3)!;
    const before = JSON.stringify(
      baseCards.map((card) => [card.id, card.faceUp, card.removed]),
    );
    getPeekInfo(baseCards, top.id);
    getPeekCandidates(baseCards);
    const after = JSON.stringify(
      baseCards.map((card) => [card.id, card.faceUp, card.removed]),
    );
    expect(after).toBe(before);
  });

  it('下层牌还有其他压牌时标注移走当前牌后仍不会解锁', () => {
    const top = baseCards.find((card) => card.zone === 'center' && card.layer === 3)!;
    const afterTopRemoved = autoFlip(markRemoved(baseCards, [top.id]));
    const layerTwo = afterTopRemoved.find(
      (card) => card.zone === 'center' && card.layer === 2 && card.row === 0 && card.col === 0,
    );
    expect(layerTwo).toBeTruthy();
    if (!layerTwo) return;

    const info = getPeekInfo(afterTopRemoved, layerTwo.id);
    expect(info?.revealed).toHaveLength(4);
    expect(info?.revealed.some((item) => item.willUnlock === false)).toBe(true);
    expect(
      info?.revealed.some(
        (item) => item.willUnlock === false && item.blockedByOthers.length > 0,
      ),
    ).toBe(true);
  });

  it('最底层牌没有可窥看的牌', () => {
    const bottom = baseCards.find(
      (card) => card.zone === 'center' && card.layer === 0,
    )!;
    const info = getPeekInfo(baseCards, bottom.id);
    expect(info?.revealed).toHaveLength(0);
  });

  it('候选牌只包含当前可操作且存在可配对明牌的牌', () => {
    const sevenIds = idsForRank('7', 3);
    const session = sessionWithRemaining([...sevenIds, 'spade-K']);
    const candidates = getPeekCandidates(session.cards);
    expect(candidates).toHaveLength(3);
    expect(candidates.map((item) => item.card.id).sort()).toEqual([...sevenIds].sort());
  });
});