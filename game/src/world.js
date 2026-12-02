// The rules of Ember Wisp, pure state and stepping: no canvas, no sound, no
// DOM. A step takes the seconds since the last one and the input, moves the
// wisp, drifts the sparks, steers the glooms, and reports what happened, so
// the screenshot scenes can play the real rules forward from a fixed seed.
import { COMBO_MAX, COMBO_WINDOW_SECONDS, FIELD, GLOOM, HUD_HEIGHT, PLAYER, SPARK, STEP, WAVE_SPARK_COUNT } from './config.js';
import { makeRandom, range } from './random.js';
import { keyDirection } from './input.js';

export const EVENT_NONE = 0;
export const EVENT_COLLECT = 1;
export const EVENT_HIT = 2;
export const EVENT_WAVE = 4;
export const EVENT_OVER = 8;

export const KIND_SPARK = 'spark';
export const KIND_SUN = 'sun';

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** A fresh world, seeded so its scenes always play out the same way. */
export function createWorld(seed) {
  const world = { state: null, random: makeRandom(seed) };
  resetWorld(world, seed);
  return world;
}

export function resetWorld(world, seed) {
  world.random = makeRandom(seed);
  const random = world.random;
  world.state = {
    time: 0,
    score: 0,
    combo: 1,
    comboTimer: 0,
    lives: PLAYER.startLives,
    wave: 1,
    sparksCollected: 0,
    over: false,
    shake: 0,
    spawnTimer: 3,
    banner: null,
    player: {
      x: FIELD.width / 2,
      y: FIELD.height / 2 + 60,
      vx: 0,
      vy: 0,
      dash: 0,
      dashCooldown: 0,
      dashX: 0,
      dashY: -1,
      invuln: 0,
      trail: [],
    },
    sparks: [],
    glooms: [],
    particles: [],
  };
  for (let index = 0; index < 5; index += 1) spawnSpark(world, false);
}

function spawnSpark(world, sun) {
  const random = world.random;
  const isSun = sun ?? random() < SPARK.sunChance;
  // Sun sparks hug the walls, where the glooms corner you: the risk pays 50.
  const nearWall = isSun
    ? random() < 0.5
      ? { x: range(random, 24, 110), y: range(random, HUD_HEIGHT + 24, FIELD.height - 24) }
      : { x: range(random, FIELD.width - 110, FIELD.width - 24), y: range(random, HUD_HEIGHT + 24, FIELD.height - 24) }
    : { x: range(random, 40, FIELD.width - 40), y: range(random, HUD_HEIGHT + 30, FIELD.height - 30) };
  world.state.sparks.push({
    x: nearWall.x,
    y: nearWall.y,
    vx: range(random, -SPARK.drift, SPARK.drift),
    vy: range(random, -SPARK.drift, SPARK.drift),
    kind: isSun ? KIND_SUN : KIND_SPARK,
    age: 0,
    life: SPARK.lifeSeconds * range(random, 0.8, 1.2),
    phase: random() * Math.PI * 2,
  });
}

function spawnGloom(world) {
  const random = world.random;
  const state = world.state;
  const edge = Math.floor(random() * 4);
  const point =
    edge === 0
      ? { x: range(random, 0, FIELD.width), y: HUD_HEIGHT + 4 }
      : edge === 1
        ? { x: range(random, 0, FIELD.width), y: FIELD.height - 4 }
        : edge === 2
          ? { x: 4, y: range(random, HUD_HEIGHT, FIELD.height) }
          : { x: FIELD.width - 4, y: range(random, HUD_HEIGHT, FIELD.height) };
  // Never spawn on top of the wisp.
  if (distance(point.x, point.y, state.player.x, state.player.y) < 260) {
    point.x = FIELD.width - point.x;
    point.y = FIELD.height - point.y + HUD_HEIGHT;
  }
  state.glooms.push({
    x: point.x,
    y: point.y,
    angle: Math.atan2(state.player.y - point.y, state.player.x - point.x),
    speed: Math.min(GLOOM.baseSpeed + GLOOM.speedPerWave * (state.wave - 1), GLOOM.maxSpeed),
    radius: GLOOM.radius + random() * 5,
    wobble: random() * Math.PI * 2,
    stun: 0,
  });
}

