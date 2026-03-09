// ========================================
// 所有游戏数值集中管理，方便后续调参
// ========================================

export const CONFIG = {
  // --- 画布 ---
  GAME_WIDTH: 1024,
  GAME_HEIGHT: 576, // 16:9
  TILE_SIZE: 32,

  // --- 世界 ---
  WORLD_WIDTH_TILES: 100,
  WORLD_HEIGHT_TILES: 30,
  GROUND_LEVEL: 22, // 地面在第几行（从上往下）
  GRAVITY: 800,

  // --- 玩家 ---
  PLAYER: {
    MOVE_SPEED: 200,
    JUMP_VELOCITY: -350,
    MAX_HP: 100,
    MAX_HUNGER: 100,
    WIDTH: 24,
    HEIGHT: 32,
  },

  // --- 生存 ---
  SURVIVAL: {
    HUNGER_PER_DAY: 35,      // 每游戏天饥饿值减少
    STARVE_HP_PER_DAY: 20,   // 饥饿归零后每天扣血
    HEAL_THRESHOLD: 80,       // 饥饿>此值时自然回血
    HEAL_HP_PER_DAY: 5,       // 自然回血量
  },

  // --- 坠落伤害 ---
  FALL: {
    SAFE_TILES: 4,       // <=4格安全
    DAMAGE_MIN_TILES: 5, // 5-8格受伤
    DAMAGE_MAX_TILES: 8, // >8格即死
    DAMAGE_AMOUNT: 30,   // 5-8格伤害
  },

  // --- 战斗（剑） ---
  SWORD: {
    DAMAGE: 25,
    COOLDOWN: 500,   // ms
    RANGE: 64,       // 2格 = 64px
  },

  // --- 变异人 ---
  MUTANT: {
    HP: 50,
    DAMAGE: 15,
    ATTACK_COOLDOWN: 1500,  // ms
    SPEED_RATIO: 0.6,       // 玩家速度的60%
    SPAWN_MIN_DIST: 10,     // 最小生成距离（格）
    SPAWN_MAX_DIST: 20,     // 最大生成距离（格）
    MAX_PER_NIGHT: 3,
    WIDTH: 24,
    HEIGHT: 32,
  },

  // --- 水方块 ---
  WATER_BLOCK: {
    COOLDOWN: 5000,  // ms
    INTERACT_RANGE: 48, // px
  },

  // --- 时间系统 ---
  TIME: {
    DAY_DURATION_MS: 8 * 60 * 1000,    // 8分钟 = 1游戏天
    DAY_PORTION: 5 / 8,                  // 白天占比
    NIGHT_PORTION: 3 / 8,               // 夜晚占比
    DAY_START_HOUR: 6,
    NIGHT_START_HOUR: 18,
  },

  // --- 物品栏 ---
  INVENTORY: {
    SLOTS: 8,
    MAX_STACK: 64,
  },

  // --- 食物恢复 ---
  FOOD: {
    BREAD_HUNGER: 30,
    NOODLE_HUNGER: 40,
    ICECREAM_HUNGER: 20,
    ICECREAM_SPEED_BOOST: 1.5,
    ICECREAM_BOOST_DURATION: 3000,
    CAKE_HUNGER: 50,
  },

  // --- 方块破坏 ---
  BLOCK: {
    BREAK_TIME: 800, // ms 长按破坏时间
  },
} as const;
