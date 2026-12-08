// Merapi Derby: 5-a-side top-down soccer. Main loop, states, input and shots.
import { CANVAS, PITCH, GOAL, MATCH_SECONDS, TEAMS, clamp, dist } from './config.js';
import { makePlayer, makeBall, kickBall, stepBall, movePlayerToward, separatePlayers } from './physics.js';
import { aiDecide } from './ai.js';
import { draw } from './render.js';
import { SoundFX } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sfx = new SoundFX();

const state = {
  phase: 'title', // title | kickoff | play | goal | fulltime
  phaseLabel: 'PRESS ENTER',
  score: { home: 0, away: 0 },
  clock: MATCH_SECONDS,
  players: [],
  ball: makeBall(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2),
  controlled: null,
  goalTimer: 0,
  goalText: '',
  goalColor: '#ffd34d',
  confetti: [],
  crowdJump: 0,
  kickoffTeam: 'home',
  time: 0,
};

const keys = new Set();
const pressed = new Set();
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  sfx.ensure();
  if (!keys.has(e.key)) pressed.add(e.key);
  keys.add(e.key);
});
window.addEventListener('keyup', (e) => keys.delete(e.key));

function formation(team) {
  const { x, y, w, h } = PITCH;
  const cy = y + h / 2;
  const dir = team === 'home' ? 1 : -1;
  const gx = team === 'home' ? x + 40 : x + w - 40;
  const spots = [
    { role: 'GK', x: gx, y: cy },
    { role: 'DF', x: x + w / 2 + dir * (w / 2 - 210), y: cy - 115 },
    { role: 'DF', x: x + w / 2 + dir * (w / 2 - 210), y: cy + 115 },
    { role: 'MF', x: x + w / 2 + dir * (w / 2 - 380), y: cy },
    { role: 'FW', x: x + w / 2 + dir * (w / 2 - 540), y: cy - 30 },
  ];
  return spots.map((s, i) => makePlayer(team, i + 1, s.x, s.y, s.role));
}

function resetPositions() {
  state.players = [...formation('home'), ...formation('away')];
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  state.ball = makeBall(cx, cy);
  const fw = state.players.find((p) => p.team === state.kickoffTeam && p.role === 'FW');
  state.ball.owner = fw;
  state.ball.lastTouch = state.kickoffTeam;
  state.controlled = nearestHomeToBall();
  state.confetti = [];
  state.crowdJump = 0;
}

function nearestHomeToBall() {
  const home = state.players.filter((p) => p.team === 'home' && p.role !== 'GK');
  home.sort((a, b) => dist(a.x, a.y, state.ball.x, state.ball.y) - dist(b.x, b.y, state.ball.x, state.ball.y));
  return home[0] || state.players[0];
}

function startMatch() {
  state.score = { home: 0, away: 0 };
  state.clock = MATCH_SECONDS;
  state.kickoffTeam = 'home';
  state.phase = 'kickoff';
  state.phaseLabel = 'KICK OFF';
  state.goalTimer = 1.2;
  resetPositions();
  sfx.whistle(false);
}

function spawnConfetti() {
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  for (let i = 0; i < 140; i++) {
    state.confetti.push({
      x: cx + (Math.random() - 0.5) * 500,
      y: cy + (Math.random() - 0.5) * 260,
      vx: (Math.random() - 0.5) * 60,
      vy: 30 + Math.random() * 70,
      r: Math.random() * Math.PI,
      c: i % 6,
    });
  }
}

