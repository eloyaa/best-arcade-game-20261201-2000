// Everything the player sees, drawn on one canvas: the dark field, the
// glowing sparks, the glooms with their red eyes, the wisp and its trail, and
// the HUD — score at the top, lives in the top-left corner, the wave number
// top-right — plus the title, pause and game-over screens.
import { FIELD, HUD_HEIGHT, PLAYER } from './config.js';
import { KIND_SUN } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_PAUSE = 'pause';

function glowCircle(context, x, y, radius, inner, outer) {
  const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(1, outer);
  context.fillStyle = gradient;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
}

function drawSpark(context, spark, time) {
  const pulse = 1 + Math.sin(spark.phase) * 0.12;
  const radius = (spark.kind === KIND_SUN ? 10 : 7) * pulse;
  const fade = Math.min(1, (spark.life - spark.age) / 1.5);
  context.globalAlpha = fade;
  if (spark.kind === KIND_SUN) {
    glowCircle(context, spark.x, spark.y, radius * 4, 'rgba(255, 209, 102, 0.55)', 'rgba(255, 209, 102, 0)');
    context.fillStyle = '#ffe9a8';
    context.beginPath();
    context.arc(spark.x, spark.y, radius, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#ffd166';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(spark.x, spark.y, radius + 5, time * 0.8, time * 0.8 + Math.PI * 1.4);
    context.stroke();
  } else {
    glowCircle(context, spark.x, spark.y, radius * 3.8, 'rgba(125, 249, 255, 0.5)', 'rgba(125, 249, 255, 0)');
    context.fillStyle = '#dffcff';
    context.beginPath();
    context.arc(spark.x, spark.y, radius, 0, Math.PI * 2);
    context.fill();
  }
  context.globalAlpha = 1;
}

function drawGloom(context, gloom) {
  const wobble = Math.sin(gloom.wobble) * 2;
  // A dark body, darker than the field, so the red eyes are what you track.
  context.fillStyle = '#1b1030';
  context.beginPath();
  context.arc(gloom.x, gloom.y + wobble, gloom.radius, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = 'rgba(179, 136, 255, 0.55)';
  context.lineWidth = 2;
  context.stroke();
  const lookX = Math.cos(gloom.angle);
  const lookY = Math.sin(gloom.angle);
  for (const side of [-1, 1]) {
    const eyeX = gloom.x + lookX * 6 + -lookY * side * 7;
    const eyeY = gloom.y + wobble + lookY * 6 + lookX * side * 7;
    glowCircle(context, eyeX, eyeY, 7, 'rgba(255, 70, 90, 0.9)', 'rgba(255, 70, 90, 0)');
    context.fillStyle = '#ff2e4d';
    context.beginPath();
    context.arc(eyeX, eyeY, 3.2, 0, Math.PI * 2);
    context.fill();
  }
}

function drawWisp(context, player, time) {
  // The trail fades behind the wisp, brightest nearest the body.
  for (let index = player.trail.length - 1; index >= 0; index -= 1) {
    const point = player.trail[index];
    const alpha = Math.max(0, point.life / 0.25) * 0.35;
    context.globalAlpha = alpha;
    context.fillStyle = '#7df9ff';
    context.beginPath();
    context.arc(point.x, point.y, PLAYER.radius * (0.4 + 0.6 * (point.life / 0.25)), 0, Math.PI * 2);
    context.fill();
  }
  context.globalAlpha = 1;
  const blinking = player.invuln > 0 && Math.floor(time * 12) % 2 === 0;
  if (!blinking) {
    glowCircle(context, player.x, player.y, PLAYER.radius * 3.4, 'rgba(125, 249, 255, 0.6)', 'rgba(125, 249, 255, 0)');
    context.fillStyle = '#f2feff';
    context.beginPath();
    context.arc(player.x, player.y, PLAYER.radius, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#0b1026';
    context.beginPath();
    context.arc(player.x - 4, player.y - 2, 2.4, 0, Math.PI * 2);
    context.arc(player.x + 5, player.y - 2, 2.4, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#0b1026';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(player.x, player.y + 3, 5, 0.2, Math.PI - 0.2);
    context.stroke();
  }
  if (player.dashCooldown > 0 && player.dash <= 0) {
    const ready = 1 - player.dashCooldown / 1.1;
    context.strokeStyle = 'rgba(125, 249, 255, 0.5)';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(player.x, player.y, PLAYER.radius + 8, -Math.PI / 2, -Math.PI / 2 + ready * Math.PI * 2);
    context.stroke();
  }
}

function drawLantern(context, x, y, lit) {
  context.fillStyle = lit ? '#ffd166' : 'rgba(255, 209, 102, 0.18)';
  context.beginPath();
  context.roundRect(x, y, 16, 22, 5);
  context.fill();
  context.fillStyle = lit ? '#0b1026' : 'rgba(255, 255, 255, 0.25)';
  context.fillRect(x + 3, y + 3, 10, 3);
  context.fillRect(x + 3, y + 16, 10, 3);
  if (lit) glowCircle(context, x + 8, y + 11, 14, 'rgba(255, 209, 102, 0.35)', 'rgba(255, 209, 102, 0)');
}

function drawHud(context, state) {
  // Top bar: a dark strip so the numbers read over any glow.
  context.fillStyle = 'rgba(8, 10, 26, 0.82)';
  context.fillRect(0, 0, FIELD.width, HUD_HEIGHT);
  context.strokeStyle = 'rgba(125, 249, 255, 0.25)';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(0, HUD_HEIGHT + 0.5);
  context.lineTo(FIELD.width, HUD_HEIGHT + 0.5);
  context.stroke();

  // Lives: lanterns in the top-left corner.
  context.fillStyle = 'rgba(255, 255, 255, 0.55)';
  context.font = '600 13px system-ui, sans-serif';
  context.textAlign = 'left';
  context.textBaseline = 'middle';
  context.fillText('LIVES', 24, 22);
  for (let index = 0; index < 3; index += 1) {
    drawLantern(context, 24 + index * 26, 32, index < state.lives);
  }

  // Score: big, top centre.
  context.textAlign = 'center';
  context.fillStyle = '#f2feff';
  context.font = '700 34px system-ui, sans-serif';
  context.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 26);
  context.fillStyle = 'rgba(255, 255, 255, 0.55)';
  context.font = '600 12px system-ui, sans-serif';
  context.fillText('SCORE', FIELD.width / 2, 50);
  if (state.combo > 1) {
    context.fillStyle = '#ffd166';
    context.font = '700 17px system-ui, sans-serif';
    context.fillText(`COMBO x${state.combo}`, FIELD.width / 2 + 150, 26);
  }

  // Wave: top-right corner.
  context.textAlign = 'right';
  context.fillStyle = '#b388ff';
  context.font = '700 24px system-ui, sans-serif';
  context.fillText(`WAVE ${state.wave}`, FIELD.width - 24, 26);
  context.fillStyle = 'rgba(255, 255, 255, 0.55)';
  context.font = '600 12px system-ui, sans-serif';
  context.fillText(`${state.sparksCollected} SPARKS`, FIELD.width - 24, 50);
}

function drawField(context, state) {
  // The shake is a function of the clock, so a staged scene renders the same
  // frame every time it is played from the same seed.
  const shakeX = state.shake > 0 ? Math.sin(state.time * 47.3) * state.shake * 0.5 : 0;
  const shakeY = state.shake > 0 ? Math.cos(state.time * 39.7) * state.shake * 0.5 : 0;
  context.save();
  context.translate(shakeX, shakeY);
  // The night field: deep navy, faint stars, a soft vignette at the walls.
  const background = context.createLinearGradient(0, 0, 0, FIELD.height);
  background.addColorStop(0, '#0d1230');
  background.addColorStop(1, '#070818');
  context.fillStyle = background;
  context.fillRect(-20, -20, FIELD.width + 40, FIELD.height + 40);
  context.fillStyle = 'rgba(255, 255, 255, 0.35)';
  for (let index = 0; index < 70; index += 1) {
    const x = (index * 173 + 41) % FIELD.width;
    const y = ((index * 311 + 97) % (FIELD.height - HUD_HEIGHT)) + HUD_HEIGHT;
    context.globalAlpha = 0.12 + ((index * 37) % 10) / 40;
    context.fillRect(x, y, 2, 2);
  }
  context.globalAlpha = 1;
  for (const spark of state.sparks) drawSpark(context, spark, state.time);
  for (const gloom of state.glooms) drawGloom(context, gloom);
  for (const particle of state.particles) {
    context.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    context.fillStyle = particle.color;
    context.beginPath();
    context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    context.fill();
  }
  context.globalAlpha = 1;
  drawWisp(context, state.player, state.time);
  context.restore();

  if (state.banner) {
    context.globalAlpha = Math.min(1, state.banner.timer);
    context.textAlign = 'center';
    context.fillStyle = '#ffd166';
    context.font = '800 54px system-ui, sans-serif';
    context.fillText(state.banner.text, FIELD.width / 2, FIELD.height / 2 - 40);
    context.globalAlpha = 1;
  }
}

/** Draw the whole frame for `screen` over `state`. */
export function drawGame(context, state, screen, best) {
  context.clearRect(0, 0, FIELD.width, FIELD.height);
  drawField(context, state);
  drawHud(context, state);

  if (screen === SCREEN_TITLE) {
    context.fillStyle = 'rgba(5, 6, 18, 0.62)';
    context.fillRect(0, HUD_HEIGHT, FIELD.width, FIELD.height - HUD_HEIGHT);
    context.textAlign = 'center';
    context.fillStyle = '#7df9ff';
    context.font = '800 84px system-ui, sans-serif';
    context.fillText('EMBER WISP', FIELD.width / 2, 300);
    context.fillStyle = '#ffd166';
    context.font = '700 26px system-ui, sans-serif';
    context.fillText('Catch the light. Dodge the dark.', FIELD.width / 2, 348);
    context.fillStyle = '#f2feff';
    context.font = '400 21px system-ui, sans-serif';
    context.fillText('Move: mouse or WASD / arrows  •  Dash: SPACE or click', FIELD.width / 2, 420);
    context.fillText('Sparks are 10, sun sparks by the walls are 50 — chains raise the combo.', FIELD.width / 2, 452);
    context.fillText('A dash scatters a gloom. Three lanterns, then the night wins.', FIELD.width / 2, 484);
    context.fillStyle = '#ffd166';
    context.font = '700 24px system-ui, sans-serif';
    context.fillText('Click or press ENTER to play', FIELD.width / 2, 556);
    if (best > 0) {
      context.fillStyle = 'rgba(255, 255, 255, 0.65)';
      context.font = '600 18px system-ui, sans-serif';
      context.fillText(`Best score: ${best}`, FIELD.width / 2, 596);
    }
  }

  if (screen === SCREEN_PAUSE) {
    context.fillStyle = 'rgba(5, 6, 18, 0.66)';
    context.fillRect(0, HUD_HEIGHT, FIELD.width, FIELD.height - HUD_HEIGHT);
    context.textAlign = 'center';
    context.fillStyle = '#f2feff';
    context.font = '800 56px system-ui, sans-serif';
    context.fillText('PAUSED', FIELD.width / 2, 360);
    context.font = '400 22px system-ui, sans-serif';
    context.fillText('Press P to carry on — R restarts', FIELD.width / 2, 408);
  }

  if (screen === SCREEN_OVER) {
    context.fillStyle = 'rgba(5, 6, 18, 0.72)';
    context.fillRect(0, HUD_HEIGHT, FIELD.width, FIELD.height - HUD_HEIGHT);
    context.textAlign = 'center';
    context.fillStyle = '#ff5d8f';
    context.font = '800 64px system-ui, sans-serif';
    context.fillText('GAME OVER', FIELD.width / 2, 292);
    context.fillStyle = '#f2feff';
    context.font = '400 22px system-ui, sans-serif';
    context.fillText(`The night caught Pip on wave ${state.wave}.`, FIELD.width / 2, 344);
    context.fillStyle = '#ffd166';
    context.font = '800 58px system-ui, sans-serif';
    context.fillText(`FINAL SCORE  ${state.score}`, FIELD.width / 2, 428);
    context.fillStyle = '#f2feff';
    context.font = '400 22px system-ui, sans-serif';
    context.fillText(`${state.sparksCollected} sparks gathered  •  Best ${Math.max(best, state.score)}`, FIELD.width / 2, 480);
    context.fillStyle = '#7df9ff';
    context.font = '700 24px system-ui, sans-serif';
    context.fillText('Press R or click to play again', FIELD.width / 2, 548);
  }
}
