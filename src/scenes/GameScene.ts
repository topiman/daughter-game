// ========================================
// 主游戏场景：核心玩法全部在这里
// ========================================

import Phaser from 'phaser';
import { CONFIG } from '../data/config';
import { ITEMS, getRandomItem } from '../data/items';
import type { ItemDef } from '../data/items';
import { InventorySystem } from '../systems/InventorySystem';
import { TimeSystem } from '../systems/TimeSystem';
import { SurvivalSystem } from '../systems/SurvivalSystem';

const T = CONFIG.TILE_SIZE;
const WORLD_W = CONFIG.WORLD_WIDTH_TILES;
const WORLD_H = CONFIG.WORLD_HEIGHT_TILES;

// 方块地图类型（所有可放置物品ID + water_block）
type TileType = null | string;

// 物品类型对应的边框颜色
const ITEM_TYPE_BORDER_COLORS: Record<string, number> = {
  block: 0x8B4513,     // 🟤 棕色
  furniture: 0xFFD700,  // 🟡 黄色
  food: 0x4CAF50,       // 🟢 绿色
  special: 0x2196F3,    // 🔵 蓝色
  weapon: 0x9E9E9E,     // 灰色
};

export class GameScene extends Phaser.Scene {
  // 核心系统
  inventory!: InventorySystem;
  timeSys!: TimeSystem;
  survival!: SurvivalSystem;

  // 游戏对象
  player!: Phaser.Physics.Arcade.Sprite;
  tileMap: TileType[][] = [];
  tileSprites: (Phaser.GameObjects.Image | null)[][] = [];
  blockGroup!: Phaser.Physics.Arcade.StaticGroup;
  mutants!: Phaser.Physics.Arcade.Group;
  waterBlockSprite!: Phaser.GameObjects.Image;

  // UI
  nightOverlay!: Phaser.GameObjects.Rectangle;
  hpBar!: Phaser.GameObjects.Graphics;
  hungerBar!: Phaser.GameObjects.Graphics;
  dayText!: Phaser.GameObjects.Text;
  timeText!: Phaser.GameObjects.Text;
  inventoryUI!: Phaser.GameObjects.Container;
  messageText!: Phaser.GameObjects.Text;
  swordSwing!: Phaser.GameObjects.Image;

  // 放置预览
  previewRects: Phaser.GameObjects.Rectangle[] = [];

  // 背景
  clouds: Phaser.GameObjects.Image[] = [];
  bgGradient!: Phaser.GameObjects.Graphics;

  // 状态
  keys!: Record<string, Phaser.Input.Keyboard.Key>;
  lastAttackTime: number = 0;
  waterBlockCooldown: number = 0;
  isBreaking: boolean = false;
  breakStartTime: number = 0;
  breakTarget: { tx: number; ty: number } | null = null;
  facing: number = 1; // 1=右, -1=左
  killCount: number = 0;
  mutantsSpawnedThisNight: number = 0;
  lastMutantSpawnTime: number = 0;
  playerWalkFrame: number = 0;
  walkTimer: number = 0;
  speedBoostEnd: number = 0;
  fallStartY: number = 0;
  wasFalling: boolean = false;
  messageTimer: number = 0;

  // 床配对：存储 "tx,ty" -> "pairedTx,ty"
  bedPairs: Map<string, string> = new Map();

  // 水方块位置（格子坐标）
  waterBlockTileX: number = Math.floor(WORLD_W / 2);
  waterBlockTileY: number = CONFIG.GROUND_LEVEL - 1;

  constructor() {
    super({ key: 'GameScene' });
  }

