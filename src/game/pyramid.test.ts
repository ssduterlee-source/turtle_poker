import { describe, expect, it } from 'vitest';
import {
  createPyramidGame,
  drawPyramidStock,
  isPyramidCardExposed,
  isWasteCardSelectable,
  recyclePyramidStock,
  selectPyramidCard,
} from './pyramid';

describe('七层塔', () => {
  it('uses a 52-card deck with 28 pyramid cards and 24 stock cards', () => {
    const game = createPyramidGame(() => 0.5);

    expect(game.cards).toHaveLength(52);
    expect(new Set(game.cards.map((card) => card.id)).size).toBe(52);
    expect(game.pyramid.map((row) => row.length)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(game.stock).toHaveLength(24);
  });

  it('only exposes bottom cards until both covering cards are removed', () => {
    const game = createPyramidGame(() => 0.5);
    const top = game.pyramid[0][0];
    const children = game.pyramid[1];

    expect(isPyramidCardExposed(game, game.pyramid[6][3])).toBe(true);
    expect(isPyramidCardExposed(game, top)).toBe(false);
    expect(isPyramidCardExposed({ ...game, removed: children }, top)).toBe(true);
  });

  it('removes K alone and pairs cards that total thirteen', () => {
    const game = createPyramidGame(() => 0.5);
    const bottom = game.pyramid[6];
    const king = bottom[0];
    const ace = bottom[1];
    const queen = bottom[2];
    const cards = game.cards.map((card) =>
      card.id === king
        ? { ...card, rank: 13 }
        : card.id === ace
          ? { ...card, rank: 1 }
          : card.id === queen
            ? { ...card, rank: 12 }
            : card,
    );
    const setup = { ...game, cards };

    const afterKing = selectPyramidCard(setup, king);
    expect(afterKing.removed).toContain(king);

    const selectedAce = selectPyramidCard(afterKing, ace);
    const afterPair = selectPyramidCard(selectedAce, queen);
    expect(afterPair.removed).toContain(ace);
    expect(afterPair.removed).toContain(queen);
    expect(afterPair.moves).toBe(2);
  });

  it('draws from the stock top and keeps the waste row in draw order', () => {
    const game = createPyramidGame(() => 0.5);
    const first = game.stock.at(-1)!;
    const second = game.stock.at(-2)!;
    const drawGame = {
      ...game,
      cards: game.cards.map((card) =>
        card.id === first ? { ...card, rank: 3 } : card.id === second ? { ...card, rank: 4 } : card,
      ),
    };
    const afterFirst = drawPyramidStock(drawGame);
    const afterSecond = drawPyramidStock(afterFirst);

    expect(afterFirst.waste).toEqual([first]);
    expect(afterSecond.waste).toEqual([first, second]);
    expect(isWasteCardSelectable(afterSecond, first)).toBe(true);
    expect(isWasteCardSelectable(afterSecond, second)).toBe(true);
  });

  it('allows adjacent or end-to-end waste pairs, but not middle cards or a middle King', () => {
    const game = createPyramidGame(() => 0.5);
    const [first, middleKing, innerFirst, innerLast, last] = game.cards
      .slice(0, 5)
      .map((card) => card.id);
    const cards = game.cards.map((card) =>
      card.id === first
        ? { ...card, rank: 3 }
        : card.id === middleKing
          ? { ...card, rank: 13 }
          : card.id === innerFirst
            ? { ...card, rank: 3 }
            : card.id === innerLast
              ? { ...card, rank: 10 }
              : card.id === last
            ? { ...card, rank: 10 }
            : card,
    );
    const kingRow = {
      ...game,
      cards,
      pyramid: [],
      stock: [],
      waste: [first, middleKing, last],
    };

    expect(isWasteCardSelectable(kingRow, middleKing)).toBe(false);
    expect(selectPyramidCard(kingRow, middleKing)).toBe(kingRow);

    const rowGame = { ...kingRow, waste: [first, innerFirst, innerLast, last] };
    const selectedInner = selectPyramidCard(rowGame, innerFirst);
    const tryNonAdjacent = selectPyramidCard(selectedInner, last);
    expect(tryNonAdjacent.removed).toHaveLength(0);
    expect(tryNonAdjacent.selectedId).toBe(last);

    const adjacentGame = { ...rowGame, waste: [innerFirst, innerLast] };
    const selectedAdjacent = selectPyramidCard(adjacentGame, innerFirst);
    const removedAdjacent = selectPyramidCard(selectedAdjacent, innerLast);
    expect(removedAdjacent.removed).toEqual([innerFirst, innerLast]);

    const endsGame = { ...rowGame, waste: [first, innerFirst, innerLast, last] };
    const selectedEnd = selectPyramidCard(endsGame, first);
    const removedEnds = selectPyramidCard(selectedEnd, last);
    expect(removedEnds.removed).toEqual([first, last]);
  });

  it('allows one stock recycle and restores the original draw order', () => {
    const game = createPyramidGame(() => 0.5);
    const shortStock = { ...game, stock: game.stock.slice(-2) };
    const firstDraw = drawPyramidStock(shortStock);
    const secondDraw = drawPyramidStock(firstDraw);
    const recycled = recyclePyramidStock(secondDraw);

    expect(recycled.passesRemaining).toBe(0);
    expect(recycled.waste).toEqual([]);
    expect(drawPyramidStock(recycled).waste).toEqual([secondDraw.waste[0]]);
    expect(recyclePyramidStock(recycled)).toBe(recycled);
  });

  it('wins after every card is cleared and loses when no moves or stock remain', () => {
    const game = createPyramidGame(() => 0.5);
    const lastCard = game.cards.find((card) => card.rank === 13)!.id;
    const winSetup = {
      ...game,
      pyramid: [],
      stock: [],
      waste: [lastCard],
      removed: game.cards.filter((card) => card.id !== lastCard).map((card) => card.id),
      passesRemaining: 0,
    };
    const won = selectPyramidCard(winSetup, lastCard);
    expect(won.status).toBe('won');

    const lossSetup = {
      ...game,
      cards: game.cards.map((card) => ({ ...card, rank: 1 })),
      stock: [game.stock[0]],
      waste: [],
      passesRemaining: 0,
    };
    expect(drawPyramidStock(lossSetup).status).toBe('lost');

    const emptyWasteSetup = {
      ...lossSetup,
      stock: [],
      cards: lossSetup.cards.map((card, index) =>
        index === 0 ? { ...card, rank: 13 } : card,
      ),
      pyramid: [[], [], [], [], [], [], [lossSetup.cards[0].id]],
      passesRemaining: 1,
    };
    expect(selectPyramidCard(emptyWasteSetup, lossSetup.cards[0].id).status).toBe('lost');
  });
});
