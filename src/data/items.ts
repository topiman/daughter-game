// ========================================
// 物品定义 + 水方块权重表
// ========================================

export type ItemType = 'block' | 'food' | 'weapon' | 'furniture' | 'special';

export interface ItemDef {
  id: string;
  name: string;
  type: ItemType;
  placeable: boolean;
  weight: number;       // 水方块获取权重
  stackable: boolean;
  maxStack: number;
  hungerRestore?: number;  // 食物恢复饥饿百分比
  speedBoost?: number;     // 速度加成倍数
  boostDuration?: number;  // 加成持续时间ms
  tileWidth?: number;      // 放置占几格宽（默认1）
}

export const ITEMS: Record<string, ItemDef> = {
  // --- 方块类 ---
  grass_block: {
    id: 'grass_block',
    name: '草方块',
    type: 'block',
    placeable: true,
    weight: 30,
    stackable: true,
    maxStack: 64,
  },
  dirt_block: {
    id: 'dirt_block',
    name: '干土地',
    type: 'block',
    placeable: true,
    weight: 30,
    stackable: true,
    maxStack: 64,
  },
  wood_block: {
    id: 'wood_block',
    name: '木头方块',
    type: 'block',
    placeable: true,
    weight: 15,
    stackable: true,
    maxStack: 64,
  },

  // --- 家具类 ---
  bed: {
    id: 'bed',
    name: '床',
    type: 'furniture',
    placeable: true,
    weight: 5,
    stackable: true,
    maxStack: 4,
    tileWidth: 2,
  },
  sofa: {
    id: 'sofa',
    name: '沙发',
    type: 'furniture',
    placeable: true,
    weight: 5,
    stackable: true,
    maxStack: 4,
  },
  lamp: {
    id: 'lamp',
    name: '路灯',
    type: 'furniture',
    placeable: true,
    weight: 5,
    stackable: true,
    maxStack: 4,
  },

  // --- 食物类 ---
  bread: {
    id: 'bread',
    name: '面包',
    type: 'food',
    placeable: false,
    weight: 30,
    stackable: true,
    maxStack: 16,
    hungerRestore: 30,
  },
  noodle: {
    id: 'noodle',
    name: '面条',
    type: 'food',
    placeable: false,
    weight: 15,
    stackable: true,
    maxStack: 16,
    hungerRestore: 40,
  },
  icecream: {
    id: 'icecream',
    name: '冰淇淋',
    type: 'food',
    placeable: false,
    weight: 15,
    stackable: true,
    maxStack: 16,
    hungerRestore: 20,
    speedBoost: 1.5,
    boostDuration: 3000,
  },
  cake: {
    id: 'cake',
    name: '小蛋糕',
    type: 'food',
    placeable: false,
    weight: 5,
    stackable: true,
    maxStack: 16,
    hungerRestore: 50,
  },

  // --- 特殊 ---
  dog: {
    id: 'dog',
    name: '小狗',
    type: 'special',
    placeable: true,
    weight: 3,
    stackable: false,
    maxStack: 1,
  },
};

// 加权随机抽取
export function getRandomItem(): ItemDef {
  const entries = Object.values(ITEMS);
  const totalWeight = entries.reduce((sum, item) => sum + item.weight, 0);
  let rand = Math.random() * totalWeight;
  for (const item of entries) {
    rand -= item.weight;
    if (rand <= 0) return item;
  }
  return entries[entries.length - 1];
}