  create() {
    // 初始化系统
    this.inventory = new InventorySystem();
    this.timeSys = new TimeSystem();
    this.survival = new SurvivalSystem();

    // 世界边界
    this.physics.world.setBounds(0, 0, WORLD_W * T, WORLD_H * T);
    this.cameras.main.setBounds(0, 0, WORLD_W * T, WORLD_H * T);

    // 绘制天空渐变背景
    this.bgGradient = this.add.graphics();
    this.drawSkyGradient();

    // 云朵
    for (let i = 0; i < 6; i++) {
      const cloud = this.add.image(
        Math.random() * WORLD_W * T,
        40 + Math.random() * 100,
        'cloud'
      ).setAlpha(0.8).setScrollFactor(0.3);
      this.clouds.push(cloud);
    }

    // 初始化方块地图
    this.blockGroup = this.physics.add.staticGroup();
    this.initTileMap();

    // 水方块（不在地图数组里管理，单独处理）
    this.waterBlockSprite = this.add.image(
      this.waterBlockTileX * T + T / 2,
      this.waterBlockTileY * T + T / 2,
      'water_block'
    ).setDepth(1);

    // 创建玩家
    const startX = this.waterBlockTileX * T + T * 3;
    const startY = (CONFIG.GROUND_LEVEL - 2) * T;
    this.player = this.physics.add.sprite(startX, startY, 'player_walk1');
    this.player.setCollideWorldBounds(true);
    this.player.body!.setSize(CONFIG.PLAYER.WIDTH, CONFIG.PLAYER.HEIGHT);
    (this.player.body as Phaser.Physics.Arcade.Body).setGravityY(CONFIG.GRAVITY);

    // 挥剑特效
    this.swordSwing = this.add.image(0, 0, 'sword_swing').setVisible(false).setDepth(5);

    // 放置预览矩形（最多2个，为床的2格宽准备）
    for (let i = 0; i < 2; i++) {
      const rect = this.add.rectangle(0, 0, T, T, 0x00ff00, 0.35)
        .setDepth(5).setVisible(false).setStrokeStyle(2, 0x00ff00, 0.6);
      this.previewRects.push(rect);
    }

    // 碰撞
    this.physics.add.collider(this.player, this.blockGroup);

    // 变异人组
    this.mutants = this.physics.add.group();
    this.physics.add.collider(this.mutants, this.blockGroup);

    // 相机跟随
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);

    // 夜晚遮罩
    this.nightOverlay = this.add.rectangle(
      CONFIG.GAME_WIDTH / 2, CONFIG.GAME_HEIGHT / 2,
      CONFIG.GAME_WIDTH + 200, CONFIG.GAME_HEIGHT + 200,
      0x000033
    ).setAlpha(0).setScrollFactor(0).setDepth(10);

    // UI层
    this.createUI();

    // 键盘输入
    this.setupInput();

    // 鼠标输入
    this.setupMouseInput();

