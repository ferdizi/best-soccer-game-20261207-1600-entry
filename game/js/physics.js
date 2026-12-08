// Ball and player physics: movement, kicks, bounces and goal detection.
import { PITCH, GOAL, clamp } from './config.js';

export function makePlayer(team, idx, x, y, role) {
  return {
    team, idx, x, y, vx: 0, vy: 0, role,
    homeX: x, homeY: y, stamina: 100, face: team === 'home' ? 1 : -1,
    radius: 13, baseSpeed: 135,
  };
}

export function makeBall(x, y) {
  return { x, y, vx: 0, vy: 0, owner: null, lastTouch: null, spin: 0 };
}

export function kickBall(ball, tx, ty, power) {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * power;
  ball.vy = (dy / d) * power;
  ball.owner = null;
}

// One step of ball motion. Returns 'home' or 'away' when a goal is scored, else null.
export function stepBall(ball, sfx) {
  ball.x += ball.vx;
  ball.y += ball.vy;
  ball.vx *= 0.986;
  ball.vy *= 0.986;
  if (Math.abs(ball.vx) < 0.06) ball.vx = 0;
  if (Math.abs(ball.vy) < 0.06) ball.vy = 0;
  ball.spin += Math.hypot(ball.vx, ball.vy) * 0.02;

  const cy = PITCH.y + PITCH.h / 2;
  const half = GOAL.mouth / 2;
  // Top and bottom walls always bounce.
  if (ball.y < PITCH.y + 8) { ball.y = PITCH.y + 8; ball.vy = Math.abs(ball.vy) * 0.7; if (sfx) sfx.bounce(); }
  if (ball.y > PITCH.y + PITCH.h - 8) { ball.y = PITCH.y + PITCH.h - 8; ball.vy = -Math.abs(ball.vy) * 0.7; if (sfx) sfx.bounce(); }
  // Left end: home defends this goal, away attacks it.
  if (ball.x < PITCH.x + 8) {
    if (Math.abs(ball.y - cy) < half) {
      if (ball.x < PITCH.x - GOAL.depth) return 'away';
    } else {
      ball.x = PITCH.x + 8;
      ball.vx = Math.abs(ball.vx) * 0.7;
      if (sfx) sfx.bounce();
    }
  }
  // Right end: away defends this goal, home attacks it.
  if (ball.x > PITCH.x + PITCH.w - 8) {
    if (Math.abs(ball.y - cy) < half) {
      if (ball.x > PITCH.x + PITCH.w + GOAL.depth) return 'home';
    } else {
      ball.x = PITCH.x + PITCH.w - 8;
      ball.vx = -Math.abs(ball.vx) * 0.7;
      if (sfx) sfx.bounce();
    }
  }
  return null;
}

export function movePlayerToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 1) { p.vx *= 0.7; p.vy *= 0.7; return; }
  const s = Math.min(speed, d);
  p.vx = (dx / d) * s;
  p.vy = (dy / d) * s;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (Math.abs(p.vx) > 0.3) p.face = p.vx > 0 ? 1 : -1;
  p.x = clamp(p.x, PITCH.x + 12, PITCH.x + PITCH.w - 12);
  p.y = clamp(p.y, PITCH.y + 12, PITCH.y + PITCH.h - 12);
}

// Push overlapping players apart so they never stack.
export function separatePlayers(players) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = a.radius + b.radius - 2;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
      }
    }
  }
}
