/**
 * Crafting system — combine 2 items to make new ones.
 * Recipes are order-independent (wood + stone = stone + wood).
 */

export interface CraftingRecipe {
  id: string
  input1: string
  input2: string
  output: string
  outputCount: number
  emoji: string
  name: string
  description: string
}

// All crafting recipes
export const RECIPES: CraftingRecipe[] = [
  {
    id: 'planks',
    input1: 'wood', input2: 'wood',
    output: 'planks', outputCount: 4,
    emoji: '🪵', name: 'Wooden Planks',
    description: 'Basic building material',
  },
  {
    id: 'brick',
    input1: 'stone', input2: 'stone',
    output: 'brick', outputCount: 2,
    emoji: '🧱', name: 'Stone Bricks',
    description: 'Strong building blocks',
  },
  {
    id: 'glass',
    input1: 'sand', input2: 'sand',
    output: 'glass', outputCount: 2,
    emoji: '🪟', name: 'Glass',
    description: 'See-through blocks!',
  },
  {
    id: 'torch',
    input1: 'wood', input2: 'stone',
    output: 'torch', outputCount: 4,
    emoji: '🔦', name: 'Torch',
    description: 'Lights up dark places',
  },
  {
    id: 'iron_ingot',
    input1: 'iron_ore', input2: 'wood',
    output: 'iron_ingot', outputCount: 1,
    emoji: '🪨', name: 'Iron Ingot',
    description: 'Smelted iron — very useful!',
  },
  {
    id: 'gold_ingot',
    input1: 'gold_ore', input2: 'wood',
    output: 'gold_ingot', outputCount: 1,
    emoji: '🥇', name: 'Gold Ingot',
    description: 'Precious golden metal!',
  },
  {
    id: 'copper_ingot',
    input1: 'copper_ore', input2: 'wood',
    output: 'copper_ingot', outputCount: 1,
    emoji: '🟤', name: 'Copper Ingot',
    description: 'Smelted copper — starter metal!',
  },
  {
    id: 'bookshelf',
    input1: 'planks', input2: 'leaves',
    output: 'bookshelf', outputCount: 1,
    emoji: '📚', name: 'Bookshelf',
    description: 'Store knowledge!',
  },
  {
    id: 'fence',
    input1: 'planks', input2: 'stone',
    output: 'fence', outputCount: 4,
    emoji: '🏗️', name: 'Fence',
    description: 'Keep things in or out (planks + stone)',
  },
  {
    id: 'ladder',
    input1: 'planks', input2: 'wood',
    output: 'ladder', outputCount: 3,
    emoji: '🪜', name: 'Ladder',
    description: 'Climb up high! (planks + wood)',
  },
  {
    id: 'gold_block',
    input1: 'gold_ingot', input2: 'gold_ingot',
    output: 'gold_block', outputCount: 1,
    emoji: '💛', name: 'Gold Block',
    description: 'A solid block of gold!',
  },
  {
    id: 'iron_block',
    input1: 'iron_ingot', input2: 'iron_ingot',
    output: 'iron_block', outputCount: 1,
    emoji: '⬜', name: 'Iron Block',
    description: 'A solid block of iron!',
  },
  // Weapons
  {
    id: 'wooden_sword',
    input1: 'planks', input2: 'planks',
    output: 'wooden_sword', outputCount: 1,
    emoji: '🪵🗡️', name: 'Wooden Sword',
    description: 'A basic sword for hunting! (planks + planks)',
  },
  {
    id: 'iron_sword',
    input1: 'iron_ingot', input2: 'wood',
    output: 'iron_sword', outputCount: 1,
    emoji: '🗡️', name: 'Iron Sword',
    description: 'Hunt animals for food!',
  },
  {
    id: 'gold_sword',
    input1: 'gold_ingot', input2: 'wood',
    output: 'gold_sword', outputCount: 1,
    emoji: '⚔️', name: 'Gold Sword',
    description: 'A shiny powerful sword!',
  },
  {
    id: 'bow',
    input1: 'planks', input2: 'iron_ingot',
    output: 'bow', outputCount: 1,
    emoji: '🏹', name: 'Bow',
    description: 'Hunt animals from far away!',
  },
  {
    id: 'copper_sword',
    input1: 'copper_ingot', input2: 'wood',
    output: 'copper_sword', outputCount: 1,
    emoji: '🗡️', name: 'Copper Sword',
    description: 'Better than wood!',
  },
  {
    id: 'copper_pickaxe',
    input1: 'copper_ingot', input2: 'planks',
    output: 'copper_pickaxe', outputCount: 1,
    emoji: '⛏️', name: 'Copper Pickaxe',
    description: 'Mines harder blocks!',
  },
  {
    id: 'diamond',
    input1: 'diamond_ore', input2: 'iron_ingot',
    output: 'diamond', outputCount: 1,
    emoji: '💎', name: 'Diamond',
    description: 'The rarest gem!',
  },
  {
    id: 'diamond_sword',
    input1: 'diamond', input2: 'gold_ingot',
    output: 'diamond_sword', outputCount: 1,
    emoji: '💎🗡️', name: 'Diamond Sword',
    description: 'The ultimate weapon!',
  },
  {
    id: 'magic_lens',
    input1: 'crystal', input2: 'glass',
    output: 'magic_lens', outputCount: 1,
    emoji: '🔮', name: 'Magic Lens',
    description: 'See hidden treasures! +2 XP per question',
  },
  {
    id: 'crystal_shield',
    input1: 'crystal', input2: 'iron_ingot',
    output: 'crystal_shield', outputCount: 1,
    emoji: '🛡️', name: 'Crystal Shield',
    description: 'Slows hunger drain by 25%!',
  },
  {
    id: 'clay_pot',
    input1: 'clay', input2: 'clay',
    output: 'clay_pot', outputCount: 1,
    emoji: '🏺', name: 'Clay Pot',
    description: 'Store water — doubles thirst refill!',
  },
  // Fire
  {
    id: 'campfire',
    input1: 'wood', input2: 'leaves',
    output: 'campfire', outputCount: 1,
    emoji: '🔥', name: 'Campfire',
    description: 'Place it to stay warm at night!',
  },
  // Food (cooking — requires campfire as fuel, teaches fire-making!)
  {
    id: 'cooked_chicken',
    input1: 'raw_chicken', input2: 'campfire',
    output: 'cooked_chicken', outputCount: 1,
    emoji: '🍗', name: 'Cooked Chicken',
    description: 'Cook raw meat on a campfire! Restores 25 hunger.',
  },
  {
    id: 'cooked_beef',
    input1: 'raw_beef', input2: 'campfire',
    output: 'cooked_beef', outputCount: 1,
    emoji: '🥩', name: 'Cooked Beef',
    description: 'Grill it on a campfire! Restores 35 hunger.',
  },
  {
    id: 'cooked_pork',
    input1: 'raw_pork', input2: 'campfire',
    output: 'cooked_pork', outputCount: 1,
    emoji: '🍖', name: 'Cooked Pork',
    description: 'Roast it on a campfire! Restores 30 hunger.',
  },
  {
    id: 'salad',
    input1: 'berries', input2: 'leaves',
    output: 'salad', outputCount: 1,
    emoji: '🥗', name: 'Berry Salad',
    description: 'Mix berries & leaves — healthy! Restores 20 hunger.',
  },
  {
    id: 'mushroom_stew',
    input1: 'mushroom', input2: 'campfire',
    output: 'mushroom_stew', outputCount: 1,
    emoji: '🍲', name: 'Mushroom Stew',
    description: 'Restores 40 hunger!',
  },
]

