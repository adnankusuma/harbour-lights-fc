// Harbour Lights FC — boot and game loop: wires the pitch, players, ball, match
// state machine and HUD together, and routes title/full-time clicks to kickoff.

import { drawPitch, updateAndDrawConfetti, VIEW_W, VIEW_H } from './pitch.js';
import { drawPlayer } from './players.js';
import { drawBall } from './ball.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createMatch, updateMatch, startMatch } from './match.js';
import {
  drawScoreboard, drawPowerBar, drawBanner, drawControlsHint,
  drawTitle, drawFulltime, titleButtonRect, rematchButtonRect,
} from './hud.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const input = createInput(canvas);
const audio = createAudio();
const state = createMatch(audio);

// Screenshot states: ?shot=cover|attack|goal|fulltime freezes one exact scene.
const shotName = new URLSearchParams(location.search).get('shot');
const inShotMode = shotName ? applyShot(state, shotName) : false;

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function handleMenuClicks() {
  if (inShotMode) return;
  if (state.phase === 'title') {
    if (input.confirmPressed() || (input.clicked && inside(titleButtonRect(), input.mouseX, input.mouseY))) {
      audio.unlock();
      startMatch(state);
      announce('Kick off. Harbour Lights against Foundry Rovers.');
    }
  } else if (state.phase === 'fulltime') {
    if (input.confirmPressed() || (input.clicked && inside(rematchButtonRect(), input.mouseX, input.mouseY))) {
      audio.unlock();
      startMatch(state);
      announce('Rematch kicked off.');
    }
  }
  if (state.phase === 'play' && state.banner && state.banner.text.startsWith('GOAL')) {
    announce('Goal. Harbour ' + state.score[0] + ', Foundry ' + state.score[1] + '.');
  }
}

function render(dt) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawPitch(ctx, state.t, state.excitement);
  // Players sorted by depth so nearer footballers overlap farther ones.
  const ordered = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of ordered) {
    drawPlayer(ctx, p, p.id === state.controlledId && state.phase !== 'title', state.t);
  }
  drawBall(ctx, state.ball, state.t);
  updateAndDrawConfetti(ctx, state, state.frozen ? 0 : dt);
  drawScoreboard(ctx, state);
  drawPowerBar(ctx, state);
  drawBanner(ctx, state);
  drawControlsHint(ctx, state);
  const mouse = { x: input.mouseX, y: input.mouseY };
  if (state.phase === 'title') drawTitle(ctx, state, mouse);
  if (state.phase === 'fulltime') drawFulltime(ctx, state, mouse);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleMenuClicks();
  updateMatch(state, input, dt);
  render(dt);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
