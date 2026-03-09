// ========================================
// 昼夜循环系统
// 1游戏天 = 现实8分钟（白天5分 + 夜晚3分）
// ========================================

import { CONFIG } from '../data/config';

export class TimeSystem {
  dayCount: number = 1;
  timeInDay: number = 0;           // 当前天内经过的ms
  totalElapsed: number = 0;
  isNight: boolean = false;

  // 昼夜事件回调
  onNewDay?: () => void;
  onNightStart?: () => void;
  onDayStart?: () => void;

  private _wasNight = false;

  update(delta: number) {
    this.totalElapsed += delta;
    this.timeInDay += delta;

    // 新的一天
    if (this.timeInDay >= CONFIG.TIME.DAY_DURATION_MS) {
      this.timeInDay -= CONFIG.TIME.DAY_DURATION_MS;
      this.dayCount++;
      this.onNewDay?.();
    }

    // 判断昼夜
    const dayMs = CONFIG.TIME.DAY_DURATION_MS * CONFIG.TIME.DAY_PORTION;
    this.isNight = this.timeInDay >= dayMs;

    // 事件触发
    if (this.isNight && !this._wasNight) {
      this.onNightStart?.();
    } else if (!this.isNight && this._wasNight) {
      this.onDayStart?.();
    }
    this._wasNight = this.isNight;
  }

  // 获取夜晚遮罩alpha（0=白天, 0.6=最暗）
  getNightAlpha(): number {
    const dayMs = CONFIG.TIME.DAY_DURATION_MS * CONFIG.TIME.DAY_PORTION;
    if (!this.isNight) {
      // 白天，黄昏前30秒开始渐暗
      const transitionStart = dayMs - 30000;
      if (this.timeInDay > transitionStart) {
        return ((this.timeInDay - transitionStart) / 30000) * 0.5;
      }
      return 0;
    } else {
      // 夜晚
      const nightElapsed = this.timeInDay - dayMs;
      const nightTotal = CONFIG.TIME.DAY_DURATION_MS * CONFIG.TIME.NIGHT_PORTION;
      // 黎明前30秒渐亮
      const dawnStart = nightTotal - 30000;
      if (nightElapsed < 10000) {
        // 入夜渐暗
        return 0.5 + (nightElapsed / 10000) * 0.1;
      } else if (nightElapsed > dawnStart) {
        return 0.6 * (1 - (nightElapsed - dawnStart) / 30000);
      }
      return 0.6;
    }
  }

  // 获取游戏内时间字符串
  getTimeString(): string {
    const progress = this.timeInDay / CONFIG.TIME.DAY_DURATION_MS;
    const totalHours = progress * 24;
    const hour = Math.floor((totalHours + 6) % 24); // 从6点开始
    const minute = Math.floor((totalHours % 1) * 60);
    const h = hour > 12 ? hour - 12 : (hour === 0 ? 12 : hour);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    return `${h}:${minute.toString().padStart(2, '0')} ${ampm}`;
  }

  reset() {
    this.dayCount = 1;
    this.timeInDay = 0;
    this.totalElapsed = 0;
    this.isNight = false;
    this._wasNight = false;
  }
}
