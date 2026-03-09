// ========================================
// 用 Canvas API 绘制所有像素风 sprite
// 不依赖任何外部图片文件
// ========================================

import Phaser from 'phaser';

const T = 32; // tile size

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [canvas, ctx];
}

// 画一个像素点（实际为2x2或1x1）
function px(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, size = 2) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, size, size);
}

// --- 方块贴图 ---
function drawGrassBlock(ctx: CanvasRenderingContext2D) {
  // 泥土底
  ctx.fillStyle = '#8B6914';
  ctx.fillRect(0, 0, T, T);
  // 草皮顶（上方8px）
  ctx.fillStyle = '#4CAF50';
  ctx.fillRect(0, 0, T, 10);
  // 深色草纹理
  ctx.fillStyle = '#388E3C';
  for (let i = 0; i < 6; i++) {
    px(ctx, Math.random() * 28, Math.random() * 8, '#388E3C', 2);
  }
  // 泥土纹理
  for (let i = 0; i < 4; i++) {
    px(ctx, Math.random() * 28, 12 + Math.random() * 16, '#7A5B0B', 2);
  }
}

function drawDirtBlock(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#8B6914';
  ctx.fillRect(0, 0, T, T);
  for (let i = 0; i < 8; i++) {
    px(ctx, Math.random() * 28, Math.random() * 28, '#7A5B0B', 3);
  }
  for (let i = 0; i < 4; i++) {
    px(ctx, Math.random() * 28, Math.random() * 28, '#9B7924', 2);
  }
}

function drawWoodBlock(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#A0522D';
  ctx.fillRect(0, 0, T, T);
  // 木纹
  ctx.fillStyle = '#8B4513';
  for (let y = 0; y < T; y += 6) {
    ctx.fillRect(0, y, T, 2);
  }
  for (let i = 0; i < 3; i++) {
    px(ctx, Math.random() * 28, Math.random() * 28, '#6B3410', 3);
  }
}

function drawWaterBlock(ctx: CanvasRenderingContext2D) {
  // 半透明蓝水 + 闪光
  ctx.fillStyle = '#4FC3F7';
  ctx.fillRect(0, 0, T, T);
  ctx.fillStyle = '#29B6F6';
  ctx.fillRect(2, 2, T - 4, T - 4);
  // 波纹
  ctx.fillStyle = '#81D4FA';
  ctx.fillRect(4, 8, 8, 2);
  ctx.fillRect(16, 14, 10, 2);
  ctx.fillRect(6, 20, 12, 2);
  // 闪光
  ctx.fillStyle = '#E1F5FE';
  ctx.fillRect(6, 4, 4, 4);
  ctx.fillRect(22, 10, 3, 3);
  // 边框
  ctx.strokeStyle = '#0288D1';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, T - 2, T - 2);
}

// --- 玩家（可爱大头小人）---
function drawPlayer(ctx: CanvasRenderingContext2D, frame: number) {
  // 身体（蓝色衣服）
  ctx.fillStyle = '#5C6BC0';
  ctx.fillRect(8, 16, 16, 10);

  // 腿
  ctx.fillStyle = '#3949AB';
  if (frame === 0) {
    ctx.fillRect(9, 26, 5, 6);
    ctx.fillRect(18, 26, 5, 6);
  } else {
    ctx.fillRect(7, 26, 5, 6);
    ctx.fillRect(20, 26, 5, 6);
  }

  // 头（大头！）
  ctx.fillStyle = '#FFCC80';
  ctx.fillRect(6, 2, 20, 16);

  // 头发
  ctx.fillStyle = '#5D4037';
  ctx.fillRect(6, 0, 20, 6);
  ctx.fillRect(4, 2, 4, 8);

  // 眼睛
  ctx.fillStyle = '#212121';
  ctx.fillRect(10, 8, 4, 4);
  ctx.fillRect(18, 8, 4, 4);
  // 眼白
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(11, 9, 2, 2);
  ctx.fillRect(19, 9, 2, 2);

  // 嘴巴（微笑）
  ctx.fillStyle = '#E57373';
  ctx.fillRect(13, 14, 6, 2);

  // 腮红
  ctx.fillStyle = '#FFAB91';
  ctx.fillRect(7, 12, 3, 2);
  ctx.fillRect(22, 12, 3, 2);
}

