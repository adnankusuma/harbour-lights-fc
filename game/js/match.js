// Harbour Lights FC — the match state machine: title, kickoff, play, goal
// celebrations and full time, plus the human player's control of the gold-ringed
// footballer and the simplified restarts that keep the game flowing.

import { PITCH, goalMouthY, spawnConfetti } from './pitch.js';
import { makePlayers, homeSpot, currentSpeed, TEAM_HARBOUR } from './players.js';
import { makeBall, updateBall, kickBall, ballSpeed } from './ball.js';
import { updateGoalkeeper } from './goalkeeper.js';
import { updateTeamAI, nearestOutfielder } from './team-ai.js';

export const MATCH_SECONDS = 120;

export function createMatch(audio) {
  const state = {
    phase: 'title',
    t: 0,
    timeLeft: MATCH_SECONDS,
    score: [0, 0],
    players: makePlayers(PITCH),
    ball: makeBall(),
    controlledId: 4,
    charge: { kind: null, power: 0 },
    banner: null,
    confetti: [],
    scorers: [],
    kickoffTimer: 0,
    goalTimer: 0,
    excitement: 0,
    frozen: false,
    audio,
    passBall: null,
    shootBall: null,
  };
  state.passBall = (from, tx, ty, power, kind, receiverId) => {
    state.ball.intendedReceiverId = receiverId ?? -1;
    kickBall(state, from, tx, ty, power, kind);
  };
  state.shootBall = (from, tx, ty, power) => {
    state.ball.intendedReceiverId = -1;
    state.lastShooterId = from.id;
    kickBall(state, from, tx, ty, power, 'shot');
  };
  return state;
}

export function resetPositions(state, kickoffTeam) {
  for (const p of state.players) {
    const home = homeSpot(p, PITCH);
    p.x = home.x;
    p.y = home.y;
    p.vx = 0;
    p.vy = 0;
    p.diveTimer = 0;
    p.stamina = Math.min(1, p.stamina + 0.35);
  }
  const ball = state.ball;
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = PITCH.y + PITCH.h / 2;
  ball.vx = 0; ball.vy = 0; ball.z = 0; ball.vz = 0;
  ball.shotByTeam = -1;
  ball.intendedReceiverId = -1;
  const taker = state.players[kickoffTeam * 5 + 4];
  taker.x = ball.x - (kickoffTeam === 0 ? 22 : -22);
  taker.y = ball.y;
  ball.ownerId = taker.id;
  ball.lastTouchTeam = kickoffTeam;
  state.controlledId = nearestOutfielder(state, TEAM_HARBOUR, ball.x, ball.y).id;
}

export function startMatch(state) {
  state.score = [0, 0];
  state.scorers = [];
  state.timeLeft = MATCH_SECONDS;
  state.confetti = [];
  for (const p of state.players) p.stamina = 1;
  resetPositions(state, TEAM_HARBOUR);
  state.phase = 'kickoff';
  state.kickoffTimer = 1.1;
  state.banner = { text: 'KICK OFF', sub: 'Harbour Lights to start', ttl: 1.1 };
  state.audio?.whistle(false);
}

function goalScored(state, scoringTeam) {
  state.score[scoringTeam]++;
  const shooter = state.players[state.lastShooterId ?? -1];
  const scorerName = shooter && shooter.team === scoringTeam
    ? shooter.name
    : state.players[scoringTeam * 5 + 4].name;
  state.scorers.push(scorerName);
  state.phase = 'goal';
  state.goalTimer = 2.6;
  state.excitement = 1;
  state.banner = {
    text: 'GOAL!',
    sub: scorerName + ' · ' + state.score[0] + ' — ' + state.score[1],
    ttl: 2.6,
  };
  spawnConfetti(state, scoringTeam);
  state.audio?.goalCheer();
  // The conceding team restarts at the centre spot.
  state.pendingKickoffTeam = 1 - scoringTeam;
}

