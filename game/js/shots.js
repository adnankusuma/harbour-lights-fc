// Harbour Lights FC — deterministic screenshot states. Each ?shot= name places the
// match in one exact, seeded scene so the four entry screenshots always show the
// same readable moment: kickoff, an attack, a goal, and full time.

import { PITCH, spawnConfetti } from './pitch.js';
import { resetPositions } from './match.js';

function place(state, id, fx, fy, facing = 0) {
  const p = state.players[id];
  p.x = PITCH.x + fx * PITCH.w;
  p.y = PITCH.y + fy * PITCH.h;
  p.vx = 0;
  p.vy = 0;
  p.facing = facing;
  p.stamina = 0.92;
  return p;
}

function freeze(state) {
  state.frozen = true;
  state.phase = 'play';
  state.banner = null;
  state.charge = { kind: null, power: 0 };
}

export function applyShot(state, name) {
  const ball = state.ball;
  if (name === 'cover') {
    // Kickoff shape: both teams set, ball on the centre spot, clock at 2:00.
    resetPositions(state, 0);
    state.score = [0, 0];
    state.timeLeft = 120;
    freeze(state);
    // Early play, spread across the pitch so both teams, both goals and the ball
    // all read at a glance: Harbour build from the centre, Foundry press in shape.
    place(state, 0, 0.055, 0.5, 0);
    place(state, 1, 0.26, 0.3, 0.2);
    place(state, 2, 0.4, 0.68, -0.2);
    place(state, 3, 0.44, 0.32, 0.25);
    place(state, 4, 0.485, 0.5, 0);
    place(state, 5, 0.945, 0.5, Math.PI);
    place(state, 6, 0.76, 0.66, Math.PI - 0.2);
    place(state, 7, 0.6, 0.36, Math.PI + 0.2);
    place(state, 8, 0.56, 0.62, Math.PI - 0.25);
    place(state, 9, 0.53, 0.46, Math.PI);
    ball.ownerId = 4;
    ball.x = PITCH.x + PITCH.w / 2;
    ball.y = PITCH.y + PITCH.h / 2;
    state.controlledId = 4;
    return true;
  }
  if (name === 'attack') {
    // Harbour breaking forward: the striker charges a shot, runners flood the box,
    // the Foundry keeper is set on his line. Score 1-0, clock 0:47.
    resetPositions(state, 0);
    state.score = [1, 0];
    state.timeLeft = 47;
    freeze(state);
    place(state, 4, 0.79, 0.44, 0.15); // striker, controlled, charging
    place(state, 3, 0.72, 0.24, 0.2); // far-side run
    place(state, 2, 0.68, 0.68, -0.15); // near-side run
    place(state, 1, 0.52, 0.5, 0); // defender pushed up
    place(state, 0, 0.07, 0.5, 0);
    place(state, 5, 0.955, 0.47, Math.PI); // keeper set
    place(state, 6, 0.84, 0.36, Math.PI - 0.4); // closing defender
    place(state, 7, 0.76, 0.6, Math.PI + 0.3);
    place(state, 8, 0.62, 0.42, Math.PI);
    place(state, 9, 0.55, 0.55, Math.PI);
    ball.ownerId = 4;
    ball.x = state.players[4].x + 17;
    ball.y = state.players[4].y + 2;
    state.controlledId = 4;
    state.charge = { kind: 'shot', power: 0.72 };
    state.banner = null;
    return true;
  }
  if (name === 'goal') {
    // The ball is in the Foundry net: banner up, confetti falling, score 2-0.
    resetPositions(state, 0);
    state.score = [2, 0];
    state.timeLeft = 63;
    freeze(state);
    place(state, 4, 0.9, 0.42, 0.1);
    place(state, 3, 0.8, 0.3, 0.2);
    place(state, 2, 0.74, 0.62, -0.1);
    place(state, 1, 0.5, 0.48, 0);
    place(state, 0, 0.06, 0.5, 0);
    const keeper = place(state, 5, 0.965, 0.58, Math.PI);
    keeper.diveTimer = 0.3;
    keeper.diveDir = 1;
    place(state, 6, 0.85, 0.4, Math.PI);
    place(state, 7, 0.7, 0.55, Math.PI);
    place(state, 8, 0.6, 0.35, Math.PI);
    place(state, 9, 0.52, 0.52, Math.PI);
    ball.ownerId = -1;
    ball.x = PITCH.x + PITCH.w + 22;
    ball.y = PITCH.y + PITCH.h / 2 - 26;
    ball.vx = 0; ball.vy = 0; ball.z = 4;
    state.controlledId = 4;
    state.excitement = 1;
    state.banner = { text: 'GOAL!', sub: 'S. Mariner · 2 — 0', ttl: 99 };
    spawnConfetti(state, 0);
    // Scatter the confetti mid-fall so the still frame already shows the celebration.
    for (const c of state.confetti) c.y += 120 + Math.random() * 260;
    return true;
  }
  if (name === 'fulltime') {
    // The final whistle has gone: the full-time card sits over the pitch at 2-1.
    resetPositions(state, 0);
    state.score = [2, 1];
    state.timeLeft = 0;
    state.scorers = ['S. Mariner', 'J. Lantern', 'C. Kiln'];
    freeze(state);
    state.phase = 'fulltime';
    place(state, 4, 0.58, 0.5, 0);
    place(state, 2, 0.46, 0.6, 0.2);
    place(state, 7, 0.52, 0.4, Math.PI);
    ball.ownerId = -1;
    ball.x = PITCH.x + PITCH.w / 2 + 30;
    ball.y = PITCH.y + PITCH.h / 2 + 12;
    state.controlledId = 4;
    return true;
  }
  return false;
}
