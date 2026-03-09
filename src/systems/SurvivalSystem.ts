// ========================================
// 生存系统：饥饿/血量管理
// ========================================

import { CONFIG } from '../data/config';

export class SurvivalSystem {
  hp: number = CONFIG.PLAYER.MAX_HP;
  hunger: number = CONFIG.PLAYER.MAX_HUNGER;
  isDead: boolean = false;

  // 每游戏天结算一次
  onNewDay() {
    if (this.isDead) return;

    // 饥饿值下降
    this.hunger = Math.max(0, this.hunger - CONFIG.SURVIVAL.HUNGER_PER_DAY);

    // 饥饿归零掉血
    if (this.hunger <= 0) {
      this.takeDamage(CONFIG.SURVIVAL.STARVE_HP_PER_DAY);
    }

    // 吃饱自然回血
    if (this.hunger > CONFIG.SURVIVAL.HEAL_THRESHOLD) {
      this.hp = Math.min(CONFIG.PLAYER.MAX_HP, this.hp + CONFIG.SURVIVAL.HEAL_HP_PER_DAY);
    }
  }

  // 受到伤害
  takeDamage(amount: number): boolean {
    if (this.isDead) return false;
    this.hp = Math.max(0, this.hp - amount);
    if (this.hp <= 0) {
      this.isDead = true;
      return true; // 死了
    }
    return false;
  }

  // 吃食物
  eat(hungerRestore: number) {
    this.hunger = Math.min(CONFIG.PLAYER.MAX_HUNGER, this.hunger + hungerRestore);
  }

  // 即死
  instantDeath() {
    this.hp = 0;
    this.isDead = true;
  }

  reset() {
    this.hp = CONFIG.PLAYER.MAX_HP;
    this.hunger = CONFIG.PLAYER.MAX_HUNGER;
    this.isDead = false;
  }
}
