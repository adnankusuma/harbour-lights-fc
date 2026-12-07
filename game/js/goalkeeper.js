// Harbour Lights FC — goalkeeper behaviour: shuffling along the line to stay set,
// stepping out to narrow the angle, and diving at shots that beat the defence.

import { PITCH, goalMouthY } from './pitch.js';
import { ballSpeed } from './ball.js';

export function updateGoalkeeper(state, keeper, dt) {
  const ball = state.ball;
  const { top, bottom, cy } = goalMouthY();
  const ownGoalX = keeper.team === 0 ? PITCH.x : PITCH.x + PITCH.w;
  const outDir = keeper.team === 0 ? 1 : -1;
  const ballDist = Math.hypot(ball.x - keeper.x, ball.y - keeper.y);

  // Step out as the ball approaches: the closer the danger, the narrower the angle.
  const danger = Math.max(0, 1 - Math.abs(ball.x - ownGoalX) / (PITCH.w * 0.55));
  const targetX = ownGoalX + outDir * (16 + danger * 46);
  const targetY = Math.max(top + 10, Math.min(bottom - 10, cy + (ball.y - cy) * 0.62));

  // Dive at a shot heading for the goal: a committed lunge along the line.
  const shotComing = ball.shotByTeam >= 0 && ball.shotByTeam !== keeper.team && ball.ownerId < 0;
  const headingIn = keeper.team === 0 ? ball.vx < -60 : ball.vx > 60;
  if (shotComing && headingIn && ballDist < 210 && keeper.diveTimer <= 0) {
    keeper.diveTimer = 0.42;
    keeper.diveDir = ball.y >= keeper.y ? 1 : -1;
    keeper.vy = keeper.diveDir * 430;
    keeper.vx = outDir * 60;
  }

  if (keeper.diveTimer > 0) {
    keeper.diveTimer -= dt;
    keeper.x += keeper.vx * dt;
    keeper.y += keeper.vy * dt;
    keeper.vy *= Math.max(0, 1 - 5 * dt);
  } else {
    const dx = targetX - keeper.x;
    const dy = targetY - keeper.y;
    const d = Math.hypot(dx, dy);
    const speed = 235;
    if (d > 2) {
      keeper.vx = (dx / d) * Math.min(speed, d * 6);
      keeper.vy = (dy / d) * Math.min(speed, d * 6);
    } else {
      keeper.vx = 0;
      keeper.vy = 0;
    }
    keeper.x += keeper.vx * dt;
    keeper.y += keeper.vy * dt;
  }
  keeper.y = Math.max(top - 26, Math.min(bottom + 26, keeper.y));
  keeper.facing = Math.atan2(ball.y - keeper.y, ball.x - keeper.x);

  // Saves and catches: reach grows while diving; a slow ball is held, a fast one parried.
  if (ball.ownerId < 0 && ball.z < 52) {
    const reach = keeper.diveTimer > 0 ? 34 : 24;
    if (ballDist < reach + 9) {
      if (ballSpeed(ball) < 330) {
        ball.ownerId = keeper.id;
        ball.shotByTeam = -1;
        ball.lastTouchTeam = keeper.team;
        state.banner = { text: 'HELD BY THE KEEPER', sub: keeper.name, ttl: 0.8 };
      } else {
        // Parry: push the ball wide and away from goal.
        const away = keeper.team === 0 ? 1 : -1;
        ball.vx = away * (260 + Math.random() * 120);
        ball.vy = (ball.y >= cy ? 1 : -1) * (220 + Math.random() * 160);
        ball.vz = 60;
        ball.shotByTeam = -1;
        ball.lastTouchTeam = keeper.team;
        state.audio?.kick(0.8);
        state.banner = { text: 'SAVED!', sub: keeper.name + ' tips it away', ttl: 0.9 };
      }
      keeper.kickCooldown = 0.3;
    }
  }

  // With the ball held, the keeper looks up and launches a pass to a free teammate.
  if (ball.ownerId === keeper.id) {
    keeper.holdTimer = (keeper.holdTimer ?? 0) + dt;
    if (keeper.holdTimer > 0.85) {
      keeper.holdTimer = 0;
      const mates = state.players.filter((p) => p.team === keeper.team && p.role !== 'GK');
      const target = mates[Math.floor(Math.random() * mates.length)];
      state.passBall(keeper, target.x + target.vx * 0.4, target.y + target.vy * 0.4, 0.75, 'pass', target.id);
    }
  } else {
    keeper.holdTimer = 0;
  }
}