function restartOutOfBounds(state) {
  const ball = state.ball;
  const { top, bottom } = goalMouthY();
  const pastGoalLine = ball.x < PITCH.x - 8 || ball.x > PITCH.x + PITCH.w + 8;
  const attackingTeam = ball.x < PITCH.x ? 1 : 0; // team attacking that end
  let restartTeam;
  let rx;
  let ry;
  if (pastGoalLine && ball.y >= top - 40 && ball.y <= bottom + 40) {
    // Corner or goal kick, simplified: ball placed at the corner or with the keeper.
    if (ball.lastTouchTeam === 1 - attackingTeam) {
      restartTeam = attackingTeam;
      rx = ball.x < PITCH.x ? PITCH.x + 18 : PITCH.x + PITCH.w - 18;
      ry = ball.y < PITCH.y + PITCH.h / 2 ? PITCH.y + 18 : PITCH.y + PITCH.h - 18;
      state.banner = { text: 'CORNER', sub: '', ttl: 0.8 };
    } else {
      restartTeam = 1 - attackingTeam;
      const keeper = state.players[restartTeam * 5];
      rx = keeper.x; ry = keeper.y;
      state.banner = { text: 'GOAL KICK', sub: '', ttl: 0.8 };
    }
  } else {
    // Throw-in, simplified to a restart at the spot for the other team.
    restartTeam = 1 - ball.lastTouchTeam;
    rx = Math.max(PITCH.x + 16, Math.min(PITCH.x + PITCH.w - 16, ball.x));
    ry = ball.y < PITCH.y + PITCH.h / 2 ? PITCH.y + 18 : PITCH.y + PITCH.h - 18;
    state.banner = { text: 'THROW-IN', sub: '', ttl: 0.8 };
  }
  ball.x = rx; ball.y = ry;
  ball.vx = 0; ball.vy = 0; ball.z = 0; ball.vz = 0;
  ball.shotByTeam = -1;
  ball.intendedReceiverId = -1;
  const taker = restartTeam === 0 || state.players[restartTeam * 5].x === rx
    ? nearestOutfielder(state, restartTeam, rx, ry)
    : nearestOutfielder(state, restartTeam, rx, ry);
  taker.x = rx; taker.y = ry;
  ball.ownerId = taker.id;
  ball.lastTouchTeam = restartTeam;
  state.audio?.whistle(false);
}

// Ball pickup: a loose ball is collected by the first outfielder to reach it;
// a fast pass can be intercepted, which is why leading the receiver matters.
function collectLooseBall(state) {
  const ball = state.ball;
  if (ball.ownerId >= 0 || ball.z > 30) return;
  for (const p of state.players) {
    if (p.role === 'GK' || p.kickCooldown > 0) continue;
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    const reach = p.id === ball.intendedReceiverId ? 26 : 20;
    if (d < reach) {
      if (ballSpeed(ball) > 620 && p.id !== ball.intendedReceiverId && Math.random() < 0.5) {
        // Too hot to control: it bounces off and stays loose.
        ball.vx *= 0.35; ball.vy *= 0.35;
        return;
      }
      ball.ownerId = p.id;
      ball.lastTouchTeam = p.team;
      ball.shotByTeam = -1;
      ball.intendedReceiverId = -1;
      p.facing = Math.atan2(ball.vy, ball.vx) || p.facing;
      return;
    }
  }
}

function aimPoint(state, input, player) {
  if (input.aimWithMouse) return { x: input.mouseX, y: input.mouseY };
  const mv = input.moveVector();
  if (mv.x !== 0 || mv.y !== 0) {
    return { x: player.x + mv.x * 300, y: player.y + mv.y * 300 };
  }
  return { x: player.x + Math.cos(player.facing) * 300, y: player.y + Math.sin(player.facing) * 300 };
}

function bestPassTarget(state, from, aim, through) {
  const mates = state.players.filter((p) => p.team === from.team && p.id !== from.id && p.role !== 'GK');
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const dAim = Math.hypot(m.x - aim.x, m.y - aim.y);
    const forward = from.team === 0 ? m.x - from.x : from.x - m.x;
    const score = -dAim + forward * 0.35;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  if (!best) return null;
  const dir = from.team === 0 ? 1 : -1;
  return {
    player: best,
    x: best.x + best.vx * 0.35 + (through ? dir * 95 : 0),
    y: best.y + best.vy * 0.35,
  };
}