// Deterministic setups for the screenshots (?shot=cover|action|goal|fulltime).
function setupShot(mode) {
  resetPositions();
  state.score = { home: 0, away: 0 };
  state.clock = MATCH_SECONDS;
  if (mode === 'cover') {
    state.phase = 'play';
    state.phaseLabel = '1ST HALF';
  } else if (mode === 'action') {
    state.phase = 'play';
    state.phaseLabel = '1ST HALF';
    state.score = { home: 1, away: 0 };
    state.clock = 83;
    const fw = state.players.find((p) => p.team === 'home' && p.role === 'FW');
    const df = state.players.find((p) => p.team === 'away' && p.role === 'DF');
    const mf = state.players.find((p) => p.team === 'home' && p.role === 'MF');
    fw.x = PITCH.x + PITCH.w - 260; fw.y = PITCH.y + PITCH.h / 2 - 40;
    state.ball.x = fw.x + 16; state.ball.y = fw.y; state.ball.owner = fw;
    state.ball.vx = 2; state.ball.vy = 0;
    df.x = fw.x + 55; df.y = fw.y + 30;
    mf.x = fw.x - 120; mf.y = fw.y + 90;
    state.controlled = fw;
  } else if (mode === 'goal') {
    state.phase = 'goal';
    state.phaseLabel = 'GOAL!';
    state.score = { home: 2, away: 1 };
    state.clock = 47;
    state.goalText = 'MERAPI FC scores!  2 - 1';
    state.goalColor = TEAMS.home.color;
    state.ball.x = PITCH.x + PITCH.w + 14;
    state.ball.y = PITCH.y + PITCH.h / 2 - 10;
    state.ball.owner = null;
    spawnConfetti();
    state.crowdJump = 1;
  } else if (mode === 'fulltime') {
    state.phase = 'fulltime';
    state.phaseLabel = 'FULL TIME';
    state.score = { home: 2, away: 1 };
    state.clock = 0;
  }
  draw(ctx, state);
  window.__shotReady = true;
}

