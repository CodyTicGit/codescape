// XP table for levels 1 to 99
export const XP_TABLE = (() => {
  const table = [0, 0];
  let points = 0;
  for (let lvl = 1; lvl < 99; lvl++) {
    points += Math.floor(lvl + 300 * Math.pow(2, lvl / 7));
    table.push(Math.floor(points / 4));
  }
  return table;
})();

export function getLevelForXp(xp) {
  for (let lvl = 99; lvl >= 1; lvl--) {
    if (xp >= XP_TABLE[lvl]) return lvl;
  }
  return 1;
}

export const TILES = {
  GRASS: 'grass',
  WATER: 'water',
  BANK: 'bank',
  FURNACE: 'furnace',
  CAMPFIRE: 'campfire',
  TREE: 'tree',
  OAK_TREE: 'oak_tree',
  STUMP: 'stump',
  COPPER_ROCK: 'copper_rock',
  TIN_ROCK: 'tin_rock',
  IRON_ROCK: 'iron_rock',
  EMPTY_ROCK: 'empty_rock',
  WHEAT: 'wheat',
  FLAX: 'flax',
  FISHING_SPOT: 'fishing_spot',
  COW: 'cow',
};

export const ITEMS = {
  logs: { name: 'Logs', value: 4, skill: 'woodcutting', xp: 25 },
  oak_logs: { name: 'Oak Logs', value: 15, skill: 'woodcutting', xp: 38 },
  copper_ore: { name: 'Copper Ore', value: 8, skill: 'mining', xp: 18 },
  tin_ore: { name: 'Tin Ore', value: 8, skill: 'mining', xp: 18 },
  iron_ore: { name: 'Iron Ore', value: 25, skill: 'mining', xp: 35 },
  bronze_bar: { name: 'Bronze Bar', value: 30, skill: 'smithing', xp: 32 },
  iron_bar: { name: 'Iron Bar', value: 65, skill: 'smithing', xp: 55 },
  wheat: { name: 'Wheat', value: 5, skill: 'farming', xp: 14 },
  flax: { name: 'Flax', value: 12, skill: 'farming', xp: 22 },
  raw_shrimp: { name: 'Raw Shrimp', value: 7, skill: 'fishing', xp: 20 },
  cooked_shrimp: { name: 'Cooked Shrimp', value:22, skill: 'cooking', xp: 30 },
  raw_beef: { name: 'Raw Beef', value: 10, skill: 'combat', xp: 28 },
  cooked_beef: { name: 'Cooked Beef', value: 30, skill: 'cooking', xp: 35 },
};

export const UPGRADES = [
  {
    id: 'while_loop',
    name: 'Unlock `while` Loops',
    costGp: 25,
    desc: 'Allows continuous automation with `while True:` and conditional loops.',
  },
  {
    id: 'conditionals',
    name: 'Unlock `if / elif / else`',
    costGp: 40,
    desc: 'Inspect tiles (`get_tile()`) and inventory counts (`count("logs")`) to make decisions.',
  },
  {
    id: 'functions',
    name: 'Unlock `def` Functions',
    costGp: 75,
    desc: 'Define reusable subroutines like `def bank_all():` for clean scripts.',
  },
  {
    id: 'clock_speed_1',
    name: 'Rune CPU Overclock (4 Hz)',
    costGp: 60,
    desc: 'Doubles script execution speed from 2 ticks/sec to 4 ticks/sec.',
  },
  {
    id: 'clock_speed_2',
    name: 'Dragon CPU Overclock (8 Hz)',
    costGp: 180,
    desc: 'Boosts script execution speed to 8 ticks/sec.',
  },
  {
    id: 'expand_grid',
    name: 'Expand Lumbridge Plot (8×8)',
    costGp: 120,
    desc: 'Unlocks Oak Trees, Iron Ore, and Fishing Spots across an 8×8 grid.',
  },
  {
    id: 'bag_upgrade',
    name: 'Looting Bag (28 Slots)',
    costGp: 90,
    desc: 'Expands backpack capacity from 12 to 28 items (classic OSRS inventory size).',
  },
];

export const QUESTS = [
  {
    id: 'cooks_assistant',
    title: "Cook's Assistant",
    desc: 'Automate harvesting and banking at least 5 Wheat.',
    requirement: (state) => (state.bank.wheat || 0) >= 5,
    rewardGp: 50,
    rewardText: '50 GP',
  },
  {
    id: 'dorics_quest',
    title: "Doric's Quest",
    desc: 'Mine and bank 4 Copper Ore and 4 Tin Ore.',
    requirement: (state) => (state.bank.copper_ore || 0) >= 4 && (state.bank.tin_ore || 0) >= 4,
    rewardGp: 90,
    rewardText: '90 GP',
  },
  {
    id: 'lumbridge_chef',
    title: 'Lumbridge River Chef',
    desc: 'Cook 3 Cooked Beef or Cooked Shrimp on the Campfire (0, 4) and bank them.',
    requirement: (state) =>
      (state.bank.cooked_beef || 0) + (state.bank.cooked_shrimp || 0) >= 3,
    rewardGp: 130,
    rewardText: '130 GP',
  },
  {
    id: 'knight_sword',
    title: "The Knight's Sword",
    desc: 'Smelt 3 Bronze Bars at the Furnace and bank them.',
    requirement: (state) => (state.bank.bronze_bar || 0) >= 3,
    rewardGp: 160,
    rewardText: '160 GP',
  },
];

export const STARTER_CODE = `# Welcome to CodeScape!
# Write Python-esque automation scripts to train skills & earn GP.
# Starter commands:
#   move("north" | "south" | "east" | "west")
#   harvest()   -> gather resource on current tile
#   smelt()     -> smelt copper+tin or iron at the Furnace (0, 2)
#   bank()      -> deposit inventory at Bank Chest (0, 0)
#   cook()      -> cook raw beef or shrimp at Campfire (0, 4)
#   get_tile()  -> returns name of current tile
#   count(item) -> returns count of item in backpack
`;