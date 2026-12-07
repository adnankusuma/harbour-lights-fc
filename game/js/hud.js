// Harbour Lights FC — the heads-up display: scoreboard and clock, power bar while a
// pass or shot charges, the GOAL banner, and the title and full-time cards.

import { VIEW_W, VIEW_H } from './pitch.js';
import { TEAM_SHORT } from './players.js';

export function formatClock(secondsLeft) {
  const s = Math.max(0, Math.ceil(secondsLeft));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawScoreboard(ctx, state) {
  const w = 548;
  const h = 52;
  const x = VIEW_W / 2 - w / 2;
  const y = 6;
  ctx.save();
  ctx.fillStyle = 'rgba(6,18,28,0.88)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Team colour chips.
  ctx.fillStyle = '#0e7c86';
  roundRect(ctx, x + 10, y + 12, 26, 28, 6); ctx.fill();
  ctx.fillStyle = '#b33a26';
  roundRect(ctx, x + w - 36, y + 12, 26, 28, 6); ctx.fill();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#eaf6f6';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(TEAM_SHORT[0], x + 44, y + h / 2 + 1);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffe9d6';
  ctx.fillText(TEAM_SHORT[1], x + w - 44, y + h / 2 + 1);
  // Score and clock in the middle, large enough to read on the cover.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(state.score[0] + ' — ' + state.score[1], VIEW_W / 2 - 42, y + h / 2 + 1);
  ctx.fillStyle = state.timeLeft <= 10 && state.phase === 'play' ? '#ffb340' : '#ffd23f';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(formatClock(state.timeLeft), VIEW_W / 2 + 64, y + h / 2 + 1);
  ctx.restore();
}

export function drawPowerBar(ctx, state) {
  if (!state.charge.kind) return;
  const w = 280;
  const x = VIEW_W / 2 - w / 2;
  const y = VIEW_H - 148;
  ctx.save();
  ctx.fillStyle = 'rgba(6,18,28,0.85)';
  roundRect(ctx, x - 8, y - 24, w + 16, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.charge.kind === 'shot' ? 'SHOT POWER' : 'PASS POWER', VIEW_W / 2, y - 11);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(x, y, w, 12);
  const p = state.charge.power;
  ctx.fillStyle = p > 0.85 ? '#ff5d47' : p > 0.5 ? '#ffb340' : '#7ee787';
  ctx.fillRect(x, y, w * p, 12);
  ctx.restore();
}

export function drawBanner(ctx, state) {
  if (!state.banner || state.banner.ttl <= 0) return;
  const { text, sub } = state.banner;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const isGoal = text.startsWith('GOAL');
  ctx.font = 'bold ' + (isGoal ? 92 : 44) + 'px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  const y = 330;
  ctx.strokeText(text, VIEW_W / 2, y);
  ctx.fillStyle = isGoal ? '#ffd23f' : '#ffffff';
  ctx.fillText(text, VIEW_W / 2, y);
  if (sub) {
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(sub, VIEW_W / 2, y + (isGoal ? 62 : 42));
    ctx.fillStyle = '#eaf6f6';
    ctx.fillText(sub, VIEW_W / 2, y + (isGoal ? 62 : 42));
  }
  ctx.restore();
}

export function drawControlsHint(ctx, state) {
  if (state.phase !== 'play') return;
  ctx.save();
  ctx.fillStyle = 'rgba(6,18,28,0.72)';
  roundRect(ctx, 14, VIEW_H - 44, 560, 32, 8);
  ctx.fill();
  ctx.fillStyle = '#d7ecec';
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Move WASD · Pass hold Space · Through K · Shoot hold L · Sprint Shift · Tackle Space', 26, VIEW_H - 27);
  ctx.restore();
}

function drawButton(ctx, x, y, w, h, label, hovered) {
  ctx.save();
  ctx.fillStyle = hovered ? '#19b3c0' : '#0e7c86';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
}

export function titleButtonRect() {
  return { x: VIEW_W / 2 - 130, y: 520, w: 260, h: 58 };
}
export function rematchButtonRect() {
  return { x: VIEW_W / 2 - 130, y: 520, w: 260, h: 58 };
}

export function drawTitle(ctx, state, mouse) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,12,20,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('FIVE-A-SIDE UNDER THE FLOODLIGHTS', VIEW_W / 2, 196);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.strokeText('HARBOUR LIGHTS FC', VIEW_W / 2, 262);
  ctx.fillText('HARBOUR LIGHTS FC', VIEW_W / 2, 262);
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillStyle = '#9fd8dc';
  ctx.fillText('Harbour Lights  vs  Foundry Rovers', VIEW_W / 2, 326);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#eaf6f6';
  const lines = [
    'Two-minute match. Shape a move: pass, through-pass, then shoot.',
    'Move WASD / arrows · Hold Space to charge a pass · K through-pass',
    'Hold L to charge a shot · Shift sprint (watch stamina) · Space to tackle',
    'Mouse aims your pass or shot. The gold ring is the player you steer.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 386 + i * 32));
  const b = titleButtonRect();
  const hovered = mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h;
  drawButton(ctx, b.x, b.y, b.w, b.h, 'KICK OFF', hovered);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#b9d6d6';
  ctx.fillText('or press Enter', VIEW_W / 2, b.y + b.h + 24);
  ctx.restore();
  void state;
}

export function drawFulltime(ctx, state, mouse) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,12,20,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 560;
  const h = 300;
  const x = VIEW_W / 2 - w / 2;
  const y = 190;
  ctx.fillStyle = 'rgba(8,24,38,0.94)';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('FULL TIME', VIEW_W / 2, y + 44);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(state.score[0] + ' — ' + state.score[1], VIEW_W / 2, y + 112);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#9fd8dc';
  ctx.fillText('Harbour Lights        Foundry Rovers', VIEW_W / 2, y + 160);
  const verdict = state.score[0] > state.score[1]
    ? 'Harbour Lights win the derby!'
    : state.score[0] < state.score[1]
      ? 'Foundry Rovers take it this time.'
      : 'Honours even at the harbour.';
  ctx.fillStyle = '#eaf6f6';
  ctx.font = '21px system-ui, sans-serif';
  ctx.fillText(verdict, VIEW_W / 2, y + 202);
  if (state.scorers.length) {
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#b9d6d6';
    ctx.fillText('Goals: ' + state.scorers.join(' · '), VIEW_W / 2, y + 236);
  }
  const b = rematchButtonRect();
  const hovered = mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h;
  drawButton(ctx, b.x, b.y, b.w, b.h, 'REMATCH', hovered);
  ctx.restore();
}
