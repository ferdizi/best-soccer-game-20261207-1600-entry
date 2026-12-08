// Team AI: pressing, support runs, shooting and goalkeeping.
import { PITCH, GOAL, clamp, dist } from './config.js';

function goalCenter(team) {
  const cy = PITCH.y + PITCH.h / 2;
  return team === 'home'
    ? { x: PITCH.x + PITCH.w, y: cy }
    : { x: PITCH.x, y: cy };
}
function ownGoalCenter(team) {
  const cy = PITCH.y + PITCH.h / 2;
  return team === 'home'
    ? { x: PITCH.x, y: cy }
    : { x: PITCH.x + PITCH.w, y: cy };
}

// Where a player should stand when their team does not have the ball.
function shapeSpot(p, ball) {
  const dir = p.team === 'home' ? 1 : -1;
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  const spread = { GK: 0, DF: 0.22, MF: 0.38, FW: 0.62 }[p.role] || 0.3;
  const lane = (p.idx - 2) * 0.16;
  const bx = cx + (ball.x - cx) * 0.35;
  const by = cy + (ball.y - cy) * 0.45;
  return {
    x: clamp(bx + dir * spread * PITCH.w * 0.5, PITCH.x + 30, PITCH.x + PITCH.w - 30),
    y: clamp(by + lane * PITCH.h, PITCH.y + 30, PITCH.y + PITCH.h - 30),
  };
}

// Decide one AI player's move for this frame. Returns {tx, ty, speed, shoot, pass}.
export function aiDecide(p, ctx) {
  const { ball, players, controlled } = ctx;
  const target = goalCenter(p.team);
  const own = ownGoalCenter(p.team);
  const hasBall = ball.owner === p;
  const myTeamHasBall = ball.owner && ball.owner.team === p.team;
  const speed = p.baseSpeed * (p.stamina > 25 ? 1 : 0.8);

  if (p.role === 'GK') {
    const gx = own.x + (p.team === 'home' ? 26 : -26);
    const gy = clamp(ball.y, PITCH.y + PITCH.h / 2 - GOAL.mouth / 2, PITCH.y + PITCH.h / 2 + GOAL.mouth / 2);
    if (hasBall) return { tx: target.x, ty: target.y, speed, shoot: false, pass: true };
    // Dive: a loose ball flying at our goal gets chased to the intercept point.
    if (!ball.owner && ball.vx !== 0) {
      const headingHome = p.team === 'home' ? ball.vx < 0 : ball.vx > 0;
      const goalX = p.team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
      const t = headingHome ? Math.abs((goalX - ball.x) / ball.vx) : 999;
      if (headingHome && t < 40) {
        const iy = clamp(ball.y + ball.vy * t, PITCH.y + 20, PITCH.y + PITCH.h - 20);
        return { tx: gx, ty: iy, speed: 150, shoot: false, pass: false };
      }
    }
    return { tx: gx, ty: gy, speed: 100, shoot: false, pass: false };
  }

  if (hasBall) {
    const dGoal = dist(ball.x, ball.y, target.x, target.y);
    const nearestFoe = players
      .filter((q) => q.team !== p.team)
      .reduce((best, q) => Math.min(best, dist(p.x, p.y, q.x, q.y)), 9999);
    if (dGoal < 250 || nearestFoe < 26) {
      return { tx: target.x, ty: target.y + (Math.random() - 0.5) * 60, speed, shoot: true, pass: false };
    }
    if (nearestFoe < 55 && Math.random() < 0.02) {
      return { tx: target.x, ty: target.y, speed, shoot: false, pass: true };
    }
    // Dribble toward goal, veering away from the nearest opponent.
    const foe = players
      .filter((q) => q.team !== p.team)
      .sort((a, b) => dist(p.x, p.y, a.x, a.y) - dist(p.x, p.y, b.x, b.y))[0];
    let ty = target.y;
    if (foe && dist(p.x, p.y, foe.x, foe.y) < 90) ty = p.y + (p.y > foe.y ? 70 : -70);
    return { tx: target.x, ty, speed: speed * 0.92, shoot: false, pass: false };
  }

  if (myTeamHasBall) {
    // Support run: push up-field, stay open.
    const spot = shapeSpot(p, ball);
    const dir = p.team === 'home' ? 1 : -1;
    return { tx: spot.x + dir * 60, ty: spot.y, speed: speed * 0.9, shoot: false, pass: false };
  }

  // Defending: the two nearest outfielders press, the rest hold shape goal-side.
  const foes = players.filter((q) => q.team === p.team && q.role !== 'GK');
  const ranked = foes.slice().sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
  const pressRank = ranked.indexOf(p);
  const ballFree = !ball.owner;
  if ((pressRank === 0 || (pressRank === 1 && ballFree)) && p !== controlled) {
    return { tx: ball.x, ty: ball.y, speed: speed * 1.02, shoot: false, pass: false };
  }
  const spot = shapeSpot(p, ball);
  return { tx: spot.x, ty: spot.y, speed: speed * 0.85, shoot: false, pass: false };
}