function burst(world, x, y, color, count, speed) {
  const state = world.state;
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2 + state.time;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed * (0.5 + world.random() * 0.5),
      vy: Math.sin(angle) * speed * (0.5 + world.random() * 0.5),
      life: 0.5,
      maxLife: 0.5,
      color,
      size: 3 + world.random() * 3,
    });
  }
}

/**
 * Advance the world one step. Returns { events, collect } where `collect`
 * names the spark just taken ({ combo, sun }) or null.
 */
export function stepWorld(world, dt, input) {
  const state = world.state;
  const player = state.player;
  let events = EVENT_NONE;
  let collect = null;
  state.time += dt;

  if (state.over) {
    updateParticles(state, dt);
    return { events: EVENT_OVER, collect: null };
  }

  // Combo: a collect within the window raises it, a quiet spell lets it fall.
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 1;
  }
  if (player.invuln > 0) player.invuln -= dt;
  if (player.dashCooldown > 0) player.dashCooldown -= dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 40);
  if (state.banner) {
    state.banner.timer -= dt;
    if (state.banner.timer <= 0) state.banner = null;
  }

  // --- The wisp: the pointer leads, the keys push, a dash bursts. ---
  const keys = keyDirection(input);
  if (input.dashPressed && player.dashCooldown <= 0 && player.dash <= 0) {
    player.dash = PLAYER.dashSeconds;
    player.dashCooldown = PLAYER.dashCooldownSeconds;
    player.invuln = Math.max(player.invuln, PLAYER.dashSeconds + 0.05);
    const dx = input.mouseX - player.x;
    const dy = input.mouseY - player.y;
    const length = Math.hypot(dx, dy) || 1;
    const keyLength = Math.hypot(keys.x, keys.y);
    if (keyLength > 0) {
      player.dashX = keys.x / keyLength;
      player.dashY = keys.y / keyLength;
    } else {
      player.dashX = dx / length;
      player.dashY = dy / length;
    }
  }
  if (player.dash > 0) {
    player.dash -= dt;
    player.x += player.dashX * PLAYER.dashSpeed * dt;
    player.y += player.dashY * PLAYER.dashSpeed * dt;
  } else if (keys.x !== 0 || keys.y !== 0) {
    const length = Math.hypot(keys.x, keys.y);
    player.x += (keys.x / length) * PLAYER.keySpeed * dt;
    player.y += (keys.y / length) * PLAYER.keySpeed * dt;
  } else if (input.mouseInside) {
    const follow = 1 - Math.exp(-PLAYER.follow * dt);
    player.x += (input.mouseX - player.x) * follow;
    player.y += (input.mouseY - player.y) * follow;
  }
  player.x = Math.min(FIELD.width - PLAYER.radius, Math.max(PLAYER.radius, player.x));
  player.y = Math.min(FIELD.height - PLAYER.radius, Math.max(HUD_HEIGHT + PLAYER.radius, player.y));
  player.trail.unshift({ x: player.x, y: player.y, life: 0.25 });
  if (player.trail.length > 14) player.trail.pop();
  for (const point of player.trail) point.life -= dt;
  while (player.trail.length > 0 && player.trail[player.trail.length - 1].life <= 0) player.trail.pop();

  // --- Sparks drift, age out, and are topped back up. ---
  for (let index = state.sparks.length - 1; index >= 0; index -= 1) {
    const spark = state.sparks[index];
    spark.age += dt;
    spark.phase += dt * 2;
    spark.x += spark.vx * dt + Math.sin(spark.phase) * 8 * dt;
    spark.y += spark.vy * dt + Math.cos(spark.phase * 0.8) * 8 * dt;
    if (spark.x < 12 || spark.x > FIELD.width - 12) spark.vx *= -1;
    if (spark.y < HUD_HEIGHT + 12 || spark.y > FIELD.height - 12) spark.vy *= -1;
    if (spark.age > spark.life) state.sparks.splice(index, 1);
  }
  while (state.sparks.length < SPARK.targetCount) spawnSpark(world, false);

  // --- Glooms join one a wave and steer at the wisp. ---
  const wantedGlooms = Math.min(state.wave, GLOOM.maxCount);
  state.spawnTimer -= dt;
  if (state.glooms.length < wantedGlooms && state.spawnTimer <= 0) {
    spawnGloom(world);
    state.spawnTimer = GLOOM.spawnIntervalSeconds;
  }
  for (const gloom of state.glooms) {
    gloom.wobble += dt * 3;
    if (gloom.stun > 0) {
      gloom.stun -= dt;
      continue;
    }
    const wanted = Math.atan2(player.y - gloom.y, player.x - gloom.x);
    let turn = wanted - gloom.angle;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    gloom.angle += Math.max(-GLOOM.turnRate * dt, Math.min(GLOOM.turnRate * dt, turn));
    const wobble = Math.sin(gloom.wobble) * 0.35;
    gloom.x += Math.cos(gloom.angle + wobble) * gloom.speed * dt;
    gloom.y += Math.sin(gloom.angle + wobble) * gloom.speed * dt;
    gloom.x = Math.min(FIELD.width - 4, Math.max(4, gloom.x));
    gloom.y = Math.min(FIELD.height - 4, Math.max(HUD_HEIGHT + 4, gloom.y));
  }

  // --- Collecting: a spark pays its points times the combo. ---
  for (let index = state.sparks.length - 1; index >= 0; index -= 1) {
    const spark = state.sparks[index];
    const radius = spark.kind === KIND_SUN ? SPARK.sunRadius : SPARK.radius;
    if (distance(spark.x, spark.y, player.x, player.y) < PLAYER.radius + radius + 6) {
      const sun = spark.kind === KIND_SUN;
      if (state.comboTimer > 0) state.combo = Math.min(state.combo + 1, COMBO_MAX);
      else state.combo = 1;
      state.comboTimer = COMBO_WINDOW_SECONDS;
      const points = (sun ? SPARK.sunPoints : SPARK.points) * state.combo;
      state.score += points;
      state.sparksCollected += 1;
      collect = { combo: state.combo, sun };
      events |= EVENT_COLLECT;
      burst(world, spark.x, spark.y, sun ? '#ffd166' : '#7df9ff', sun ? 16 : 10, sun ? 260 : 180);
      state.sparks.splice(index, 1);
      if (state.sparksCollected >= WAVE_SPARK_COUNT * state.wave) {
        state.wave += 1;
        state.banner = { text: `WAVE ${state.wave}`, timer: 1.6 };
        events |= EVENT_WAVE;
        for (let count = 0; count < 3; count += 1) spawnSpark(world, false);
      }
    }
  }

  // --- Glooms: a dash scatters one; a touch costs a life. ---
  for (const gloom of state.glooms) {
    const hitDistance = distance(gloom.x, gloom.y, player.x, player.y);
    if (hitDistance >= PLAYER.radius + gloom.radius) continue;
    if (player.dash > 0) {
      // Dashing through a gloom knocks it spinning away, unharmed wisp.
      const away = Math.atan2(gloom.y - player.y, gloom.x - player.x);
      gloom.x += Math.cos(away) * 90;
      gloom.y += Math.sin(away) * 90;
      gloom.stun = 1.1;
      burst(world, gloom.x, gloom.y, '#b388ff', 12, 220);
      continue;
    }
    if (player.invuln > 0) continue;
    state.lives -= 1;
    state.combo = 1;
    state.comboTimer = 0;
    state.shake = 16;
    player.invuln = PLAYER.invulnSeconds;
    const away = Math.atan2(player.y - gloom.y, player.x - gloom.x);
    player.x += Math.cos(away) * 46;
    player.y += Math.sin(away) * 46;
    player.x = Math.min(FIELD.width - PLAYER.radius, Math.max(PLAYER.radius, player.x));
    player.y = Math.min(FIELD.height - PLAYER.radius, Math.max(HUD_HEIGHT + PLAYER.radius, player.y));
    for (const other of state.glooms) {
      const push = Math.atan2(other.y - player.y, other.x - player.x);
      other.x += Math.cos(push) * 70;
      other.y += Math.sin(push) * 70;
    }
    burst(world, player.x, player.y, '#ff5d8f', 22, 300);
    events |= EVENT_HIT;
    if (state.lives <= 0) {
      state.lives = 0;
      state.over = true;
      events |= EVENT_OVER;
    }
  }

  updateParticles(state, dt);
  return { events, collect };
}

function updateParticles(state, dt) {
  for (let index = state.particles.length - 1; index >= 0; index -= 1) {
    const particle = state.particles[index];
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 1 - 2.4 * dt;
    particle.vy *= 1 - 2.4 * dt;
    if (particle.life <= 0) state.particles.splice(index, 1);
  }
}

// Re-exported for the scenes: one fixed step, always the same length.
export { STEP };
