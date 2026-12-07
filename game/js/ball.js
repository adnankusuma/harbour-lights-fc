// Harbour Lights FC — ball physics: friction on the grass, passes that travel to a
// led target, shots that rise off the turf, and post rebounds that clang.

import { PITCH, GOAL_DEPTH, goalMouthY } from './pitch.js';

export const BALL_R = 9;

export function makeBall() {
  return {
    x: PITCH.x + PITCH.w / 2,
    y: PITCH.y + PITCH.h / 2,
    vx: 0,
    vy: 0,
    z: 0, // height above the turf: shots rise, passes stay low
    vz: 0,
    ownerId: -1,
    lastTouchTeam: 0,
    intendedReceiverId: -1,
    shotByTeam: -1,
    spin: 0,
  };
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

// Strike the ball toward a point. Passes lead the receiver; shots gain height with power.
export function kickBall(state, fromPlayer, tx, ty, power, kind) {
  const ball = state.ball;
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const dist = Math.max(1, Math.hypot(dx, dy));
  const speed = kind === 'shot' ? 520 + power * 560 : 300 + power * 330;
  ball.vx = (dx / dist) * speed;
  ball.vy = (dy / dist) * speed;
  ball.vz = kind === 'shot' ? power * 210 : kind === 'through' ? 26 : 8;
  ball.ownerId = -1;
  ball.lastTouchTeam = fromPlayer.team;
  ball.shotByTeam = kind === 'shot' ? fromPlayer.team : -1;
  fromPlayer.facing = Math.atan2(dy, dx);
  fromPlayer.kickCooldown = 0.22;
  state.audio?.kick(kind === 'shot' ? 1 : 0.55);
}

// Returns 'goal-left' | 'goal-right' | 'out' | null for the match state machine.
export function updateBall(state, dt) {
  const ball = state.ball;
  if (ball.ownerId >= 0) {
    const owner = state.players[ball.ownerId];
    // Dribbling: the ball sits a touch ahead of the owner's boots.
    const lead = 17;
    ball.x = owner.x + Math.cos(owner.facing) * lead;
    ball.y = owner.y + Math.sin(owner.facing) * lead;
    ball.vx = owner.vx;
    ball.vy = owner.vy;
    ball.z = 0;
    ball.vz = 0;
    return null;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  ball.vz -= 520 * dt;
  if (ball.z <= 0) {
    ball.z = 0;
    ball.vz = Math.abs(ball.vz) > 90 ? -ball.vz * 0.38 : 0;
  }
  // Rolling friction: a struck ball eases to a stop instead of sliding forever.
  const friction = ball.z > 2 ? 0.55 : 1.9;
  const damp = Math.max(0, 1 - friction * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  ball.spin += ballSpeed(ball) * dt * 0.05;

  const { top, bottom } = goalMouthY();
  const inMouth = ball.y > top && ball.y < bottom && ball.z < 46;

  // Posts: a ball striking either post rebounds with a clang.
  for (const side of [-1, 1]) {
    const xEdge = side < 0 ? PITCH.x : PITCH.x + PITCH.w;
    for (const py of [top, bottom]) {
      const d = Math.hypot(ball.x - xEdge, ball.y - py);
      if (d < BALL_R + 5 && ball.z < 50) {
        const nx = (ball.x - xEdge) / Math.max(1, d);
        const ny = (ball.y - py) / Math.max(1, d);
        const dot = ball.vx * nx + ball.vy * ny;
        ball.vx = (ball.vx - 2 * dot * nx) * 0.72;
        ball.vy = (ball.vy - 2 * dot * ny) * 0.72;
        ball.x = xEdge + nx * (BALL_R + 6);
        ball.y = py + ny * (BALL_R + 6);
        state.audio?.postClang();
        state.banner = { text: 'OFF THE POST!', sub: '', ttl: 0.9 };
      }
    }
  }

  // Goals: crossing the line inside the mouth, under the bar.
  if (inMouth && ball.x < PITCH.x - 2) return 'goal-left';
  if (inMouth && ball.x > PITCH.x + PITCH.w + 2) return 'goal-right';
  // Net stops a scored ball from travelling on.
  if (inMouth && (ball.x < PITCH.x - GOAL_DEPTH + 8 || ball.x > PITCH.x + PITCH.w + GOAL_DEPTH - 8)) {
    ball.vx *= 0.2;
    ball.vy *= 0.2;
  }

  // Out of play: past a touchline, or past a goal line outside the mouth.
  if (ball.y < PITCH.y - 6 || ball.y > PITCH.y + PITCH.h + 6) return 'out';
  if (!inMouth && (ball.x < PITCH.x - 8 || ball.x > PITCH.x + PITCH.w + 8)) return 'out';
  return null;
}

export function drawBall(ctx, ball, time) {
  const lift = Math.min(30, ball.z * 0.5);
  const scale = 1 + lift * 0.012;
  // Shadow stays on the turf and separates as the shot rises.
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x + lift * 0.5, ball.y + 7, BALL_R * scale, BALL_R * 0.45 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(ball.x, ball.y - lift);
  // Motion trail so the ball reads at speed.
  const speed = ballSpeed(ball);
  if (speed > 260 && ball.ownerId < 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-ball.vx * 0.045, -ball.vy * 0.045);
    ctx.lineTo(0, 0);
    ctx.stroke();
  }
  ctx.rotate(ball.spin);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, BALL_R * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // Dark patches: the classic ball pattern, drawn in code.
  ctx.fillStyle = '#1c2430';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * BALL_R * 0.55 * scale, Math.sin(a) * BALL_R * 0.55 * scale, 2.6 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 2.8 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  void time;
}
