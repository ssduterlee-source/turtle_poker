import { describe, expect, it } from 'vitest';
import { clickCard, createSession } from './session';
import { deserializeSession, serializeSession, storageKeys } from './storage';
import { cardAtDealIndex, deckWithFaceUpPair, faceUpIds } from './test-helpers';

function playedSession() {
  const session = createSession(deckWithFaceUpPair(), 'peek');
  const centerTop = cardAtDealIndex(session, 29);
  const outerTop = cardAtDealIndex(session, 46);
  const selected = clickCard(session, centerTop.id).session;
  return clickCard(selected, outerTop.id).session;
}

describe('牌局存档', () => {
  it('序列化与反序列化保留牌局、移出顺序和计时', () => {
    const now = 1_000_000;
    const session = playedSession();
    const withTimer = { ...session, runningSince: now - 4321 };
    const serialized = serializeSession(withTimer, now);
    const restored = deserializeSession(JSON.parse(JSON.stringify(serialized)));

    expect(restored).not.toBeNull();
    if (!restored) return;
    expect(restored.mode).toBe('peek');
    expect(restored.cards.filter((card) => card.removed)).toHaveLength(2);
    expect(restored.history).toHaveLength(1);
    expect(restored.removalStack).toHaveLength(1);
    expect(restored.removalStack[0].cardIds).toEqual(session.removalStack[0].cardIds);
    expect(faceUpIds(restored)).toEqual(faceUpIds(session));
    expect(restored.elapsedMs).toBeGreaterThanOrEqual(4321);
    expect(restored.selectedId).toBeNull();
    expect(restored.runningSince).toBeNull();
  });

  it('拒绝版本错误或结构损坏的存档', () => {
    const serialized = serializeSession(playedSession(), 10);
    expect(deserializeSession({ ...serialized, version: 2 })).toBeNull();

    const brokenHistory = {
      ...serialized,
      removalStack: [],
    };
    expect(deserializeSession(brokenHistory)).toBeNull();

    const brokenDeck = {
      ...serialized,
      dealOrder: serialized.dealOrder.slice(0, 53),
    };
    expect(deserializeSession(brokenDeck)).toBeNull();

    const badIds = {
      ...serialized,
      faceUpIds: ['not-a-card'],
    };
    expect(deserializeSession(badIds)).toBeNull();
  });

  it('存档 key 带应用与仓库路径命名空间', () => {
    const keys = storageKeys('/turtle-poker/');
    expect(keys.session).toContain('wangbazhen:v1');
    expect(keys.session).toContain('/turtle-poker/');
    expect(keys.stats).toContain('/turtle-poker/');
    expect(keys.session).not.toBe(keys.stats);
  });
});