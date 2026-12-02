// Ember Wisp — the frame loop. It owns the screen (title, play, pause, game
// over), the clock, the best score, and the ?shot= scenes the screenshots are
// taken from; the rules live in world.js and the drawing in render.js.
import { FIELD, STEP } from './config.js';
import { createInput, clearPresses } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, resetWorld, stepWorld, EVENT_COLLECT, EVENT_HIT, EVENT_OVER, EVENT_WAVE } from './world.js';
import { drawGame, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const context = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const audio = createAudio();
const input = createInput(canvas);
const world = createWorld((Date.now() % 2147483647) || 1);

let screen = SCREEN_TITLE;
let best = 0;
let lastTime = 0;
let accumulator = 0;

function resize() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}

function announce(text) {
  if (status) status.textContent = text;
}

function startGame() {
  resetWorld(world, (Date.now() % 2147483647) || 1);
  screen = SCREEN_PLAY;
  audio.unlock();
  announce('Playing. Collect sparks, dodge the glooms.');
}

function frame(now) {
  requestAnimationFrame(frame);
  if (!lastTime) lastTime = now;
  let dt = (now - lastTime) / 1000;
  lastTime = now;
  if (dt > 0.25) dt = 0.25;

  if (input.mutePressed) {
    const muted = audio.toggleMute();
    announce(muted ? 'Sound off.' : 'Sound on.');
  }

  if (screen === SCREEN_TITLE) {
    if (input.startPressed || input.mouseDown) startGame();
  } else if (screen === SCREEN_PLAY) {
    if (input.pausePressed) {
      screen = SCREEN_PAUSE;
      announce('Paused.');
    } else {
      accumulator += dt;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const result = stepWorld(world, STEP, input);
        if (result.collect) audio.collect(result.collect.combo, result.collect.sun);
        if (result.events & EVENT_HIT) {
          audio.hit();
          announce(`A gloom caught Pip. ${world.state.lives} lanterns left.`);
        }
        if (result.events & EVENT_WAVE) audio.wave();
        if (result.events & EVENT_OVER) {
          screen = SCREEN_OVER;
          best = Math.max(best, world.state.score);
          audio.over();
          announce(`Game over. Final score ${world.state.score}.`);
        }
      }
    }
  } else if (screen === SCREEN_PAUSE) {
    if (input.pausePressed) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (input.restartPressed) startGame();
  } else if (screen === SCREEN_OVER) {
    if (input.restartPressed || input.mouseDown) startGame();
  }
  clearPresses(input);
  drawGame(context, world.state, screen, best);
}

if (shotName) {
  // A screenshot scene: stage the world, draw one frame, and stop. The
  // scene plays the real rules forward, so the frame is a real game.
  resize();
  const staged = stageShot(shotName, world);
  drawGame(context, world.state, staged.screen, staged.best);
  // A handle for automated checks: the staged state and screen.
  window.__emberWisp = { state: world.state, screen: staged.screen };
  document.title = `Ember Wisp — shot ${shotName}`;
} else {
  resize();
  window.addEventListener('resize', resize);
  drawGame(context, world.state, screen, best);
  requestAnimationFrame(frame);
}
