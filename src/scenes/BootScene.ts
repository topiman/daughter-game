// ========================================
// 启动场景：生成所有贴图资源
// ========================================

import Phaser from 'phaser';
import { generateTextures } from '../data/textures';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create() {
    generateTextures(this);
    this.scene.start('GameScene');
  }
}