function updateHuman(state, input, dt) {
  const ball = state.ball;
  // Auto-switch: steer the Harbour outfielder nearest the ball.
  if (ball.ownerId < 0 || state.players[ball.ownerId].team !== TEAM_HARBOUR) {
    const near = nearestOutfielder(state, TEAM_HARBOUR, ball.x, ball.y);
    if (near) state.controlledId = near.id;
  } else {
    state.controlledId = ball.ownerId;
  }
  const me = state.players[state.controlledId];
  const mv = input.moveVector();
  const sprinting = input.sprinting() && me.stamina > 0.05;
  const speed = currentSpeed(me, sprinting);
  me.vx = mv.x * speed;
  me.vy = mv.y * speed;
  if (mv.x !== 0 || mv.y !== 0) me.facing = Math.atan2(mv.y, mv.x);
  me.x += me.vx * dt;
  me.y += me.vy * dt;
  me.x = Math.max(PITCH.x + 12, Math.min(PITCH.x + PITCH.w - 12, me.x));
  me.y = Math.max(PITCH.y + 12, Math.min(PITCH.y + PITCH.h - 12, me.y));
  if (sprinting && (mv.x !== 0 || mv.y !== 0)) me.stamina = Math.max(0, me.stamina - dt * 0.2);
  else me.stamina = Math.min(1, me.stamina + dt * 0.06);
  me.kickCooldown = Math.max(0, me.kickCooldown - dt);
  me.tackleCooldown = Math.max(0, me.tackleCooldown - dt);

  const iHaveBall = ball.ownerId === me.id;
  if (iHaveBall) {
    // Charge a pass with Space/J, a shot with L; release to strike.
    if (input.passHeld() && state.charge.kind !== 'shot') {
      state.charge.kind = 'pass';
      state.charge.power = Math.min(1, state.charge.power + dt * 1.7);
    } else if (state.charge.kind === 'pass') {
      const target = bestPassTarget(state, me, aimPoint(state, input, me), false);
      if (target) state.passBall(me, target.x, target.y, 0.25 + state.charge.power * 0.75, 'pass', target.player.id);
      state.charge = { kind: null, power: 0 };
    }
    if (input.shootHeld() && state.charge.kind !== 'pass') {
      state.charge.kind = 'shot';
      state.charge.power = Math.min(1, state.charge.power + dt * 1.5);
    } else if (state.charge.kind === 'shot') {
      const aim = aimPoint(state, input, me);
      const goalX = PITCH.x + PITCH.w;
      const goalY = PITCH.y + PITCH.h / 2;
      const tx = input.aimWithMouse ? aim.x : goalX;
      const ty = input.aimWithMouse ? aim.y : goalY + Math.sin(me.facing) * 46;
      state.shootBall(me, tx, ty, 0.3 + state.charge.power * 0.7);
      state.charge = { kind: null, power: 0 };
    }
    if (input.throughPressed()) {
      const target = bestPassTarget(state, me, aimPoint(state, input, me), true);
      if (target) state.passBall(me, target.x, target.y, 0.85, 'through', target.player.id);
    }
  } else {
    state.charge = { kind: null, power: 0 };
    // Tackle: a short lunge that wins the ball if it connects.
    if (input.tacklePressed() && me.tackleCooldown <= 0) {
      me.tackleCooldown = 0.9;
      me.x += Math.cos(me.facing) * 14;
      me.y += Math.sin(me.facing) * 14;
      const carrier = ball.ownerId >= 0 ? state.players[ball.ownerId] : null;
      if (carrier && carrier.team !== TEAM_HARBOUR) {
        const d = Math.hypot(me.x - carrier.x, me.y - carrier.y);
        if (d < 30) {
          ball.ownerId = me.id;
          ball.lastTouchTeam = TEAM_HARBOUR;
          ball.shotByTeam = -1;
          state.audio?.tackle();
          state.banner = { text: 'WON IT BACK!', sub: '', ttl: 0.7 };
        }
      }
    }
  }
}

export function updateMatch(state, input, dt) {
  state.t += dt;
  if (state.banner) {
    state.banner.ttl -= dt;
    if (state.banner.ttl <= 0) state.banner = null;
  }
  state.excitement = Math.max(0, state.excitement - dt * 0.35);
  if (state.frozen) return;

  if (state.phase === 'title' || state.phase === 'fulltime') return;

  if (state.phase === 'kickoff') {
    state.kickoffTimer -= dt;
    if (state.kickoffTimer <= 0) {
      state.phase = 'play';
      state.audio?.whistle(false);
    }
    return;
  }

  if (state.phase === 'goal') {
    state.goalTimer -= dt;
    // Let the scored ball settle in the net while the crowd celebrates.
    updateBall(state, dt);
    if (state.goalTimer <= 0) {
      resetPositions(state, state.pendingKickoffTeam ?? 1);
      state.phase = 'kickoff';
      state.kickoffTimer = 0.9;
    }
    return;
  }

  // Play: the clock runs, and full time ends the match wherever the ball is.
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.phase = 'fulltime';
    state.audio?.whistle(true);
    return;
  }

  updateHuman(state, input, dt);
  updateTeamAI(state, dt);
  for (const p of state.players) {
    if (p.role === 'GK') updateGoalkeeper(state, p, dt);
  }
  const event = updateBall(state, dt);
  collectLooseBall(state);
  if (event === 'goal-left') goalScored(state, 1);
  else if (event === 'goal-right') goalScored(state, 0);
  else if (event === 'out') restartOutOfBounds(state);
}
