// ========================================
// 物品栏系统：8格快捷栏
// ========================================

import { CONFIG } from '../data/config';
import type { ItemDef } from '../data/items';

export interface InventorySlot {
  item: ItemDef | null;
  count: number;
}

export class InventorySystem {
  slots: InventorySlot[];
  selectedIndex: number = 0;

  constructor() {
    this.slots = Array.from({ length: CONFIG.INVENTORY.SLOTS }, () => ({
      item: null,
      count: 0,
    }));
  }

  // 添加物品到物品栏，返回是否成功
  addItem(itemDef: ItemDef): boolean {
    // 先找已有的同类堆叠
    for (const slot of this.slots) {
      if (slot.item && slot.item.id === itemDef.id && slot.item.stackable && slot.count < slot.item.maxStack) {
        slot.count++;
        return true;
      }
    }
    // 找空槽
    for (const slot of this.slots) {
      if (!slot.item) {
        slot.item = itemDef;
        slot.count = 1;
        return true;
      }
    }
    return false; // 满了
  }

  // 使用/消耗当前选中的物品
  useSelected(): ItemDef | null {
    const slot = this.slots[this.selectedIndex];
    if (!slot.item) return null;
    const item = slot.item;
    slot.count--;
    if (slot.count <= 0) {
      slot.item = null;
      slot.count = 0;
    }
    return item;
  }

  // 获取当前选中物品（不消耗）
  getSelected(): ItemDef | null {
    return this.slots[this.selectedIndex]?.item ?? null;
  }

  // 获取选中槽
  getSelectedSlot(): InventorySlot {
    return this.slots[this.selectedIndex];
  }

  // 切换选中
  select(index: number) {
    if (index >= 0 && index < CONFIG.INVENTORY.SLOTS) {
      this.selectedIndex = index;
    }
  }

  // 滚轮切换
  scrollSelect(delta: number) {
    this.selectedIndex = (this.selectedIndex + delta + CONFIG.INVENTORY.SLOTS) % CONFIG.INVENTORY.SLOTS;
  }

  // 重置
  reset() {
    for (const slot of this.slots) {
      slot.item = null;
      slot.count = 0;
    }
    this.selectedIndex = 0;
  }
}
