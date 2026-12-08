// All drawing: pitch, goals, players, ball, crowd, scoreboard and banners.
import { CANVAS, HUD_H, PITCH, GOAL, TEAMS, fmtClock, clamp } from './config.js';

function pitchLines(ctx) {
  const { x, y, w, h } = PITCH;
  const cy = y + h / 2;
  const cx = x + w / 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  ctx.moveTo(cx, y); ctx.lineTo(cx, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const bx = side === 0 ? x : x + w - 132;
    const sx = side === 0 ? x : x + w - 52;
    ctx.strokeRect(bx, cy - 108, 132, 216);
    ctx.strokeRect(sx, cy - 62, 52, 124);
    ctx.beginPath(); ctx.arc(side === 0 ? x + 96 : x + w - 96, cy, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Corner arcs.
  for (const [ax, ay, a0] of [[x, y, 0], [x + w, y, Math.PI / 2], [x + w, y + h, Math.PI], [x, y + h, -Math.PI / 2]]) {
    ctx.beginPath(); ctx.arc(ax, ay, 14, a0, a0 + Math.PI / 2); ctx.stroke();
  }
}

function drawGoals(ctx) {
  const cy = PITCH.y + PITCH.h / 2;
  const half = GOAL.mouth / 2;
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x - GOAL.depth : PITCH.x + PITCH.w;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(gx, cy - half, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(gx, cy - half, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      const ly = cy - half + (GOAL.mouth / 5) * i;
      ctx.beginPath(); ctx.moveTo(gx, ly); ctx.lineTo(gx + GOAL.depth, ly); ctx.stroke();
    }
    for (let i = 1; i < 3; i++) {
      const lx = gx + (GOAL.depth / 3) * i;
      ctx.beginPath(); ctx.moveTo(lx, cy - half); ctx.lineTo(lx, cy + half); ctx.stroke();
    }
  }
}

function drawCrowd(ctx, jump) {
  // Dots of supporters around the pitch, jumping on a goal.
  const colors = ['#ffd34d', '#ff8a5c', '#7ec8ff', '#ff6b9d', '#e8eef2'];
  let i = 0;
  for (let x = PITCH.x - 4; x <= PITCH.x + PITCH.w + 4; x += 18) {
    for (const y of [PITCH.y - 14, PITCH.y + PITCH.h + 14]) {
      const j = jump > 0 ? Math.sin(i * 1.7 + jump * 0.4) * 6 : 0;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath(); ctx.arc(x, y + j, 3.4, 0, Math.PI * 2); ctx.fill();
      i++;
    }
  }
}

function drawPlayer(ctx, p, isControlled, isOwner) {
  const t = TEAMS[p.team];
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(p.x + 2, p.y + 11, 12, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  if (isControlled) {
    ctx.strokeStyle = '#ffd34d';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius + 6, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = t.color;
  ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.idx), p.x, p.y + 0.5);
  // Direction tick.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x + p.face * p.radius, p.y);
  ctx.lineTo(p.x + p.face * (p.radius + 7), p.y);
  ctx.stroke();
  if (isOwner) {
    ctx.fillStyle = '#ffd34d';
    ctx.beginPath(); ctx.arc(p.x, p.y - p.radius - 8, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  if (isControlled) {
    // Stamina bar under the controlled player.
    const w = 30;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(p.x - w / 2, p.y + p.radius + 6, w, 5);
    ctx.fillStyle = p.stamina > 30 ? '#7ddb6a' : '#ff5a3c';
    ctx.fillRect(p.x - w / 2, p.y + p.radius + 6, w * clamp(p.stamina / 100, 0, 1), 5);
  }
  ctx.restore();
}

function drawBall(ctx, ball) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(ball.x + 3, ball.y + 7, 8, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ball.x, ball.y, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(ball.x, ball.y, 2.6, 0, Math.PI * 2); ctx.fill();
  for (let k = 0; k < 3; k++) {
    const a = ball.spin + (k * Math.PI * 2) / 3;
    ctx.beginPath(); ctx.arc(ball.x + Math.cos(a) * 5.4, ball.y + Math.sin(a) * 5.4, 1.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawHUD(ctx, state) {
  ctx.fillStyle = '#16222e';
  ctx.fillRect(0, 0, CANVAS.w, HUD_H);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, HUD_H - 2, CANVAS.w, 2);
  ctx.textBaseline = 'middle';
  // Home side.
  ctx.fillStyle = TEAMS.home.color;
  ctx.fillRect(18, 12, 14, 32);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 19px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MERAPI FC', 40, 29);
  ctx.font = 'bold 30px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(state.score.home), 268, 30);
  // Clock in the middle.
  ctx.font = 'bold 26px Verdana, sans-serif';
  ctx.fillText(fmtClock(state.clock), 480, 27);
  ctx.font = '12px Verdana, sans-serif';
  ctx.fillStyle = '#9fb3c0';
  ctx.fillText(state.phaseLabel, 480, 46);
  // Away side.
  ctx.fillStyle = TEAMS.away.color;
  ctx.fillRect(928, 12, 14, 32);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 19px Verdana, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('KOMODO UTD', 920, 29);
  ctx.font = 'bold 30px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(state.score.away), 692, 30);
  // Small team dots under the clock.
  ctx.fillStyle = TEAMS.home.color;
  ctx.beginPath(); ctx.arc(452, 30, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = TEAMS.away.color;
  ctx.beginPath(); ctx.arc(508, 30, 5, 0, Math.PI * 2); ctx.fill();
}

function drawBanner(ctx, title, sub, color) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,18,26,0.72)';
  ctx.fillRect(0, 250, CANVAS.w, 130);
  ctx.fillStyle = color || '#ffd34d';
  ctx.font = 'bold 54px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, CANVAS.w / 2, 296);
  if (sub) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px Verdana, sans-serif';
    ctx.fillText(sub, CANVAS.w / 2, 344);
  }
  ctx.restore();
}

function drawConfetti(ctx, parts) {
  const colors = ['#ffd34d', '#ff5a3c', '#7ddb6a', '#7ec8ff', '#ff6b9d', '#ffffff'];
  for (const pt of parts) {
    ctx.fillStyle = colors[pt.c % colors.length];
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.r);
    ctx.fillRect(-4, -2.5, 8, 5);
    ctx.restore();
  }
}

export function draw(ctx, state) {
  // Pitch stripes.
  const { x, y, w, h } = PITCH;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3d9b4f' : '#358c46';
    ctx.fillRect(x + (w / 8) * i, y, w / 8 + 1, h);
  }
  pitchLines(ctx);
  drawGoals(ctx);
  drawCrowd(ctx, state.crowdJump);
  for (const p of state.players) {
    drawPlayer(ctx, p, p === state.controlled, state.ball.owner === p);
  }
  drawBall(ctx, state.ball);
  drawConfetti(ctx, state.confetti);
  drawHUD(ctx, state);
  if (state.phase === 'title') {
    drawBanner(ctx, 'MERAPI DERBY', '5-a-side soccer  ·  Press ENTER to kick off', '#ffd34d');
  } else if (state.phase === 'goal') {
    drawBanner(ctx, 'GOOOL!', state.goalText, state.goalColor);
  } else if (state.phase === 'fulltime') {
    const s = state.score;
    const winner = s.home > s.away ? 'MERAPI FC WIN!' : s.away > s.home ? 'KOMODO UTD WIN!' : 'IT IS A DRAW!';
    drawBanner(ctx, 'FULL TIME', winner + '  ' + s.home + ' - ' + s.away + '   ·   Press R to play again', '#ffffff');
  } else if (state.phase === 'kickoff') {
    drawBanner(ctx, 'KICK OFF', 'First to the ball wins it', '#ffffff');
  }
}