// --- 变异人（绿色搞怪可爱）---
function drawMutant(ctx: CanvasRenderingContext2D, frame: number) {
  // 身体
  ctx.fillStyle = '#66BB6A';
  ctx.fillRect(8, 16, 16, 10);

  // 腿
  ctx.fillStyle = '#43A047';
  if (frame === 0) {
    ctx.fillRect(9, 26, 5, 6);
    ctx.fillRect(18, 26, 5, 6);
  } else {
    ctx.fillRect(7, 26, 5, 6);
    ctx.fillRect(20, 26, 5, 6);
  }

  // 头
  ctx.fillStyle = '#A5D6A7';
  ctx.fillRect(5, 1, 22, 17);

  // 大眼睛（搞怪）
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(8, 5, 7, 7);
  ctx.fillRect(17, 5, 7, 7);
  // 瞳孔（大小不一样更搞怪）
  ctx.fillStyle = '#212121';
  ctx.fillRect(10, 7, 4, 4);
  ctx.fillRect(20, 6, 3, 5);

  // 搞怪嘴巴（波浪形）
  ctx.fillStyle = '#E57373';
  ctx.fillRect(10, 14, 3, 3);
  ctx.fillRect(15, 13, 3, 3);
  ctx.fillRect(20, 14, 3, 3);

  // 小角
  ctx.fillStyle = '#43A047';
  ctx.fillRect(8, -1, 4, 4);
  ctx.fillRect(20, -1, 4, 4);
}

// --- 剑 ---
function drawSword(ctx: CanvasRenderingContext2D) {
  // 剑刃
  ctx.fillStyle = '#B0BEC5';
  ctx.fillRect(13, 2, 6, 18);
  // 剑尖
  ctx.fillStyle = '#CFD8DC';
  ctx.fillRect(14, 0, 4, 4);
  // 剑柄
  ctx.fillStyle = '#795548';
  ctx.fillRect(12, 20, 8, 4);
  // 护手
  ctx.fillStyle = '#FFD54F';
  ctx.fillRect(10, 19, 12, 3);
  // 剑柄底
  ctx.fillStyle = '#5D4037';
  ctx.fillRect(14, 24, 4, 4);
}

// --- 食物图标 ---
function drawBread(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#DEB887';
  ctx.fillRect(6, 10, 20, 14);
  ctx.fillStyle = '#D2A05A';
  ctx.fillRect(4, 12, 24, 10);
  ctx.fillStyle = '#F5DEB3';
  ctx.fillRect(8, 12, 16, 4);
}

function drawNoodle(ctx: CanvasRenderingContext2D) {
  // 碗
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(4, 14, 24, 14);
  ctx.fillStyle = '#E0E0E0';
  ctx.fillRect(6, 16, 20, 10);
  // 面条
  ctx.fillStyle = '#FFF9C4';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(8 + i * 3, 10, 2, 10);
  }
  // 筷子
  ctx.fillStyle = '#795548';
  ctx.fillRect(20, 4, 2, 16);
  ctx.fillRect(23, 4, 2, 16);
}

function drawIcecream(ctx: CanvasRenderingContext2D) {
  // 甜筒
  ctx.fillStyle = '#DEB887';
  ctx.fillRect(12, 16, 8, 14);
  ctx.fillRect(14, 28, 4, 4);
  // 冰淇淋球
  ctx.fillStyle = '#F48FB1';
  ctx.fillRect(8, 6, 16, 12);
  ctx.fillStyle = '#F06292';
  ctx.fillRect(10, 8, 12, 8);
  // 高光
  ctx.fillStyle = '#FCE4EC';
  ctx.fillRect(10, 7, 4, 3);
}

