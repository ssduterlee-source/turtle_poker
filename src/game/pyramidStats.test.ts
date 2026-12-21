import { describe, expect, it } from 'vitest';
import {
  createEmptyPyramidStats,
  normalizePyramidStats,
  recordPyramidResult,
  recordPyramidStart,
} from './pyramidStats';

describe('七层塔牌局记录', () => {
  it('counts rounds and updates the best winning move count', () => {
    const started = recordPyramidStart(createEmptyPyramidStats());
    const firstWin = recordPyramidResult(started, 'win', 82);
    const secondRound = recordPyramidStart(firstWin);
    const loss = recordPyramidResult(secondRound, 'loss', 0);
    const thirdRound = recordPyramidStart(loss);
    const fasterWin = recordPyramidResult(thirdRound, 'win', 71);

    expect(fasterWin).toEqual({ played: 3, wins: 2, losses: 1, bestMoves: 71 });
  });

  it('rejects invalid stored counters', () => {
    expect(normalizePyramidStats({ played: 1, wins: 2, losses: 0, bestMoves: null })).toBeNull();
    expect(normalizePyramidStats({ played: -1, wins: 0, losses: 0, bestMoves: null })).toBeNull();
  });
});
