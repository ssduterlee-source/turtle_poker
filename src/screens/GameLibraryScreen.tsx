interface GameLibraryScreenProps {
  hasSavedGame: boolean;
  onSelectGame: () => void;
  onSelectPyramid: () => void;
}

export function GameLibraryScreen({
  hasSavedGame,
  onSelectGame,
  onSelectPyramid,
}: GameLibraryScreenProps) {
  return (
    <main className="game-library">
      <div className="game-library__glow" aria-hidden="true" />
      <div className="game-library__content">
        <header className="game-library__header">
          <p className="game-library__eyebrow">YOUR GAME COLLECTION</p>
          <h1>游戏大厅</h1>
          <p>选一款游戏，开始今天的轻松时光。</p>
        </header>

        <section className="game-library__grid" aria-label="游戏列表">
          <button
            type="button"
            className="game-tile game-tile--available"
            onClick={onSelectGame}
          >
            <span className="game-tile__art" aria-hidden="true">
              <span className="game-tile__card game-tile__card--back" />
              <span className="game-tile__card game-tile__card--front">
                <b>A</b>
                <i>♥</i>
              </span>
              <span className="game-tile__spark">✦</span>
            </span>
            <span className="game-tile__details">
              <span className="game-tile__category">纸牌 · 叠阵 · 消除</span>
              <span className="game-tile__title">王八阵</span>
              <span className="game-tile__description">
                观察牌阵，寻找对子，逐步清空整副牌。
              </span>
              <span className="game-tile__action">
                {hasSavedGame ? '进入游戏 · 有一局待继续' : '进入游戏'}
                <span aria-hidden="true">→</span>
              </span>
            </span>
          </button>

          <button
            type="button"
            className="game-tile game-tile--available"
            onClick={onSelectPyramid}
          >
            <span className="game-tile__art game-tile__art--pyramid" aria-hidden="true">
              <span className="game-tile__mini-card game-tile__mini-card--one">A</span>
              <span className="game-tile__mini-card game-tile__mini-card--two">7</span>
              <span className="game-tile__mini-card game-tile__mini-card--three">K</span>
              <span className="game-tile__mini-card game-tile__mini-card--four">4</span>
              <span className="game-tile__mini-card game-tile__mini-card--five">Q</span>
              <span className="game-tile__mini-card game-tile__mini-card--six">2</span>
              <span className="game-tile__pyramid-mark">13</span>
            </span>
            <span className="game-tile__details">
              <span className="game-tile__category">经典 · 单人 · 凑点消除</span>
              <span className="game-tile__title">七层塔</span>
              <span className="game-tile__description">
                配成 13 点移除纸牌，逐层拆解金字塔牌阵。
              </span>
              <span className="game-tile__action">
                开始挑战
                <span aria-hidden="true">→</span>
              </span>
            </span>
          </button>

          <div className="game-tile game-tile--soon" aria-label="更多游戏，即将推出">
            <span className="game-tile__soon-icon" aria-hidden="true">
              ✧
            </span>
            <span className="game-tile__soon-title">更多游戏</span>
            <span className="game-tile__soon-label">即将推出</span>
          </div>
        </section>

        <p className="game-library__footer">更多有趣的游戏，正在准备中。</p>
      </div>
    </main>
  );
}