function drawCake(ctx: CanvasRenderingContext2D) {
  // 蛋糕底
  ctx.fillStyle = '#FFCC80';
  ctx.fillRect(6, 14, 20, 14);
  // 奶油
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(6, 12, 20, 6);
  // 草莓
  ctx.fillStyle = '#EF5350';
  ctx.fillRect(12, 6, 8, 8);
  ctx.fillStyle = '#C62828';
  ctx.fillRect(14, 4, 4, 4);
  // 装饰
  ctx.fillStyle = '#FFD54F';
  ctx.fillRect(8, 18, 4, 2);
  ctx.fillRect(20, 18, 4, 2);
}

// --- 家具：床（左半）---
function drawBedLeft(ctx: CanvasRenderingContext2D) {
  // 床架
  ctx.fillStyle = '#8D6E63';
  ctx.fillRect(0, 18, T, 14);
  // 床垫
  ctx.fillStyle = '#EF9A9A';
  ctx.fillRect(2, 10, T - 2, 10);
  // 枕头
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(4, 6, 12, 8);
  ctx.fillStyle = '#E0E0E0';
  ctx.fillRect(5, 7, 10, 6);
  // 床头板
  ctx.fillStyle = '#6D4C41';
  ctx.fillRect(0, 2, 4, 28);
  // 床腿
  ctx.fillStyle = '#5D4037';
  ctx.fillRect(0, 28, 4, 4);
}

// --- 家具：床（右半）---
function drawBedRight(ctx: CanvasRenderingContext2D) {
  // 床架
  ctx.fillStyle = '#8D6E63';
  ctx.fillRect(0, 18, T, 14);
  // 床垫
  ctx.fillStyle = '#EF9A9A';
  ctx.fillRect(0, 10, T - 2, 10);
  // 被子
  ctx.fillStyle = '#E57373';
  ctx.fillRect(2, 8, T - 6, 12);
  ctx.fillStyle = '#EF5350';
  ctx.fillRect(4, 10, T - 10, 8);
  // 床尾板
  ctx.fillStyle = '#6D4C41';
  ctx.fillRect(T - 4, 6, 4, 24);
  // 床腿
  ctx.fillStyle = '#5D4037';
  ctx.fillRect(T - 4, 28, 4, 4);
}

// --- 家具：床（物品图标）---
function drawBed(ctx: CanvasRenderingContext2D) {
  // 缩略版的床
  ctx.fillStyle = '#8D6E63';
  ctx.fillRect(2, 18, 28, 10);
  ctx.fillStyle = '#EF9A9A';
  ctx.fillRect(4, 12, 24, 8);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(5, 8, 8, 6);
  ctx.fillStyle = '#E57373';
  ctx.fillRect(16, 10, 10, 8);
  ctx.fillStyle = '#6D4C41';
  ctx.fillRect(2, 6, 3, 22);
  ctx.fillRect(27, 10, 3, 18);
}

// --- 家具：沙发 ---
function drawSofa(ctx: CanvasRenderingContext2D) {
  // 坐垫
  ctx.fillStyle = '#7E57C2';
  ctx.fillRect(4, 12, 24, 12);
  // 靠背
  ctx.fillStyle = '#5E35B1';
  ctx.fillRect(2, 4, 28, 12);
  // 扶手
  ctx.fillStyle = '#4527A0';
  ctx.fillRect(0, 6, 6, 18);
  ctx.fillRect(26, 6, 6, 18);
  // 坐垫纹理
  ctx.fillStyle = '#9575CD';
  ctx.fillRect(10, 14, 12, 4);
  // 腿
  ctx.fillStyle = '#5D4037';
  ctx.fillRect(4, 24, 4, 8);
  ctx.fillRect(24, 24, 4, 8);
}

// --- 家具：路灯 ---
function drawLamp(ctx: CanvasRenderingContext2D) {
  // 灯柱
  ctx.fillStyle = '#78909C';
  ctx.fillRect(14, 8, 4, 22);
  // 灯头
  ctx.fillStyle = '#FFD54F';
  ctx.fillRect(8, 2, 16, 8);
  ctx.fillStyle = '#FFF9C4';
  ctx.fillRect(10, 3, 12, 5);
  // 灯光效果
  ctx.fillStyle = 'rgba(255, 235, 59, 0.3)';
  ctx.fillRect(6, 0, 20, 10);
  // 底座
  ctx.fillStyle = '#546E7A';
  ctx.fillRect(10, 28, 12, 4);
}

