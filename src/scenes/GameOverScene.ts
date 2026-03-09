// ========================================
// 游戏结束/结算画面
// ========================================

import Phaser from 'phaser';
import { CONFIG } from '../data/config';

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameOverScene' });
  }

  create(data: { days: number; kills: number }) {
    const cx = CONFIG.GAME_WIDTH / 2;
    const cy = CONFIG.GAME_HEIGHT / 2;

    // 半透明背景
    this.add.rectangle(cx, cy, CONFIG.GAME_WIDTH, CONFIG.GAME_HEIGHT, 0x000000, 0.7);

    // 标题
    this.add.text(cx, cy - 120, '游戏结束', {
      fontSize: '48px',
      fontFamily: 'monospace',
      color: '#FF6B6B',
      stroke: '#000000',
      strokeThickness: 6,
    }).setOrigin(0.5);

    // 星星装饰
    this.add.text(cx, cy - 70, '⭐ 结算 ⭐', {
      fontSize: '24px',
      fontFamily: 'monospace',
      color: '#FFD54F',
    }).setOrigin(0.5);

    // 存活天数
    this.add.text(cx, cy - 20, `存活天数：${data.days} 天`, {
      fontSize: '28px',
      fontFamily: 'monospace',
      color: '#FFFFFF',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5);

    // 击杀数
    this.add.text(cx, cy + 30, `击杀变异人：${data.kills} 只`, {
      fontSize: '28px',
      fontFamily: 'monospace',
      color: '#FFFFFF',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5);

    // 重新开始按钮
    const btnBg = this.add.rectangle(cx, cy + 110, 240, 50, 0x4CAF50, 0.9)
      .setInteractive({ useHandCursor: true });

    const btnText = this.add.text(cx, cy + 110, '🔄 重新开始', {
      fontSize: '24px',
      fontFamily: 'monospace',
      color: '#FFFFFF',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5);

    // hover效果
    btnBg.on('pointerover', () => {
      btnBg.setFillStyle(0x66BB6A, 1);
      btnText.setScale(1.1);
    });
    btnBg.on('pointerout', () => {
      btnBg.setFillStyle(0x4CAF50, 0.9);
      btnText.setScale(1);
    });
    btnBg.on('pointerdown', () => {
      this.scene.start('BootScene');
    });

    // 任意键重新开始
    this.input.keyboard!.on('keydown', () => {
      this.scene.start('BootScene');
    });
  }
}
