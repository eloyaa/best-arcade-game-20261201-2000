// Ember Wisp — tuning constants. One place for every number the rules use,
// so a wave or a speed is a value here, never a magic number in the logic.
export const FIELD = { width: 1280, height: 720 };
export const HUD_HEIGHT = 64;

// The wisp the player steers.
export const PLAYER = {
  radius: 14,
  // How fast the wisp closes on the pointer each second (fraction of the gap).
  follow: 9,
  // Keyboard speed in pixels per second.
  keySpeed: 460,
  dashSpeed: 1150,
  dashSeconds: 0.22,
  dashCooldownSeconds: 1.1,
  // Seconds of mercy after a hit, while the wisp blinks.
  invulnSeconds: 2.0,
  startLives: 3,
};

// Sparks: the points. A plain spark is worth 10; a sun spark is worth 50 and
// only ever spawns near the walls, where the glooms corner you.
export const SPARK = {
  radius: 7,
  sunRadius: 10,
  points: 10,
  sunPoints: 50,
  lifeSeconds: 9,
  sunChance: 0.14,
  // How many sparks drift on the field at once.
  targetCount: 12,
  drift: 26,
};

// Glooms: the hunters. They steer toward the wisp but turn slowly, so a sharp
// dash breaks their line.
export const GLOOM = {
  radius: 18,
  baseSpeed: 118,
  speedPerWave: 11,
  maxSpeed: 300,
  turnRate: 3.4,
  // A new gloom joins each wave, up to this many on the field.
  maxCount: 7,
  spawnIntervalSeconds: 4.5,
};

// A wave ends when the wisp has gathered this many sparks.
export const WAVE_SPARK_COUNT = 18;
// A collect within this long of the last one raises the combo; a hit clears it.
export const COMBO_WINDOW_SECONDS = 2.5;
export const COMBO_MAX = 5;

// Fixed step the simulation and the screenshot scenes advance by.
export const STEP = 1 / 60;