// --- 特殊：小狗 ---
function drawDog(ctx: CanvasRenderingContext2D) {
  // 身体
  ctx.fillStyle = '#D4A574';
  ctx.fillRect(6, 14, 18, 10);
  // 头
  ctx.fillStyle = '#C49464';
  ctx.fillRect(18, 6, 12, 12);
  // 耳朵
  ctx.fillStyle = '#A0724A';
  ctx.fillRect(20, 2, 4, 6);
  ctx.fillRect(26, 2, 4, 6);
  // 眼睛
  ctx.fillStyle = '#212121';
  ctx.fillRect(22, 9, 3, 3);
  ctx.fillRect(27, 9, 3, 3);
  // 鼻子
  ctx.fillStyle = '#5D4037';
  ctx.fillRect(28, 13, 3, 2);
  // 腿
  ctx.fillStyle = '#B8845A';
  ctx.fillRect(8, 24, 4, 6);
  ctx.fillRect(18, 24, 4, 6);
  // 尾巴
  ctx.fillStyle = '#D4A574';
  ctx.fillRect(2, 12, 6, 4);
  ctx.fillRect(0, 10, 4, 4);
}

// --- 云朵 ---
function drawCloud(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#FFFFFF';
  // 主体
  ctx.fillRect(8, 12, 48, 16);
  // 上部圆弧（像素风）
  ctx.fillRect(16, 4, 16, 12);
  ctx.fillRect(36, 6, 12, 10);
  ctx.fillRect(12, 8, 8, 8);
  // 半透明边缘
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillRect(4, 14, 8, 10);
  ctx.fillRect(52, 14, 8, 10);
}

// 注册所有贴图到 Phaser
export function generateTextures(scene: Phaser.Scene): void {
  const textures: [string, (ctx: CanvasRenderingContext2D, frame?: number) => void, number, number, number?][] = [
    ['grass_block', drawGrassBlock, T, T],
    ['dirt_block', drawDirtBlock, T, T],
    ['wood_block', drawWoodBlock, T, T],
    ['water_block', drawWaterBlock, T, T],
    ['player_walk1', (ctx) => drawPlayer(ctx, 0), T, T],
    ['player_walk2', (ctx) => drawPlayer(ctx, 1), T, T],
    ['mutant_walk1', (ctx) => drawMutant(ctx, 0), T, T],
    ['mutant_walk2', (ctx) => drawMutant(ctx, 1), T, T],
    ['sword', drawSword, T, T],
    ['bread', drawBread, T, T],
    ['noodle', drawNoodle, T, T],
    ['icecream', drawIcecream, T, T],
    ['cake', drawCake, T, T],
    ['bed', drawBed, T, T],
    ['bed_left', drawBedLeft, T, T],
    ['bed_right', drawBedRight, T, T],
    ['sofa', drawSofa, T, T],
    ['lamp', drawLamp, T, T],
    ['dog', drawDog, T, T],
    ['cloud', drawCloud, 64, 32],
  ];

  for (const [key, drawFn, w, h] of textures) {
    if (scene.textures.exists(key)) continue;
    const [canvas, ctx] = createCanvas(w, h);
    drawFn(ctx, 0);
    scene.textures.addCanvas(key, canvas);
  }

  // 生成挥剑动画帧 (横向剑)
  if (!scene.textures.exists('sword_swing')) {
    const [canvas, ctx] = createCanvas(48, 16);
    ctx.fillStyle = '#B0BEC5';
    ctx.fillRect(0, 4, 40, 8);
    ctx.fillStyle = '#CFD8DC';
    ctx.fillRect(36, 2, 12, 12);
    ctx.fillStyle = '#FFD54F';
    ctx.fillRect(0, 2, 4, 12);
    scene.textures.addCanvas('sword_swing', canvas);
  }

  // HP bar particle
  if (!scene.textures.exists('particle_red')) {
    const [canvas, ctx] = createCanvas(4, 4);
    ctx.fillStyle = '#FF0000';
    ctx.fillRect(0, 0, 4, 4);
    scene.textures.addCanvas('particle_red', canvas);
  }
}
