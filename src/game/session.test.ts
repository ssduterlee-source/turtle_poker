import { describe, expect, it } from 'vitest';
import { createDeck } from './deck';
import { cardMap, evaluateStatus, isPlayable } from './rules';
import {
  clickCard,
  createSession,
  getDivinationInput,
  getRemovedCount,
  getSteps,
  replaySession,
  undoSession,
} from './session';
import {
  buildSolvableDeal,
  cardAtDealIndex,
  deckWithFaceUpPair,
  faceUpIds,
  idsForRank,
  sessionWithRemaining,
} from './test-helpers';

describe('牌局会话与移出栈', () => {
  it('消除一对后压入移出栈，并按点击顺序记录', () => {
    const session = createSession(deckWithFaceUpPair(), 'strict');
    const centerTop = cardAtDealIndex(session, 29);
    const outerTop = cardAtDealIndex(session, 46);

    const selected = clickCard(session, outerTop.id).session;
    const after = clickCard(selected, centerTop.id).session;

    expect(getRemovedCount(after)).toBe(2);
    expect(getSteps(after)).toBe(1);
    expect(after.removalStack).toHaveLength(1);
    expect(after.removalStack[0].seq).toBe(1);
    expect(after.removalStack[0].cardIds).toEqual([outerTop.id, centerTop.id]);
    expect(after.history).toHaveLength(1);
    expect(after.cards.filter((card) => card.removed)).toHaveLength(2);
    expect(
      after.cards.filter((card) => card.zone === 'center' && card.layer === 2 && card.faceUp),
    ).toHaveLength(4);
  });

  it('撤销恢复被移除的牌和自动翻开的牌', () => {
    const session = createSession(deckWithFaceUpPair(), 'peek');
    const initialFaceUp = faceUpIds(session);
    const centerTop = cardAtDealIndex(session, 29);
    const outerTop = cardAtDealIndex(session, 46);

    const selected = clickCard(session, centerTop.id).session;
    const after = clickCard(selected, outerTop.id).session;
    expect(getRemovedCount(after)).toBe(2);
    expect(faceUpIds(after).length).toBeGreaterThan(initialFaceUp.length);

    const undone = undoSession(after, Date.now());
    expect(getRemovedCount(undone)).toBe(0);
    expect(getSteps(undone)).toBe(0);
    expect(undone.removalStack).toHaveLength(0);
    expect(undone.selectedId).toBeNull();
    expect(faceUpIds(undone)).toEqual(initialFaceUp);
    expect(undone.elapsedMs).toBe(0);
    expect(undone.runningSince).toBeNull();
  });

  it('重玩本局使用相同原始牌序 | 并恢复开局状态', () => {
    const session = createSession(deckWithFaceUpPair(), 'peek');
    const centerTop = cardAtDealIndex(session, 29);
    const outerTop = cardAtDealIndex(session, 46);
    const selected = clickCard(session, centerTop.id).session;
    const after = clickCard(selected, outerTop.id).session;

    const replayed = replaySession(after, Date.now());
    expect(replayed.dealOrder.map((card) => card.id)).toEqual(
      session.dealOrder.map((card) => card.id),
    );
    expect(getRemovedCount(replayed)).toBe(0);
    expect(getSteps(replayed)).toBe(0);
    expect(replayed.removalStack).toHaveLength(0);
    expect(faceUpIds(replayed)).toEqual(faceUpIds(session));
  });

  it('连续消除的移出记录按顺序增长，尾部为最新', () => {
    const ids = idsForRank('9', 4);
    let session = sessionWithRemaining(ids);

    session = clickCard(session, ids[0]).session;
    session = clickCard(session, ids[1]).session;
    session = clickCard(session, ids[2]).session;
    session = clickCard(session, ids[3]).session;

    expect(session.removalStack.map((record) => record.seq)).toEqual([1, 2]);
    expect(session.removalStack[0].cardIds).toEqual([ids[0], ids[1]]);
    expect(session.removalStack[1].cardIds).toEqual([ids[2], ids[3]]);
    expect(getSteps(session)).toBe(2);
    expect(evaluateStatus(session.cards)).toBe('won');

    const divination = getDivinationInput(session);
    expect(divination.cards).toHaveLength(4);
    expect(divination.cards.map((card) => card.id)).toEqual(ids);
    expect(divination.won).toBe(true);
  });

  it('选中同一张牌会取消选择，点不匹配的牌会改选并提示', () => {
    const ids = ['spade-A', 'heart-A', 'spade-K'];
    const session = sessionWithRemaining(ids);

    const selected = clickCard(session, 'spade-A').session;
    expect(selected.selectedId).toBe('spade-A');

    const deselected = clickCard(selected, 'spade-A').session;
    expect(deselected.selectedId).toBeNull();

    const mismatch = clickCard(selected, 'spade-K');
    expect(mismatch.session.selectedId).toBe('spade-K');
    expect(mismatch.toast).toBeTruthy();
    expect(mismatch.removedPair).toBeUndefined();

    const afterDeselect = clickCard(mismatch.session, 'spade-K').session;
    expect(afterDeselect.selectedId).toBeNull();
  });

  it('完整通关后移出栈正好包含 54 张牌', () => {
    const { dealOrder, slotPairs } = buildSolvableDeal();
    let session = createSession(dealOrder, 'peek');

    for (const [firstIndex, secondIndex] of slotPairs) {
      const first = cardAtDealIndex(session, firstIndex);
      const second = cardAtDealIndex(session, secondIndex);
      const byId = cardMap(session.cards);
      expect(isPlayable(first, byId)).toBe(true);
      expect(isPlayable(second, byId)).toBe(true);

      session = clickCard(session, first.id).session;
      session = clickCard(session, second.id).session;
    }

    expect(evaluateStatus(session.cards)).toBe('won');
    expect(session.history).toHaveLength(27);
    expect(session.removalStack).toHaveLength(27);
    expect(getRemovedCount(session)).toBe(54);

    const divination = getDivinationInput(session);
    expect(divination.cards).toHaveLength(54);
    expect(new Set(divination.cards.map((card) => card.id)).size).toBe(54);
    expect(divination.won).toBe(true);
  });

  it('被压住的牌或背面牌不能选中', () => {
    const session = createSession(createDeck(), 'peek');
    const bottom = session.cards.find(
      (card) => card.zone === 'center' && card.layer === 0,
    )!;
    const next = clickCard(session, bottom.id).session;
    expect(next).toBe(session);
    expect(next.selectedId).toBeNull();
  });
});