/** Find a recipe matching two items (order-independent) */
export function findRecipe(item1: string, item2: string): CraftingRecipe | null {
  return RECIPES.find(r =>
    (r.input1 === item1 && r.input2 === item2) ||
    (r.input1 === item2 && r.input2 === item1)
  ) ?? null
}

/** Get all recipes the player can craft right now */
export function getCraftableRecipes(inventory: Record<string, number>): CraftingRecipe[] {
  return RECIPES.filter(r => {
    if (r.input1 === r.input2) {
      return (inventory[r.input1] || 0) >= 2
    }
    return (inventory[r.input1] || 0) >= 1 && (inventory[r.input2] || 0) >= 1
  })
}

/** Item emoji lookup (blocks + crafted items) */
export const ITEM_EMOJIS: Record<string, string> = {
  grass: '🟩', dirt: '🟫', stone: '⬜', wood: '🪵', leaves: '🌿',
  sand: '🏖️', gold_ore: '🪙', iron_ore: '⛏️', bookshelf: '📚',
  copper_ore: '🟤', diamond_ore: '💠', crystal: '🔮', clay: '🏺', mushroom: '🍄', ice: '🧊',
  planks: '🪵', brick: '🧱', glass: '🪟', torch: '🔦',
  iron_ingot: '🪨', gold_ingot: '🥇', copper_ingot: '🟤', fence: '🏗️', ladder: '🪜',
  gold_block: '💛', iron_block: '⬜',
  wooden_sword: '🪵🗡️', iron_sword: '🗡️', gold_sword: '⚔️', bow: '🏹',
  copper_sword: '🗡️', copper_pickaxe: '⛏️', diamond: '💎', diamond_sword: '💎🗡️',
  magic_lens: '🔮', crystal_shield: '🛡️', clay_pot: '🏺', mushroom_stew: '🍲', campfire: '🔥',
  raw_chicken: '🐔', raw_beef: '🐄', raw_pork: '🐷',
  cooked_chicken: '🍗', cooked_beef: '🥩', cooked_pork: '🍖',
  salad: '🥗', berries: '🫐',
}

/** Food items and how much hunger they restore */
export const FOOD_VALUES: Record<string, number> = {
  cooked_chicken: 25,
  cooked_beef: 35,
  cooked_pork: 30,
  salad: 20,
  berries: 8,
  mushroom_stew: 40,
}

// Raw items that must be cooked first
export const RAW_FOODS = ['raw_chicken', 'raw_beef', 'raw_pork']
