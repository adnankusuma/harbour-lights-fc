// Harbour Lights FC — team intelligence: teammates make runs into space, opponents
// press the ball carrier and mark the spare man. Shaping a move beats ball-chasing:
// support players offer passing lanes instead of crowding the ball.

import { PITCH } from './pitch.js';
import { homeSpot, currentSpeed } from './players.js';

function clampToPitch(p, margin = 14) {
  p.x = Math.max(PITCH.x + margin, Math.min(PITCH.x + PITCH.w - margin, p.x));
  p.y = Math.max(PITCH.y + margin, Math.min(PITCH.y + PITCH.h - margin, p.y));
}

function steerTo(player, tx, ty, dt, sprinting) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const d = Math.hypot(dx, dy);
  const speed = currentSpeed(player, sprinting);
  if (d < 4) {
    player.vx *= 0.6;
    player.vy *= 0.6;
  } else {
    const arrive = Math.min(1, d / 60);
    player.vx = (dx / d) * speed * arrive;
    player.vy = (dy / d) * speed * arrive;
    player.facing = Math.atan2(dy, dx);
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  if (sprinting && d > 30) player.stamina = Math.max(0, player.stamina - dt * 0.16);
  else player.stamina = Math.min(1, player.stamina + dt * 0.05);
  clampToPitch(player);
}

// Where a player wants to be when their team does not have the ball: home, shifted
// toward the ball so the team stays compact instead of stretched.
function defensiveSpot(state, player) {
  const home = homeSpot(player, PITCH);
  const ball = state.ball;
  const shiftX = (ball.x - home.x) * 0.22;
  const shiftY = (ball.y - home.y) * 0.16;
  return { x: home.x + shiftX, y: home.y + shiftY };
}

// Where a player wants to be in possession: pushed up, spread wide, offering a lane.
function attackingSpot(state, player) {
  const home = homeSpot(player, PITCH);
  const dir = player.team === 0 ? 1 : -1;
  const ball = state.ball;
  const push = player.role === 'FW' ? 150 : player.role === 'MF' ? 95 : 40;
  const wide = player.homeFy < 0.5 ? -46 : 46;
  return {
    x: home.x + dir * push + (ball.x - home.x) * 0.1,
    y: home.y + (player.role === 'DF' ? 0 : wide),
  };
}

export function nearestOutfielder(state, team, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of state.players) {
    if (p.team !== team || p.role === 'GK') continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

// Opponent AI (and Harbour teammates the human is not steering).
export function updateTeamAI(state, dt) {
  const ball = state.ball;
  const owner = ball.ownerId >= 0 ? state.players[ball.ownerId] : null;
  const possessionTeam = owner ? owner.team : ball.lastTouchTeam;

  for (const p of state.players) {
    if (p.role === 'GK') continue; // keepers run their own logic
    if (p.id === state.controlledId && state.phase === 'play') continue; // human steers
    p.kickCooldown = Math.max(0, p.kickCooldown - dt);
    p.tackleCooldown = Math.max(0, p.tackleCooldown - dt);

    const hasBall = owner && owner.id === p.id;
    const teamHasBall = possessionTeam === p.team;

    if (hasBall) {
      updateCarrierAI(state, p, dt);
      continue;
    }

    if (ball.ownerId < 0 && ball.intendedReceiverId === p.id) {
      // Run onto the pass that was played for you.
      steerTo(p, ball.x + ball.vx * 0.18, ball.y + ball.vy * 0.18, dt, true);
      continue;
    }

    if (!teamHasBall) {
      // Pressing: the nearest two chase the carrier; the rest hold shape and mark.
      const presser = nearestOutfielder(state, p.team, ball.x, ball.y);
      const isPresser = presser && presser.id === p.id;
      if (isPresser && owner) {
        steerTo(p, owner.x + owner.vx * 0.12, owner.y + owner.vy * 0.12, dt, true);
        maybeTackle(state, p, owner);
      } else if (isPresser && !owner) {
        steerTo(p, ball.x, ball.y, dt, true);
      } else {
        const spot = defensiveSpot(state, p);
        steerTo(p, spot.x, spot.y, dt, false);
      }
    } else {
      const spot = attackingSpot(state, p);
      steerTo(p, spot.x, spot.y, dt, false);
    }
  }
}

function maybeTackle(state, tackler, carrier) {
  const d = Math.hypot(tackler.x - carrier.x, tackler.y - carrier.y);
  if (d < 26 && tackler.tackleCooldown <= 0 && carrier.kickCooldown <= 0) {
    tackler.tackleCooldown = 1.1;
    // A clean tackle wins the ball; a mistimed one only slows the carrier.
    if (Math.random() < 0.62) {
      state.ball.ownerId = tackler.id;
      state.ball.lastTouchTeam = tackler.team;
      state.ball.shotByTeam = -1;
      carrier.stamina = Math.max(0, carrier.stamina - 0.08);
      state.audio?.tackle();
    } else {
      carrier.vx *= 0.45;
      carrier.vy *= 0.45;
    }
  }
}

// The AI ball carrier dribbles into space, passes when pressed, shoots in range.
function updateCarrierAI(state, p, dt) {
  const ball = state.ball;
  const goalX = p.team === 0 ? PITCH.x + PITCH.w : PITCH.x;
  const goalY = PITCH.y + PITCH.h / 2;
  const distToGoal = Math.hypot(goalX - p.x, goalY - p.y);
  const presser = nearestOutfielder(state, 1 - p.team, p.x, p.y);
  const pressDist = presser ? Math.hypot(presser.x - p.x, presser.y - p.y) : 999;

  p.aiThink = (p.aiThink ?? 0) - dt;
  if (p.aiThink <= 0) {
    p.aiThink = 0.35 + Math.random() * 0.3;
    if (distToGoal < 270 && p.kickCooldown <= 0) {
      const aimY = goalY + (Math.random() < 0.5 ? -38 : 38) + (Math.random() - 0.5) * 22;
      state.shootBall(p, goalX, aimY, 0.55 + Math.random() * 0.4);
      return;
    }
    if (pressDist < 95 && p.kickCooldown <= 0) {
      const mates = state.players.filter((m) => m.team === p.team && m.id !== p.id && m.role !== 'GK');
      mates.sort((a, b) => Math.hypot(b.x - goalX, b.y - goalY) - Math.hypot(a.x - goalX, a.y - goalY));
      const target = mates[0];
      const through = Math.random() < 0.35;
      const leadX = through ? target.x + (p.team === 0 ? 90 : -90) : target.x + target.vx * 0.35;
      state.passBall(p, leadX, target.y + target.vy * 0.35, through ? 0.8 : 0.55, through ? 'through' : 'pass', target.id);
      return;
    }
  }
  // Dribble toward goal, veering away from the nearest presser.
  let tx = goalX;
  let ty = goalY + Math.sin(state.t * 1.3 + p.id) * 60;
  if (presser && pressDist < 120) {
    tx += (p.x - presser.x) * 0.8;
    ty += (p.y - presser.y) * 1.1;
  }
  steerTo(p, tx, ty, dt, pressDist < 140);
  void ball;
}
