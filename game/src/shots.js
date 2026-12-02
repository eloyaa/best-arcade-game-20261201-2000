// The screenshot scenes behind ?shot=title|play|risk|over. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot, so the frame is what a short game really looks like
// and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER, KIND_SUN, resetWorld, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 2.5;
const PLAY_SECONDS = 30;
const RISK_SECONDS = 16;
const OVER_LIMIT_SECONDS = 600;
const SAMPLE = STEP;

// The play pilot chases the nearest spark and keeps a gloom's width away from
// every gloom it can see; the risk pilot hunts sun sparks by the walls and
// dashes through glooms; the over pilot never moves, so the night catches it.
function nearestSpark(state, sunOnly) {
  let best = null;
  let bestDistance = Infinity;
  for (const spark of state.sparks) {
    if (sunOnly && spark.kind !== KIND_SUN) continue;
    const distance = Math.hypot(spark.x - state.player.x, spark.y - state.player.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = spark;
    }
  }
  return best;
}

function nearestGloom(state) {
  let best = null;
  let bestDistance = Infinity;
  for (const gloom of state.glooms) {
    const distance = Math.hypot(gloom.x - state.player.x, gloom.y - state.player.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = gloom;
    }
  }
  return { gloom: best, distance: bestDistance };
}

/** Where the wisp should head, and whether to dash, for one step. */
function autopilot(state, style) {
  const player = state.player;
  if (style === 'still') return { x: player.x, y: player.y, dash: false };
  const threat = nearestGloom(state);
  let target = nearestSpark(state, style === 'risk');
  if (!target) target = nearestSpark(state, false);
  let point = target ? { x: target.x, y: target.y } : { x: FIELD.width / 2, y: FIELD.height / 2 };
  let dash = false;
  // The risk pilot hunts by the walls, so it starts running sooner than the
  // careful one — otherwise the walls corner it and the scene ends dead.
  const fleeAt = style === 'risk' ? 185 : 150;
  if (threat.gloom && threat.distance < fleeAt) {
    // Run from the nearest gloom — but never into a wall. Try the way out and
    // the ways around it, and take the one that ends farthest from the gloom
    // while staying on the field.
    const away = Math.atan2(player.y - threat.gloom.y, player.x - threat.gloom.x);
    let bestPoint = null;
    let bestDistance = -1;
    for (const turn of [0, Math.PI / 4, -Math.PI / 4, Math.PI / 2, -Math.PI / 2, Math.PI]) {
      const candidate = {
        x: Math.min(FIELD.width - 20, Math.max(20, player.x + Math.cos(away + turn) * 220)),
        y: Math.min(FIELD.height - 20, Math.max(84, player.y + Math.sin(away + turn) * 220)),
      };
      const gap = Math.hypot(candidate.x - threat.gloom.x, candidate.y - threat.gloom.y);
      if (gap > bestDistance) {
        bestDistance = gap;
        bestPoint = candidate;
      }
    }
    point = bestPoint;
    if (threat.distance < 90 && player.dashCooldown <= 0) dash = true;
  }
  if (style === 'risk' && threat.gloom && threat.distance < 90 && player.dashCooldown <= 0) dash = true;
  return { x: point.x, y: point.y, dash };
}

function playFor(world, seconds, style) {
  const steps = Math.floor(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    const pilot = autopilot(world.state, style);
    const input = {
      keys: new Set(),
      mouseX: pilot.x,
      mouseY: pilot.y,
      mouseInside: true,
      dashPressed: pilot.dash,
      startPressed: false,
      restartPressed: false,
      pausePressed: false,
      mutePressed: false,
    };
    const result = stepWorld(world, STEP, input);
    if (result.events & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show.
 */
export function stageShot(name, world) {
  if (name === 'title') {
    resetWorld(world, 20261201);
    // Let the field drift a little so the title sits over live sparks.
    playFor(world, TITLE_SECONDS, 'still');
    // Park the wisp clear of the title text, bottom-right, so it stays visible.
    world.state.player.x = 1080;
    world.state.player.y = 620;
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'risk') {
    resetWorld(world, 77003);
    playFor(world, RISK_SECONDS, 'risk');
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'over') {
    resetWorld(world, 424242);
    // Play well first, so the final score is a real one, then stop moving:
    // the night catches a wisp that gives up.
    playFor(world, 10, 'play');
    playFor(world, OVER_LIMIT_SECONDS, 'still');
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  resetWorld(world, 90210);
  playFor(world, PLAY_SECONDS, 'play');
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
