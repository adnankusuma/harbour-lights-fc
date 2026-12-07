// Harbour Lights FC — the player model: two 5-a-side squads, their kits and how each
// footballer is drawn. Harbour Lights wear teal with a white sash; Foundry Rovers wear
// rust red with a black sash, so the teams read apart even shrunk to thumbnail size.

export const TEAM_HARBOUR = 0;
export const TEAM_FOUNDRY = 1;

export const TEAM_NAMES = ['Harbour Lights', 'Foundry Rovers'];
export const TEAM_SHORT = ['HARBOUR', 'FOUNDRY'];

// Original squad names: the scorer line in the GOAL banner comes from here.
const HARBOUR_NAMES = ['T. Alder', 'M. Quay', 'J. Lantern', 'R. Beacon', 'S. Mariner'];
const FOUNDRY_NAMES = ['B. Furnace', 'K. Anvil', 'D. Ember', 'H. Rivet', 'C. Kiln'];

// Formation spots as fractions of the pitch (x from the team's own goal, y across it).
const FORMATION = [
  { role: 'GK', fx: 0.045, fy: 0.5, speed: 215 },
  { role: 'DF', fx: 0.24, fy: 0.34, speed: 238 },
  { role: 'MF', fx: 0.41, fy: 0.65, speed: 252 },
  { role: 'MF', fx: 0.41, fy: 0.26, speed: 252 },
  { role: 'FW', fx: 0.62, fy: 0.5, speed: 268 },
];

export function makePlayers(pitch) {
  const players = [];
  for (let team = 0; team < 2; team++) {
    const names = team === TEAM_HARBOUR ? HARBOUR_NAMES : FOUNDRY_NAMES;
    FORMATION.forEach((spot, i) => {
      const fx = team === TEAM_HARBOUR ? spot.fx : 1 - spot.fx;
      players.push({
        id: team * 5 + i,
        team,
        role: spot.role,
        name: names[i],
        number: i + 1,
        homeFx: fx,
        homeFy: spot.fy,
        x: pitch.x + fx * pitch.w,
        y: pitch.y + spot.fy * pitch.h,
        vx: 0,
        vy: 0,
        facing: team === TEAM_HARBOUR ? 0 : Math.PI,
        baseSpeed: spot.speed,
        stamina: 1,
        kickCooldown: 0,
        tackleCooldown: 0,
        diveTimer: 0,
        diveDir: 0,
        runPhase: Math.random() * Math.PI * 2,
      });
    });
  }
  return players;
}

export function homeSpot(player, pitch) {
  return {
    x: pitch.x + player.homeFx * pitch.w,
    y: pitch.y + player.homeFy * pitch.h,
  };
}

// Stamina prices speed: a tired footballer is visibly slower, so sprinting is a choice.
export function currentSpeed(player, sprinting) {
  const tired = 0.72 + 0.28 * player.stamina;
  return player.baseSpeed * tired * (sprinting ? 1.42 : 1);
}

function drawKit(ctx, player, r) {
  const harbour = player.team === TEAM_HARBOUR;
  // Shirt disc with a bold sash stripe: the fastest way to read a team at small size.
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = harbour ? '#0e7c86' : '#b33a26';
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.fillStyle = harbour ? '#f4fbfb' : '#1d1d22';
  ctx.save();
  ctx.rotate(0.6);
  ctx.fillRect(-r * 0.32, -r * 1.4, r * 0.64, r * 2.8);
  ctx.restore();
  // Shorts band at the bottom of the disc.
  ctx.fillStyle = harbour ? '#0a2e3a' : '#f0e6da';
  ctx.fillRect(-r, r * 0.55, r * 2, r * 0.5);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawPlayer(ctx, player, isControlled, time) {
  const r = 15;
  const moving = Math.hypot(player.vx, player.vy) > 12;
  if (moving) player.runPhase += 0.28;
  const bob = moving ? Math.sin(player.runPhase) * 1.4 : 0;

  // Soft contact shadow, stretched a little by the floodlights.
  ctx.save();
  ctx.translate(player.x + 3, player.y + 13);
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Controlled marker: a gold ring plus a direction chevron, readable at any size.
  if (isControlled) {
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 11, 19, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(player.facing);
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.lineTo(16, -6);
    ctx.lineTo(16, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(player.x, player.y + bob * 0.4);
  // Goalkeeper dive: the whole body tips toward the ball.
  if (player.diveTimer > 0) ctx.rotate(player.diveDir * 0.85);
  // Boots: two dark ticks swinging with the run cycle.
  ctx.fillStyle = '#15181d';
  const swing = moving ? Math.sin(player.runPhase) * 5 : 0;
  ctx.beginPath();
  ctx.ellipse(-6 + swing * 0.4, 12, 4.5, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(6 - swing * 0.4, 12, 4.5, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  drawKit(ctx, player, r);
  // Head.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(0, -3, 6.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = player.team === TEAM_HARBOUR ? '#123a44' : '#2a1a12';
  ctx.beginPath();
  ctx.arc(0, -5.4, 5.6, Math.PI, Math.PI * 2);
  ctx.fill();
  // Shirt number, small but crisp.
  ctx.fillStyle = player.team === TEAM_HARBOUR ? '#07303c' : '#ffe9d6';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), 0, 5.5);
  ctx.restore();

  // A thin stamina arc over the controlled player only, so the HUD stays clean.
  if (isControlled) {
    ctx.save();
    ctx.translate(player.x, player.y - 26);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(-16, -3, 32, 6);
    ctx.fillStyle = player.stamina > 0.35 ? '#7ee787' : '#ffb340';
    ctx.fillRect(-15, -2, 30 * player.stamina, 4);
    ctx.restore();
  }
  void time;
}
