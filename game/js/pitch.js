// Harbour Lights FC — the ground itself: striped mown grass, full pitch markings,
// both goals with nets, the crowd strip and floodlight glow of a night match.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// The playing rectangle. Goals sit on its left and right edges, centred vertically.
export const PITCH = { x: 96, y: 176, w: 1088, h: 512 };
export const GOAL_MOUTH = 124; // height of the goal opening
export const GOAL_DEPTH = 36;

export function goalMouthY() {
  const cy = PITCH.y + PITCH.h / 2;
  return { top: cy - GOAL_MOUTH / 2, bottom: cy + GOAL_MOUTH / 2, cy };
}

// Deterministic pseudo-random so the crowd is the same crowd every frame.
function seeded(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function drawCrowd(ctx, time, excitement) {
  // Stand band across the top, split into teal (left) and rust (right) ends.
  const standY = 34;
  const standH = 104;
  const grad = ctx.createLinearGradient(0, standY, 0, standY + standH);
  grad.addColorStop(0, '#1b2f42');
  grad.addColorStop(1, '#101e2c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, standY, VIEW_W, standH);
  // Roof line.
  ctx.fillStyle = '#0a141f';
  ctx.fillRect(0, standY - 8, VIEW_W, 10);

  const bounce = excitement > 0 ? Math.abs(Math.sin(time * 9)) * 4 * excitement : 0;
  for (let row = 0; row < 5; row++) {
    for (let i = 0; i < 96; i++) {
      const n = row * 131 + i * 7;
      const x = 14 + i * 13.2 + seeded(n) * 5;
      const y = standY + 16 + row * 18 + seeded(n + 3) * 4 - (seeded(n + 5) > 0.5 ? bounce : bounce * 0.4);
      const homeEnd = x < VIEW_W / 2;
      const r = seeded(n + 9);
      ctx.fillStyle = homeEnd
        ? (r > 0.72 ? '#e9f6f6' : r > 0.3 ? '#12808d' : '#0a4a56')
        : (r > 0.72 ? '#f3e2d3' : r > 0.3 ? '#a83a26' : '#5e2418');
      ctx.beginPath();
      ctx.arc(x, y, 4.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8b98a';
      ctx.beginPath();
      ctx.arc(x, y - 4.6, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Banners naming the clubs, big enough to read on the cover screenshot.
  ctx.fillStyle = 'rgba(8,20,30,0.82)';
  ctx.fillRect(10, standY + standH - 26, 252, 26);
  ctx.fillRect(VIEW_W - 262, standY + standH - 26, 252, 26);
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#d9f4f4';
  ctx.textAlign = 'left';
  ctx.fillText('HARBOUR LIGHTS', 26, standY + standH - 12);
  ctx.fillStyle = '#ffd9c4';
  ctx.textAlign = 'right';
  ctx.fillText('FOUNDRY ROVERS', VIEW_W - 26, standY + standH - 12);
  // Advertising boards between the stand and the pitch.
  ctx.fillStyle = '#0d2733';
  ctx.fillRect(0, standY + standH, VIEW_W, 26);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const boards = ['QUAYSIDE TEA', 'LANTERN & CO', 'NORTH PIER', 'FOUNDRY ALE', 'TIDE TABLES'];
  boards.forEach((label, i) => {
    ctx.fillStyle = i % 2 ? '#9fd8dc' : '#f2c9a8';
    ctx.fillText(label, 150 + i * 245, standY + standH + 14);
  });
}

function drawGoal(ctx, side) {
  // side: -1 left goal, +1 right goal.
  const { top, bottom } = goalMouthY();
  const xEdge = side < 0 ? PITCH.x : PITCH.x + PITCH.w;
  const xBack = xEdge + side * GOAL_DEPTH;
  const x0 = Math.min(xEdge, xBack);
  // Net: a pale cross-hatch box behind the line.
  ctx.save();
  ctx.fillStyle = 'rgba(240,248,255,0.16)';
  ctx.fillRect(x0, top, GOAL_DEPTH, GOAL_MOUTH);
  ctx.strokeStyle = 'rgba(240,248,255,0.4)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const gx = x0 + (GOAL_DEPTH / 4) * i;
    ctx.beginPath(); ctx.moveTo(gx, top); ctx.lineTo(gx, bottom); ctx.stroke();
  }
  for (let i = 0; i <= 8; i++) {
    const gy = top + (GOAL_MOUTH / 8) * i;
    ctx.beginPath(); ctx.moveTo(x0, gy); ctx.lineTo(x0 + GOAL_DEPTH, gy); ctx.stroke();
  }
  // Posts and bar: thick white, so the target reads instantly.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(xEdge, top); ctx.lineTo(xEdge, bottom);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(xEdge, top, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(xEdge, bottom, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawPitch(ctx, time, excitement) {
  // Night sky and the surround apron.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#0b1c2b');
  sky.addColorStop(0.3, '#0a2a22');
  sky.addColorStop(1, '#071a14');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  drawCrowd(ctx, time, excitement);

  // Floodlight glow pooling on the grass from the four corners.
  for (const [fx, fy] of [[60, 150], [1220, 150], [60, 720], [1220, 720]]) {
    const glow = ctx.createRadialGradient(fx, fy, 10, fx, fy, 430);
    glow.addColorStop(0, 'rgba(255,244,190,0.20)');
    glow.addColorStop(1, 'rgba(255,244,190,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  // Mown stripes: alternating bands across the width of the pitch.
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? '#2e8b3e' : '#37a047';
    ctx.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }
  // A soft vignette so the centre of the pitch feels lit.
  const centre = ctx.createRadialGradient(VIEW_W / 2, PITCH.y + PITCH.h / 2, 80, VIEW_W / 2, PITCH.y + PITCH.h / 2, 760);
  centre.addColorStop(0, 'rgba(255,255,220,0.10)');
  centre.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = centre;
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);

  // Markings.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  ctx.beginPath(); ctx.moveTo(cx, PITCH.y); ctx.lineTo(cx, PITCH.y + PITCH.h); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 74, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
  // Penalty boxes, six-yard boxes, spots and arcs at both ends.
  for (const side of [-1, 1]) {
    const xEdge = side < 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side < 0 ? 1 : -1;
    ctx.strokeRect(side < 0 ? xEdge : xEdge - 150, cy - 150, 150, 300);
    ctx.strokeRect(side < 0 ? xEdge : xEdge - 58, cy - 74, 58, 148);
    ctx.beginPath(); ctx.arc(xEdge + dir * 104, cy, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.arc(xEdge + dir * 104, cy, 62, dir > 0 ? -0.93 : Math.PI - 0.93, dir > 0 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
  }
  // Corner arcs.
  for (const [qx, qy, a0] of [
    [PITCH.x, PITCH.y, 0], [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2],
    [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI], [PITCH.x, PITCH.y + PITCH.h, Math.PI * 1.5],
  ]) {
    ctx.beginPath(); ctx.arc(qx, qy, 16, a0, a0 + Math.PI / 2); ctx.stroke();
  }

  drawGoal(ctx, -1);
  drawGoal(ctx, 1);

  // Near-side boards and a low fence, so the bottom of the frame is ground, not void.
  const boardY = PITCH.y + PITCH.h + 14;
  ctx.fillStyle = '#0d2733';
  ctx.fillRect(0, boardY, VIEW_W, 26);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const nearBoards = ['HARBOUR LIGHTS FC', 'EST. 1911', 'THE QUAYSIDE GROUND', 'COME ON YOU LIGHTS'];
  nearBoards.forEach((label, i) => {
    ctx.fillStyle = i % 2 ? '#f2c9a8' : '#9fd8dc';
    ctx.fillText(label, 170 + i * 310, boardY + 14);
  });
}

// Confetti thrown by the crowd on a goal: simple falling paper, team colours.
export function spawnConfetti(state, team) {
  const colours = team === 0
    ? ['#19b3c0', '#f4fbfb', '#ffd23f', '#7ee787']
    : ['#e4572e', '#f0e6da', '#ffd23f', '#ffb340'];
  for (let i = 0; i < 130; i++) {
    state.confetti.push({
      x: 40 + Math.random() * (VIEW_W - 80),
      y: 60 + Math.random() * 90,
      vx: (Math.random() - 0.5) * 60,
      vy: 60 + Math.random() * 130,
      size: 4 + Math.random() * 5,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 6,
      colour: colours[i % colours.length],
      life: 2.6 + Math.random() * 1.4,
    });
  }
}

export function updateAndDrawConfetti(ctx, state, dt) {
  state.confetti = state.confetti.filter((c) => c.life > 0);
  for (const c of state.confetti) {
    c.life -= dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.rot += c.vr * dt;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.colour;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
}