    // 时间系统回调
    this.timeSys.onNewDay = () => {
      this.survival.onNewDay();
      this.mutantsSpawnedThisNight = 0;
      if (this.survival.isDead) {
        this.gameOver();
      }
    };
    this.timeSys.onNightStart = () => {
      this.mutantsSpawnedThisNight = 0;
      this.showMessage('夜晚将至...小心变异人！');
    };
    this.timeSys.onDayStart = () => {
      this.mutants.getChildren().forEach((m) => {
        (m as Phaser.GameObjects.Sprite).destroy();
      });
      this.showMessage('天亮了！安全了~');
    };
  }

  // 绘制天空渐变
  drawSkyGradient() {
    this.bgGradient.clear();
    const topColor = Phaser.Display.Color.HexStringToColor('#87CEEB');
    const bottomColor = Phaser.Display.Color.HexStringToColor('#4A90D9');
    for (let y = 0; y < WORLD_H * T; y += 4) {
      const t = y / (WORLD_H * T);
      const r = Phaser.Math.Linear(topColor.red, bottomColor.red, t);
      const g = Phaser.Math.Linear(topColor.green, bottomColor.green, t);
      const b = Phaser.Math.Linear(topColor.blue, bottomColor.blue, t);
      this.bgGradient.fillStyle(Phaser.Display.Color.GetColor(r, g, b));
      this.bgGradient.fillRect(0, y, WORLD_W * T, 4);
    }
  }

  // 初始化地图：平坦草地
  initTileMap() {
    this.tileMap = Array.from({ length: WORLD_H }, () =>
      Array(WORLD_W).fill(null)
    );
    this.tileSprites = Array.from({ length: WORLD_H }, () =>
      Array(WORLD_W).fill(null)
    );

    for (let x = 0; x < WORLD_W; x++) {
      this.setTile(x, CONFIG.GROUND_LEVEL, 'grass_block');
      for (let y = CONFIG.GROUND_LEVEL + 1; y < WORLD_H; y++) {
        this.setTile(x, y, 'dirt_block');
      }
    }
  }

  // 设置/放置一个方块
  setTile(tx: number, ty: number, type: TileType, textureOverride?: string) {
    if (tx < 0 || tx >= WORLD_W || ty < 0 || ty >= WORLD_H) return;
    this.clearTile(tx, ty);

    if (type === null) return;
    this.tileMap[ty][tx] = type;

    const texKey = textureOverride || type;
    const sprite = this.blockGroup.create(
      tx * T + T / 2,
      ty * T + T / 2,
      texKey
    ) as Phaser.Physics.Arcade.Image;
    sprite.setImmovable(true);
    sprite.refreshBody();
    (sprite as any)._tileX = tx;
    (sprite as any)._tileY = ty;
    this.tileSprites[ty][tx] = sprite;
  }

  // 清除一个方块
  clearTile(tx: number, ty: number) {
    if (tx < 0 || tx >= WORLD_W || ty < 0 || ty >= WORLD_H) return;
    this.tileMap[ty][tx] = null;
    const old = this.tileSprites[ty][tx];
    if (old) {
      old.destroy();
      this.tileSprites[ty][tx] = null;
    }
  }

  // UI创建
  createUI() {
    const uiDepth = 20;

    this.hpBar = this.add.graphics().setScrollFactor(0).setDepth(uiDepth);
    this.hungerBar = this.add.graphics().setScrollFactor(0).setDepth(uiDepth);

    this.dayText = this.add.text(CONFIG.GAME_WIDTH - 180, 12, 'Day 1', {
      fontSize: '18px',
      fontFamily: 'monospace',
      color: '#FFFFFF',
      stroke: '#000000',
      strokeThickness: 3,
    }).setScrollFactor(0).setDepth(uiDepth);

    this.timeText = this.add.text(CONFIG.GAME_WIDTH - 100, 12, '6:00 AM', {
      fontSize: '16px',
      fontFamily: 'monospace',
      color: '#FFFFFF',
      stroke: '#000000',
      strokeThickness: 3,
    }).setScrollFactor(0).setDepth(uiDepth);

    this.messageText = this.add.text(CONFIG.GAME_WIDTH / 2, 80, '', {
      fontSize: '20px',
      fontFamily: 'monospace',
      color: '#FFD54F',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(uiDepth).setAlpha(0);

    this.inventoryUI = this.add.container(0, 0).setScrollFactor(0).setDepth(uiDepth);
    this.drawInventoryUI();
  }

  // 绘制物品栏（v1.1：按物品类型显示边框颜色）
  drawInventoryUI() {
    this.inventoryUI.removeAll(true);

    const slotSize = 40;
    const padding = 4;
    const totalWidth = CONFIG.INVENTORY.SLOTS * (slotSize + padding) - padding;
    const startX = (CONFIG.GAME_WIDTH - totalWidth) / 2;
    const y = CONFIG.GAME_HEIGHT - 52;

    for (let i = 0; i < CONFIG.INVENTORY.SLOTS; i++) {
      const x = startX + i * (slotSize + padding);
      const slot = this.inventory.slots[i];
      const isSelected = i === this.inventory.selectedIndex;

      // 槽位背景
      const bg = this.add.graphics();
      bg.fillStyle(isSelected ? 0xFFD54F : 0x333333, isSelected ? 0.9 : 0.7);
      bg.fillRoundedRect(x, y, slotSize, slotSize, 4);

      // 边框颜色：有物品时按类型着色，否则默认灰色
      let borderColor = isSelected ? 0xFFFFFF : 0x666666;
      if (slot.item) {
        const typeBorder = ITEM_TYPE_BORDER_COLORS[slot.item.type];
        if (typeBorder !== undefined) {
          borderColor = typeBorder;
        }
      }
      bg.lineStyle(isSelected ? 3 : 2, borderColor);
      bg.strokeRoundedRect(x, y, slotSize, slotSize, 4);
      this.inventoryUI.add(bg);

      // 物品图标
      if (slot.item) {
        const icon = this.add.image(x + slotSize / 2, y + slotSize / 2, slot.item.id);
        icon.setDisplaySize(28, 28);
        this.inventoryUI.add(icon);

        // 数量
        if (slot.count > 1) {
          const countText = this.add.text(x + slotSize - 6, y + slotSize - 8, `${slot.count}`, {
            fontSize: '12px',
            fontFamily: 'monospace',
            color: '#FFFFFF',
            stroke: '#000000',
            strokeThickness: 2,
          }).setOrigin(1, 1);
          this.inventoryUI.add(countText);
        }
      }

      // 快捷键数字
      const numText = this.add.text(x + 3, y + 2, `${i + 1}`, {
        fontSize: '10px',
        fontFamily: 'monospace',
        color: '#AAAAAA',
      });
      this.inventoryUI.add(numText);
    }
  }

  // 输入设置
  setupInput() {
    const kb = this.input.keyboard!;
    this.keys = {
      left: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      right: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      up: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      jump: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      arrowLeft: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      arrowRight: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
      arrowUp: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
      interact: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E),
      attack: kb.addKey(Phaser.Input.Keyboard.KeyCodes.J),
    };

    // 数字键1-8切换物品
    for (let i = 0; i < 8; i++) {
      kb.addKey(49 + i).on('down', () => {
        this.inventory.select(i);
        this.drawInventoryUI();
      });
    }

    // 滚轮切换
    this.input.on('wheel', (_pointer: any, _over: any, _dx: number, dy: number) => {
      this.inventory.scrollSelect(dy > 0 ? 1 : -1);
      this.drawInventoryUI();
    });
  }

  // 鼠标输入
  setupMouseInput() {
    // 右键放置方块
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.rightButtonDown()) {
        this.placeBlock(pointer);
      }
    });

    // 禁用右键菜单
    this.game.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // 显示消息
  showMessage(text: string) {
    this.messageText.setText(text).setAlpha(1);
    this.messageTimer = 3000;
  }

  // ========================================
  // 放置校验（v1.1）
  // ========================================

  // 检查单个格子是否可以放置
  canPlaceSingleTile(tx: number, ty: number): boolean {
    // 边界检查
    if (tx < 0 || tx >= WORLD_W || ty < 0 || ty >= WORLD_H) return false;

    // 不能重叠
    if (this.tileMap[ty][tx] !== null) return false;

    // 不能放在水方块位置
    if (tx === this.waterBlockTileX && ty === this.waterBlockTileY) return false;

    // 必须有支撑（下方有方块，或在世界底部）
    if (ty + 1 < WORLD_H) {
      const hasBlockBelow = this.tileMap[ty + 1][tx] !== null;
      const hasWaterBelow = (tx === this.waterBlockTileX && ty + 1 === this.waterBlockTileY);
      if (!hasBlockBelow && !hasWaterBelow) return false;
    }

    // 不能卡自己（玩家站立位和头顶位）
    const playerTx = Math.floor(this.player.x / T);
    const playerTy = Math.floor(this.player.y / T);
    if (tx === playerTx && (ty === playerTy || ty === playerTy - 1)) return false;

    return true;
  }

  // 检查物品是否可以放在指定位置（含范围检查和多格检查）
  canPlace(tx: number, ty: number, item: ItemDef): boolean {
    // 放置范围：玩家周围 4 格以内
    const dist = Phaser.Math.Distance.Between(
      this.player.x, this.player.y,
      tx * T + T / 2, ty * T + T / 2
    );
    if (dist > T * 4) return false;

    // 多格宽度检查（床占2格）
    const width = item.tileWidth || 1;
    for (let dx = 0; dx < width; dx++) {
      if (!this.canPlaceSingleTile(tx + dx, ty)) return false;
    }

    return true;
  }

  // --- 方块放置（v1.1：增强校验 + 床2格宽）---
  placeBlock(pointer: Phaser.Input.Pointer) {
    const selected = this.inventory.getSelected();
    if (!selected || !selected.placeable) return;
    // 食物不进入放置模式
    if (selected.type === 'food') return;

    const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const tx = Math.floor(worldPoint.x / T);
    const ty = Math.floor(worldPoint.y / T);

    if (!this.canPlace(tx, ty, selected)) return;

    const width = selected.tileWidth || 1;

    if (selected.id === 'bed') {
      // 床特殊处理：左半+右半
      this.setTile(tx, ty, 'bed', 'bed_left');
      this.setTile(tx + 1, ty, 'bed', 'bed_right');
      // 记录配对关系
      const keyL = `${tx},${ty}`;
      const keyR = `${tx + 1},${ty}`;
      this.bedPairs.set(keyL, keyR);
      this.bedPairs.set(keyR, keyL);
    } else if (width === 1) {
      this.setTile(tx, ty, selected.id as TileType);
    }

    this.inventory.useSelected();
    this.drawInventoryUI();
  }

  // --- 放置预览更新（v1.1）---
  updatePlacementPreview() {
    const selected = this.inventory.getSelected();
    const pointer = this.input.activePointer;

    // 没有选中可放置物品，或选中食物时隐藏预览
    if (!selected || !selected.placeable || selected.type === 'food') {
      for (const rect of this.previewRects) rect.setVisible(false);
      return;
    }

    const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const tx = Math.floor(worldPoint.x / T);
    const ty = Math.floor(worldPoint.y / T);

    // 边界检查
    if (tx < 0 || tx >= WORLD_W || ty < 0 || ty >= WORLD_H) {
      for (const rect of this.previewRects) rect.setVisible(false);
      return;
    }

    const width = selected.tileWidth || 1;
    const canPlaceHere = this.canPlace(tx, ty, selected);
    const color = canPlaceHere ? 0x00ff00 : 0xff0000;

    // 显示预览矩形
    for (let i = 0; i < this.previewRects.length; i++) {
      if (i < width) {
        this.previewRects[i]
          .setPosition((tx + i) * T + T / 2, ty * T + T / 2)
          .setFillStyle(color, 0.35)
          .setStrokeStyle(2, color, 0.6)
          .setVisible(true);
      } else {
        this.previewRects[i].setVisible(false);
      }
    }
  }

  // --- 方块破坏（v1.1：水方块不可破坏）---
  tryBreakBlock(pointer: Phaser.Input.Pointer) {
    const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const tx = Math.floor(worldPoint.x / T);
    const ty = Math.floor(worldPoint.y / T);

    if (tx < 0 || tx >= WORLD_W || ty < 0 || ty >= WORLD_H) return;
    if (this.tileMap[ty][tx] === null) return;

    // 检查距离：玩家4格内才能破坏
    const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, tx * T + T / 2, ty * T + T / 2);
    if (dist > T * 4) return;

    // 水方块不可破坏
    if (tx === this.waterBlockTileX && ty === this.waterBlockTileY) return;

    this.breakTarget = { tx, ty };
    this.breakStartTime = this.time.now;
    this.isBreaking = true;
  }

  // --- 攻击 ---
  doAttack() {
    const now = this.time.now;
    if (now - this.lastAttackTime < CONFIG.SWORD.COOLDOWN) return;
    this.lastAttackTime = now;

    this.swordSwing.setVisible(true);
    this.swordSwing.setPosition(
      this.player.x + this.facing * 28,
      this.player.y - 4
    );
    this.swordSwing.setFlipX(this.facing < 0);
    this.time.delayedCall(200, () => this.swordSwing.setVisible(false));

    const attackX = this.player.x + this.facing * (CONFIG.SWORD.RANGE / 2);
    const attackY = this.player.y;

    this.mutants.getChildren().forEach((m) => {
      const mutant = m as Phaser.Physics.Arcade.Sprite;
      const dist = Phaser.Math.Distance.Between(attackX, attackY, mutant.x, mutant.y);
      if (dist < CONFIG.SWORD.RANGE) {
        const mData = (mutant as any)._data;
        mData.hp -= CONFIG.SWORD.DAMAGE;

        const body = mutant.body as Phaser.Physics.Arcade.Body;
        body.setVelocityX(this.facing * 200);
        body.setVelocityY(-100);

        mutant.setTint(0xFF0000);
        this.time.delayedCall(150, () => mutant.clearTint());

        if (mData.hp <= 0) {
          mutant.destroy();
          this.killCount++;
        }
      }
    });
  }

  // --- 水方块交互 ---
  interactWaterBlock() {
    const now = this.time.now;
    if (now < this.waterBlockCooldown) {
      const remaining = Math.ceil((this.waterBlockCooldown - now) / 1000);
      this.showMessage(`水方块冷却中...${remaining}秒`);
      return;
    }

    const dist = Phaser.Math.Distance.Between(
      this.player.x, this.player.y,
      this.waterBlockTileX * T + T / 2,
      this.waterBlockTileY * T + T / 2
    );

    if (dist > CONFIG.WATER_BLOCK.INTERACT_RANGE + T) {
      this.showMessage('离水方块太远了！');
      return;
    }

    const item = getRandomItem();
    const added = this.inventory.addItem(item);
    if (added) {
      this.showMessage(`获得了 ${item.name}！`);
      this.waterBlockCooldown = now + CONFIG.WATER_BLOCK.COOLDOWN;

      this.tweens.add({
        targets: this.waterBlockSprite,
        scaleX: 1.2,
        scaleY: 1.2,
        duration: 150,
        yoyo: true,
      });
    } else {
      this.showMessage('物品栏满了！');
    }
    this.drawInventoryUI();
  }

  // --- 吃食物（v1.1：按E直接消耗）---
  useFood() {
    const selected = this.inventory.getSelected();
    if (!selected || selected.type !== 'food') return;

    const item = this.inventory.useSelected();
    if (!item) return;

    this.survival.eat(item.hungerRestore || 0);

    if (item.speedBoost) {
      this.speedBoostEnd = this.time.now + (item.boostDuration || 3000);
      this.showMessage(`吃了${item.name}！速度提升！`);
    } else {
      this.showMessage(`吃了${item.name}，恢复${item.hungerRestore}%饱食度`);
    }
    this.drawInventoryUI();
  }

  // --- 变异人生成 ---
  spawnMutant() {
    if (this.mutantsSpawnedThisNight >= CONFIG.MUTANT.MAX_PER_NIGHT) return;
    if (this.mutants.getLength() >= CONFIG.MUTANT.MAX_PER_NIGHT) return;

    const side = Math.random() > 0.5 ? 1 : -1;
    const dist = CONFIG.MUTANT.SPAWN_MIN_DIST + Math.random() * (CONFIG.MUTANT.SPAWN_MAX_DIST - CONFIG.MUTANT.SPAWN_MIN_DIST);
    const spawnX = this.player.x + side * dist * T;
    const spawnY = (CONFIG.GROUND_LEVEL - 2) * T;

    if (spawnX < T || spawnX > (WORLD_W - 1) * T) return;

    const mutant = this.physics.add.sprite(spawnX, spawnY, 'mutant_walk1');
    (mutant.body as Phaser.Physics.Arcade.Body).setGravityY(CONFIG.GRAVITY);
    mutant.body!.setSize(CONFIG.MUTANT.WIDTH, CONFIG.MUTANT.HEIGHT);
    mutant.setCollideWorldBounds(true);

    (mutant as any)._data = {
      hp: CONFIG.MUTANT.HP,
      lastAttackTime: 0,
      walkFrame: 0,
      walkTimer: 0,
    };

    this.mutants.add(mutant);
    this.physics.add.collider(mutant, this.blockGroup);
    this.mutantsSpawnedThisNight++;
  }

  // --- 更新变异人AI ---
  updateMutants(delta: number) {
    const mutantSpeed = CONFIG.PLAYER.MOVE_SPEED * CONFIG.MUTANT.SPEED_RATIO;
    const now = this.time.now;

    this.mutants.getChildren().forEach((m) => {
      const mutant = m as Phaser.Physics.Arcade.Sprite;
      const body = mutant.body as Phaser.Physics.Arcade.Body;
      const mData = (mutant as any)._data;

      const dx = this.player.x - mutant.x;
      body.setVelocityX(dx > 0 ? mutantSpeed : -mutantSpeed);
      mutant.setFlipX(dx < 0);

      mData.walkTimer += delta;
      if (mData.walkTimer > 300) {
        mData.walkTimer = 0;
        mData.walkFrame = mData.walkFrame === 0 ? 1 : 0;
        mutant.setTexture(mData.walkFrame === 0 ? 'mutant_walk1' : 'mutant_walk2');
      }

      const dist = Phaser.Math.Distance.Between(mutant.x, mutant.y, this.player.x, this.player.y);
      if (dist < T * 1.5 && now - mData.lastAttackTime > CONFIG.MUTANT.ATTACK_COOLDOWN) {
        mData.lastAttackTime = now;
        const died = this.survival.takeDamage(CONFIG.MUTANT.DAMAGE);

        this.player.setTint(0xFF0000);
        this.time.delayedCall(200, () => this.player.clearTint());
        const knockDir = this.player.x > mutant.x ? 1 : -1;
        (this.player.body as Phaser.Physics.Arcade.Body).setVelocityX(knockDir * 150);
        (this.player.body as Phaser.Physics.Arcade.Body).setVelocityY(-100);

        if (died) this.gameOver();
      }
    });
  }

  // --- 坠落伤害检测 ---
  checkFallDamage() {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const isFalling = body.velocity.y > 50 && !body.blocked.down;

    if (isFalling && !this.wasFalling) {
      this.fallStartY = this.player.y;
    }

    if (!isFalling && this.wasFalling && body.blocked.down) {
      const fallDist = this.player.y - this.fallStartY;
      const fallTiles = fallDist / T;

      if (fallTiles > CONFIG.FALL.DAMAGE_MAX_TILES) {
        this.survival.instantDeath();
        this.showMessage('摔死了！');
        this.gameOver();
      } else if (fallTiles >= CONFIG.FALL.DAMAGE_MIN_TILES) {
        const died = this.survival.takeDamage(CONFIG.FALL.DAMAGE_AMOUNT);
        this.showMessage(`摔伤了！-${CONFIG.FALL.DAMAGE_AMOUNT}HP`);
        this.player.setTint(0xFF0000);
        this.time.delayedCall(300, () => this.player.clearTint());
        if (died) this.gameOver();
      }
    }
    this.wasFalling = isFalling;
  }

  // --- 游戏结束 ---
  gameOver() {
    this.scene.start('GameOverScene', {
      days: this.timeSys.dayCount,
      kills: this.killCount,
    });
  }

  // --- 更新UI ---
  updateUI() {
    this.hpBar.clear();
    this.hpBar.fillStyle(0x333333, 0.8);
    this.hpBar.fillRoundedRect(12, 12, 154, 20, 4);
    this.hpBar.fillStyle(0xEF5350);
    const hpWidth = (this.survival.hp / CONFIG.PLAYER.MAX_HP) * 150;
    this.hpBar.fillRoundedRect(14, 14, hpWidth, 16, 3);
    if (!this.hpBar.getData('label')) {
      const label = this.add.text(16, 14, '❤️', { fontSize: '14px' }).setScrollFactor(0).setDepth(21);
      this.hpBar.setData('label', label);
    }

    this.hungerBar.clear();
    this.hungerBar.fillStyle(0x333333, 0.8);
    this.hungerBar.fillRoundedRect(180, 12, 154, 20, 4);
    this.hungerBar.fillStyle(0xFFA726);
    const hungerWidth = (this.survival.hunger / CONFIG.PLAYER.MAX_HUNGER) * 150;
    this.hungerBar.fillRoundedRect(182, 14, hungerWidth, 16, 3);
    if (!this.hungerBar.getData('label')) {
      const label = this.add.text(184, 14, '🍖', { fontSize: '14px' }).setScrollFactor(0).setDepth(21);
      this.hungerBar.setData('label', label);
    }

    this.dayText.setText(`Day ${this.timeSys.dayCount}`);
    this.timeText.setText(this.timeSys.getTimeString());
  }

  // ========================
  // 主更新循环
  // ========================
  update(_time: number, delta: number) {
    if (this.survival.isDead) return;

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const isOnGround = body.blocked.down;
    const hasSpeedBoost = this.time.now < this.speedBoostEnd;
    const moveSpeed = CONFIG.PLAYER.MOVE_SPEED * (hasSpeedBoost ? 1.5 : 1);

    // --- 移动 ---
    let vx = 0;
    if (this.keys.left.isDown || this.keys.arrowLeft.isDown) {
      vx = -moveSpeed;
      this.facing = -1;
      this.player.setFlipX(true);
    } else if (this.keys.right.isDown || this.keys.arrowRight.isDown) {
      vx = moveSpeed;
      this.facing = 1;
      this.player.setFlipX(false);
    }
    body.setVelocityX(vx);

    // 走路动画
    if (vx !== 0 && isOnGround) {
      this.walkTimer += delta;
      if (this.walkTimer > 200) {
        this.walkTimer = 0;
        this.playerWalkFrame = this.playerWalkFrame === 0 ? 1 : 0;
        this.player.setTexture(this.playerWalkFrame === 0 ? 'player_walk1' : 'player_walk2');
      }
    }

    // 跳跃
    if ((this.keys.jump.isDown || this.keys.up.isDown || this.keys.arrowUp.isDown) && isOnGround) {
      body.setVelocityY(CONFIG.PLAYER.JUMP_VELOCITY);
    }

    // 坠落伤害
    this.checkFallDamage();

    // --- 交互（E键）---
    if (Phaser.Input.Keyboard.JustDown(this.keys.interact)) {
      // 先检测水方块距离
      const dist = Phaser.Math.Distance.Between(
        this.player.x, this.player.y,
        this.waterBlockTileX * T + T / 2,
        this.waterBlockTileY * T + T / 2
      );
      if (dist < CONFIG.WATER_BLOCK.INTERACT_RANGE + T) {
        this.interactWaterBlock();
      } else {
        // 手持食物按E直接吃掉（v1.1）
        this.useFood();
      }
    }

    // --- 攻击 ---
    const leftDown = this.input.activePointer.isDown && this.input.activePointer.leftButtonDown();
    if (Phaser.Input.Keyboard.JustDown(this.keys.attack) || (leftDown && !this.isBreaking)) {
      if (leftDown) {
        const pointer = this.input.activePointer;
        const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
        const tx = Math.floor(worldPoint.x / T);
        const ty = Math.floor(worldPoint.y / T);

        // 水方块不可破坏（v1.1）
        const isWaterBlock = (tx === this.waterBlockTileX && ty === this.waterBlockTileY);

        if (tx >= 0 && tx < WORLD_W && ty >= 0 && ty < WORLD_H
            && this.tileMap[ty][tx] !== null && !isWaterBlock) {
          if (!this.isBreaking) {
            this.tryBreakBlock(pointer);
          }
        } else if (!isWaterBlock) {
          this.doAttack();
        }
      } else {
        this.doAttack();
      }
    }

    // 长按破坏方块
    if (this.isBreaking && leftDown) {
      const elapsed = this.time.now - this.breakStartTime;
      if (elapsed >= CONFIG.BLOCK.BREAK_TIME && this.breakTarget) {
        const { tx, ty } = this.breakTarget;
        const tileType = this.tileMap[ty][tx];

        // 双重检查水方块不可破坏
        if (tx === this.waterBlockTileX && ty === this.waterBlockTileY) {
          this.isBreaking = false;
          this.breakTarget = null;
          return;
        }

        // 如果是床，清除配对的另一半
        const key = `${tx},${ty}`;
        const pairedKey = this.bedPairs.get(key);
        if (pairedKey) {
          const [px, py] = pairedKey.split(',').map(Number);
          // 清除配对的那一半
          this.clearTile(px, py);
          // 清除配对记录
          this.bedPairs.delete(key);
          this.bedPairs.delete(pairedKey);
        }

        // 回收物品（床只回收一个，不管破坏哪半）
        if (tileType && ITEMS[tileType]) {
          this.inventory.addItem(ITEMS[tileType]);
          this.drawInventoryUI();
        }
        this.clearTile(tx, ty);
        this.blockGroup.refresh();
        this.isBreaking = false;
        this.breakTarget = null;
        this.showMessage('方块已回收！');
      }
    } else {
      this.isBreaking = false;
      this.breakTarget = null;
    }

    // --- 放置预览（v1.1）---
    this.updatePlacementPreview();

    // --- 时间系统 ---
    this.timeSys.update(delta);
    this.nightOverlay.setAlpha(this.timeSys.getNightAlpha());

    // --- 变异人生成（夜间） ---
    if (this.timeSys.isNight) {
      const now = this.time.now;
      if (now - this.lastMutantSpawnTime > 15000) {
        this.lastMutantSpawnTime = now;
        this.spawnMutant();
      }
    }

    // --- 更新变异人 ---
    this.updateMutants(delta);

    // --- 云朵移动 ---
    this.clouds.forEach((cloud, i) => {
      cloud.x += (0.2 + i * 0.05);
      if (cloud.x > WORLD_W * T + 100) {
        cloud.x = -100;
        cloud.y = 40 + Math.random() * 100;
      }
    });

    // --- UI更新 ---
    this.updateUI();

    // --- 消息淡出 ---
    if (this.messageTimer > 0) {
      this.messageTimer -= delta;
      if (this.messageTimer <= 0) {
        this.tweens.add({
          targets: this.messageText,
          alpha: 0,
          duration: 500,
        });
      }
    }
  }
}