function bestPassTarget(p) {
  const mates = state.players.filter((q) => q.team === p.team && q !== p && q.role !== 'GK');
  const dir = p.team === 'home' ? 1 : -1;
  let best = null;
  let bestScore = -1e9;
  for (const m of mates) {
    const forward = (m.x - p.x) * dir;
    const nearestFoe = Math.min(...state.players.filter((q) => q.team !== p.team).map((q) => dist(m.x, m.y, q.x, q.y)));
    const d = dist(p.x, p.y, m.x, m.y);
    const score = forward * 1.2 + nearestFoe * 1.5 - d * 0.4;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}

function doPass(p) {
  const target = bestPassTarget(p);
  if (!target) return;
  const lead = 0.25;
  kickBall(state.ball, target.x + target.vx * lead * 10, target.y + target.vy * lead * 10, 8.5);
  state.ball.lastTouch = p.team;
  sfx.pass();
}

function doShoot(p) {
  const cy = PITCH.y + PITCH.h / 2;
  const goalX = p.team === 'home' ? PITCH.x + PITCH.w + 10 : PITCH.x - 10;
  // Long shots are wild: aim error grows with distance, so shaping a move
  // close to goal beats blasting from kickoff.
  const d = dist(p.x, p.y, goalX, cy);
  const err = (Math.random() - 0.5) * d * 0.45;
  kickBall(state.ball, goalX, cy + err, 11.5);
  state.ball.lastTouch = p.team;
  sfx.kick();
}

function updatePlayer(p, dt) {
  const sprinting = p === state.controlled && (keys.has('l') || keys.has('L'));
  if (p === state.controlled && state.phase === 'play') {
    let mx = 0;
    let my = 0;
    if (keys.has('ArrowLeft') || keys.has('a') || keys.has('A')) mx -= 1;
    if (keys.has('ArrowRight') || keys.has('d') || keys.has('D')) mx += 1;
    if (keys.has('ArrowUp') || keys.has('w') || keys.has('W')) my -= 1;
    if (keys.has('ArrowDown') || keys.has('s') || keys.has('S')) my += 1;
    const len = Math.hypot(mx, my) || 1;
    const wantSprint = sprinting && p.stamina > 10;
    const speed = p.baseSpeed * (wantSprint ? 1.45 : 1);
    if (wantSprint) p.stamina = Math.max(0, p.stamina - 22 * dt);
    else p.stamina = Math.min(100, p.stamina + 12 * dt);
    movePlayerToward(p, p.x + (mx / len) * 10, p.y + (my / len) * 10, speed, dt);
    return;
  }
  p.stamina = Math.min(100, p.stamina + 10 * dt);
  const d = aiDecide(p, { ball: state.ball, players: state.players, controlled: state.controlled });
  movePlayerToward(p, d.tx, d.ty, d.speed, dt);
  if (state.ball.owner === p) {
    if (d.shoot) doShoot(p);
    else if (d.pass) doPass(p);
  }
}

function update(dt) {
  state.time += dt;
  if (state.phase === 'goal') {
    state.goalTimer -= dt;
    for (const pt of state.confetti) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.r += dt * 2; }
    state.crowdJump = Math.max(0, state.crowdJump - dt * 0.4);
    if (state.goalTimer <= 0) {
      state.kickoffTeam = state.kickoffTeam === 'home' ? 'away' : 'home';
      state.phase = 'kickoff';
      state.phaseLabel = 'KICK OFF';
      state.goalTimer = 1.2;
      resetPositions();
    }
    return;
  }
  if (state.phase === 'kickoff') {
    state.goalTimer -= dt;
    if (state.goalTimer <= 0) {
      state.phase = 'play';
      state.phaseLabel = state.clock > MATCH_SECONDS / 2 ? '1ST HALF' : '2ND HALF';
    }
    return;
  }
  if (state.phase !== 'play') return;

  state.clock -= dt;
  if (state.clock <= 0) {
    state.clock = 0;
    state.phase = 'fulltime';
    state.phaseLabel = 'FULL TIME';
    sfx.whistle(true);
    return;
  }

  // Controlled-player actions (edge-triggered).
  const c = state.controlled;
  if (c && state.ball.owner === c) {
    if (pressed.has(' ') || pressed.has('j') || pressed.has('J')) doPass(c);
    if (pressed.has('Shift') || pressed.has('k') || pressed.has('K')) doShoot(c);
  }
  if (pressed.has('x') || pressed.has('X')) {
    state.controlled = nearestHomeToBall();
    sfx.click();
  }

  for (const p of state.players) updatePlayer(p, dt);
  separatePlayers(state.players);

  // Ball ownership: a slow loose ball is taken by the nearest player.
  const ball = state.ball;
  if (ball.owner) {
    const o = ball.owner;
    ball.x = o.x + o.face * 16;
    ball.y = o.y;
    ball.vx = o.vx;
    ball.vy = o.vy;
  } else {
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed < 2.2) {
      let best = null;
      let bestD = 24;
      for (const p of state.players) {
        const d = dist(p.x, p.y, ball.x, ball.y);
        if (d < bestD) { bestD = d; best = p; }
      }
      if (best) {
        ball.owner = best;
        ball.lastTouch = best.team;
        if (best.team === 'home') state.controlled = best;
      }
    }
  }

  // Goalkeeper save: a loose ball about to cross the line is parried away
  // when the keeper is close enough to reach it.
  if (!ball.owner) {
    const cy = PITCH.y + PITCH.h / 2;
    const half = GOAL.mouth / 2;
    for (const gk of state.players.filter((p) => p.role === 'GK')) {
      const defendsLeft = gk.team === 'home';
      const crossing = defendsLeft
        ? ball.x + ball.vx < PITCH.x + 10 && ball.vx < 0
        : ball.x + ball.vx > PITCH.x + PITCH.w - 10 && ball.vx > 0;
      if (crossing && Math.abs(ball.y - cy) < half + 20 && dist(gk.x, gk.y, ball.x, ball.y) < 34) {
        ball.vx = -ball.vx * 0.55;
        ball.vy += (Math.random() - 0.5) * 6;
        ball.x += defendsLeft ? 14 : -14;
        sfx.bounce();
        break;
      }
    }
  }

  const scorer = stepBall(ball, sfx);
  if (scorer) {
    state.score[scorer]++;
    state.phase = 'goal';
    state.phaseLabel = 'GOAL!';
    state.goalTimer = 2.4;
    state.goalText = (scorer === 'home' ? TEAMS.home.name : TEAMS.away.name) + ' scores!  ' + state.score.home + ' - ' + state.score.away;
    state.goalColor = TEAMS[scorer].color;
    spawnConfetti();
    state.crowdJump = 1;
    sfx.cheer();
    sfx.whistle(false);
  }
}

let last = 0;
function loop(t) {
  const dt = Math.min(0.033, (t - last) / 1000 || 0.016);
  last = t;
  update(dt);
  draw(ctx, state);
  pressed.clear();
  requestAnimationFrame(loop);
}

function boot() {
  resetPositions();
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  if (shot) {
    setupShot(shot);
    return;
  }
  draw(ctx, state);
  window.__shotReady = true;
  requestAnimationFrame(loop);
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (state.phase === 'title' || state.phase === 'fulltime')) startMatch();
  if ((e.key === 'r' || e.key === 'R') && state.phase !== 'title') startMatch();
});

boot();
