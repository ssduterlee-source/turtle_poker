import { describe, expect, it } from 'vitest';
import {
  createEmptyStats,
  normalizeStats,
  recordAbandon,
  recordGameStart,
  recordStuck,
  recordWin,
  settleSessionOutcome,
  winRate,
} from './stats';
import { sessionWithRemaining } from './test-helpers';

describe('统计与结算', () => {
  it('开局计数与胜率', () => {
    let stats = createEmptyStats();
    stats = recordGameStart(stats);
    stats = recordGameStart(stats);
    expect(stats.played).toBe(2);
    expect(winRate(stats)).toBe(0);

    stats = recordWin(stats, { mode: 'peek', timeMs: 5000, steps: 10, at: 1 });
    expect(stats.wins).toBe(1);
    expect(winRate(stats)).toBe(50);
    expect(stats.bestTimeMs).toBe(5000);
    expect(stats.bestSteps).toBe(10);
  });

  it('最佳记录只接受更好的成绩', () => {
    let stats = createEmptyStats();
    stats = recordWin(stats, { mode: 'peek', timeMs: 8000, steps: 12, at: 1 });
    stats = recordWin(stats, { mode: 'peek', timeMs: 9000, steps: 13, at: 2 });
    expect(stats.bestTimeMs).toBe(8000);
    expect(stats.bestSteps).toBe(12);
    stats = recordWin(stats, { mode: 'strict', timeMs: 6000, steps: 11, at: 3 });
    expect(stats.bestTimeMs).toBe(6000);
    expect(stats.bestSteps).toBe(11);
    expect(stats.wins).toBe(3);
  });

  it('卡局与放弃分别计数', () => {
    let stats = createEmptyStats();
    stats = recordStuck(stats, { mode: 'strict', timeMs: 1000, steps: 2, at: 1 });
    stats = recordAbandon(stats, { mode: 'peek', timeMs: 2000, steps: 3, at: 2 });
    expect(stats.stuck).toBe(1);
    expect(stats.abandoned).toBe(1);
    expect(stats.wins).toBe(0);
  });

  it('同一局胜利只记录一次', () => {
    const won = sessionWithRemaining([]);
    const first = settleSessionOutcome(won, createEmptyStats(), 10);
    expect(first.stats.wins).toBe(1);
    expect(first.session.winRecorded).toBe(true);

    const second = settleSessionOutcome(first.session, first.stats, 20);
    expect(second.stats.wins).toBe(1);
    expect(second.stats).toBe(first.stats);
  });

  it('同一局卡局只记录一次', () => {
    const stuck = sessionWithRemaining(['spade-7', 'heart-7'], false);
    const first = settleSessionOutcome(stuck, createEmptyStats(), 10);
    expect(first.stats.stuck).toBe(1);
    expect(first.session.stuckRecorded).toBe(true);
    const second = settleSessionOutcome(first.session, first.stats, 20);
    expect(second.stats.stuck).toBe(1);
  });

  it('统计存档校验会拒绝无效结构', () => {
    expect(normalizeStats(null)).toBeNull();
    expect(normalizeStats({ version: 2 })).toBeNull();
    expect(normalizeStats({ version: 1, played: -1 })).not.toBeNull();
    const normalized = normalizeStats({
      version: 1,
      played: 3,
      wins: 2,
      stuck: 0,
      abandoned: 1,
      bestTimeMs: 4000,
      bestSteps: 9,
      lastResult: { result: 'win', mode: 'peek', timeMs: 4000, steps: 9, at: 100 },
    });
    expect(normalized?.played).toBe(3);
    expect(normalized?.lastResult?.result).toBe('win');
  });
});