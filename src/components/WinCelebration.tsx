import { useEffect, useRef } from 'react';
import { FOR_LOVE, WIN_SUBTITLE, WIN_TITLE } from '../game/copy';
import { playWinCelebrationSound } from '../game/feedback';
import { formatDuration, modeLabel } from '../game/format';
import type { Mode } from '../game/types';

type WinCelebrationProps = {
  canUndo: boolean;
  onPlayAgain: () => void;
  onUndo: () => void;
  onHome: () => void;
} & (
  | { game: 'wangba'; mode: Mode; timeMs: number; steps: number }
  | { game: 'pyramid'; steps: number }
);

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  spin: number;
  width: number;
  height: number;
  color: string;
  shape: 'rect' | 'circle';
  phase: number;
}

interface HeartParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  spin: number;
  alpha: number;
  color: string;
  phase: number;
}

const COLORS = ['#ff5d8f', '#ffd166', '#ffffff', '#ff8fab', '#f72585', '#7bdff2', '#c77dff'];

function drawHeart(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rotation: number,
  alpha: number,
  color: string,
) {
  context.save();
  context.globalAlpha = alpha;
  context.translate(x, y);
  context.rotate(rotation);
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(0, size * 0.35);
  context.bezierCurveTo(-size, -size * 0.5, -size * 0.5, -size, 0, -size * 0.4);
  context.bezierCurveTo(size * 0.5, -size, size, -size * 0.5, 0, size * 0.35);
  context.closePath();
  context.fill();
  context.restore();
}

export function WinCelebration(props: WinCelebrationProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isPyramid = props.game === 'pyramid';

  useEffect(() => {
    playWinCelebrationSound();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let frame = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const confettiCount = Math.min(170, Math.max(80, Math.round(width / 7)));
    const heartsCount = Math.min(26, Math.max(12, Math.round(width / 38)));

    const confetti: ConfettiPiece[] = Array.from({ length: confettiCount }, () => {
      const fromSide = Math.random() < 0.28;
      if (fromSide) {
        const left = Math.random() < 0.5;
        return {
          x: left ? -20 : width + 20,
          y: height * (0.2 + Math.random() * 0.5),
          vx: (left ? 1 : -1) * (5 + Math.random() * 6),
          vy: -6 - Math.random() * 7,
          rotation: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.35,
          width: 6 + Math.random() * 8,
          height: 4 + Math.random() * 7,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          shape: Math.random() < 0.3 ? 'circle' : 'rect',
          phase: Math.random() * 1000,
        };
      }
      return {
        x: Math.random() * width,
        y: -30 - Math.random() * height * 0.45,
        vx: (Math.random() - 0.5) * 2.4,
        vy: 2 + Math.random() * 4,
        rotation: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.28,
        width: 5 + Math.random() * 8,
        height: 4 + Math.random() * 9,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        shape: Math.random() < 0.3 ? 'circle' : 'rect',
        phase: Math.random() * 1000,
      };
    });

    const hearts: HeartParticle[] = Array.from({ length: heartsCount }, () => ({
      x: width * (0.2 + Math.random() * 0.6),
      y: height * (0.55 + Math.random() * 0.4),
      vx: (Math.random() - 0.5) * 0.6,
      vy: -0.6 - Math.random() * 1.1,
      size: 7 + Math.random() * 12,
      rotation: (Math.random() - 0.5) * 0.7,
      spin: (Math.random() - 0.5) * 0.01,
      alpha: 0.25 + Math.random() * 0.5,
      color: COLORS[Math.floor(Math.random() * 3)],
      phase: Math.random() * 1000,
    }));

    const start = performance.now();
    const duration = 8200;

    const draw = (time: number) => {
      const elapsed = time - start;
      context.clearRect(0, 0, width, height);

      for (const piece of confetti) {
        piece.vy += 0.075;
        piece.vx *= 0.995;
        piece.x += piece.vx + Math.sin((time + piece.phase) / 420) * 0.35;
        piece.y += piece.vy;
        piece.rotation += piece.spin;

        if (piece.y > height + 40 && elapsed < 5200) {
          piece.y = -30;
          piece.x = Math.random() * width;
          piece.vy = 2 + Math.random() * 4;
        }

        context.save();
        context.globalAlpha = Math.max(0, 1 - elapsed / duration);
        context.translate(piece.x, piece.y);
        context.rotate(piece.rotation);
        context.fillStyle = piece.color;
        if (piece.shape === 'circle') {
          context.beginPath();
          context.arc(0, 0, piece.width * 0.45, 0, Math.PI * 2);
          context.fill();
        } else {
          context.fillRect(-piece.width / 2, -piece.height / 2, piece.width, piece.height);
        }
        context.restore();
      }

      for (const heart of hearts) {
        heart.x += heart.vx + Math.sin((time + heart.phase) / 700) * 0.25;
        heart.y += heart.vy;
        heart.rotation += heart.spin;
        if (heart.y < -40 && elapsed < 5200) {
          heart.y = height + 30;
          heart.x = width * (0.2 + Math.random() * 0.6);
        }
        drawHeart(
          context,
          heart.x,
          heart.y,
          heart.size,
          heart.rotation,
          heart.alpha * Math.max(0, 1 - elapsed / duration),
          heart.color,
        );
      }

      if (elapsed < duration) {
        frame = requestAnimationFrame(draw);
      } else {
        context.clearRect(0, 0, width, height);
      }
    };

    frame = requestAnimationFrame(draw);
    window.addEventListener('resize', resize);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className="win-overlay" role="dialog" aria-modal="true" aria-labelledby="win-title">
      <canvas ref={canvasRef} className="win-canvas" aria-hidden="true" />
      <div className="win-halo" aria-hidden="true" />
      <section className="win-card">
        <p className="win-kicker">{isPyramid ? 'PYRAMID CLEARED' : 'STACK CLEARED'}</p>
        <h2 id="win-title">{isPyramid ? '七层塔通关！' : WIN_TITLE}</h2>
        <p className="win-sub">{isPyramid ? '整座牌塔都被你成功拆解了。' : WIN_SUBTITLE}</p>
        <div className="win-stats">
          <div>
            <span>步数</span>
            <b>{props.steps} 步</b>
          </div>
          {props.game === 'wangba' ? (
            <>
              <div>
                <span>模式</span>
                <b>{modeLabel(props.mode)}</b>
              </div>
              <div>
                <span>用时</span>
                <b>{formatDuration(props.timeMs)}</b>
              </div>
            </>
          ) : null}
        </div>
        <button type="button" className="btn btn--primary btn--wide" onClick={props.onPlayAgain}>
          再来一局
        </button>
        <div className="win-actions">
          {props.canUndo ? (
            <button type="button" className="text-btn" onClick={props.onUndo}>
              撤销最后一步
            </button>
          ) : null}
          <button type="button" className="text-btn" onClick={props.onHome}>
            返回首页
          </button>
        </div>
        <p className="win-love">{FOR_LOVE}</p>
      </section>
    </div>
  );
}