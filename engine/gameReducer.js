
import { TILES, ITEMS, UPGRADES, QUESTS, getLevelForXp } from './constants';

export function buildGrid(size) {
  const tiles = [];
  for (let y = 0; y < size; y++) {
    const row = [];
    for (let x = 0; x < size; x++) {
      let type = TILES.GRASS;
      if (x === 0 && y === 0) type = TILES.BANK;
      else if (x === 0 && y === 2) type = TILES.FURNACE;
      else if (x === 0 && y === 4) type = TILES.CAMPFIRE;
      else if ((x === 2 && y === 0) || (x === 3 && y === 1)) type = TILES.TREE;
      else if ((x === 1 && y === 3) || (x === 2 && y === 3)) type = TILES.WHEAT;
      else if (x === 4 && y === 1) type = TILES.COPPER_ROCK;
      else if (x === 4 && y === 2) type = TILES.TIN_ROCK;
      else if (x === 3 && y === 4) type = TILES.COW;
      else if (size >= 8) {
        if ((x === 6 && y === 1) || (x === 7 && y === 2)) type = TILES.OAK_TREE;
        else if ((x === 6 && y === 5) || (x === 7 && y === 6)) type = TILES.IRON_ROCK;
        else if (x === 1 && y === 6) type = TILES.FLAX;
        else if (y === 7 && x === 3) type = TILES.FISHING_SPOT;
        else if (y === 7 && (x === 4 || x === 5)) type = TILES.WATER;
      }
      row.push({ x, y, type, cooldown: 0 });
    }
    tiles.push(row);
  }
  return tiles;
}

export function createInitialState() {
  return {
    tickCount: 0,
    gridSize: 6,
    grid: buildGrid(6),
    player: { x: 0, y: 0, facing: 'south' },
    gp: 30,
    bagCapacity: 12,
    inventory: {},
    bank: {},
    skills: {
      woodcutting: 0,
      mining: 0,
      smithing: 0,
      farming: 0,
      fishing: 0,
      cooking: 0,
      combat: 0,
    },
    unlocked: [],
    completedQuests: [],
    floatingDrops: [],
    logs: ['Welcome to CodeScape! Press Run to execute your Python script.'],
  };
}

export function resetWorldOnly(state) {
  return {
    ...state,
    tickCount: 0,
    grid: buildGrid(state.gridSize),
    player: { x: 0, y: 0, facing: 'south' },
    floatingDrops: [],
    logs: addLog(state.logs, 'World grid & resources reset! Player returned to (0, 0).'),
  };
}

function getInventoryTotal(inv) {
  return Object.values(inv).reduce((sum, n) => sum + n, 0);
}

function addLog(logs, msg) {
  return [...logs.slice(-49), msg];
}

export function tickWorldTimers(state) {
  const nextTick = (state.tickCount || 0) + 1;
  const shouldShiftFishing = state.gridSize >= 8 && nextTick % 8 === 0;
  const activeFishX = Math.floor(nextTick / 8) % 2 === 1 ? 5 : 3;

  const nextGrid = state.grid.map((row, y) =>
    row.map((cell, x) => {
      if (shouldShiftFishing && y === 7 && (x === 3 || x === 5)) {
        return {
          ...cell,
          type: x === activeFishX ? TILES.FISHING_SPOT : TILES.WATER,
        };
      }
      if (cell.cooldown > 0) {
        const nextCd = cell.cooldown - 1;
        if (nextCd === 0) {
          return {
            ...cell,
            cooldown: 0,
            type: cell.restoreType || TILES.TREE,
            restoreType: undefined,
          };
        }
        return { ...cell, cooldown: nextCd };
      }
      return cell;
    })
  );

  const nextDrops = state.floatingDrops
    .map((d) => ({ ...d, ttl: d.ttl - 1 }))
    .filter((d) => d.ttl > 0);

  const nextLogs = shouldShiftFishing
    ? addLog(state.logs, `The fishing spot moved to (${activeFishX}, 7)!`)
    : state.logs;

  return {
    ...state,
    tickCount: nextTick,
    grid: nextGrid,
    floatingDrops: nextDrops,
    logs: nextLogs,
  };
}

export function applyGameAction(state, action) {
  switch (action.type) {
    case 'MOVE': {
      const deltas = {
        north: [0, -1],
        south: [0, 1],
        east: [1, 0],
        west: [-1, 0],
      };
      const delta = deltas[action.dir];
      if (!delta) {
        return {
          state: { ...state, logs: addLog(state.logs, `Invalid direction "${action.dir}".`) },
          result: false,
        };
      }
      const nx = state.player.x + delta[0];
      const ny = state.player.y + delta[1];
      if (nx < 0 || ny < 0 || nx >= state.gridSize || ny >= state.gridSize) {
        return {
          state: {
            ...state,
            player: { ...state.player, facing: action.dir },
            logs: addLog(state.logs, `Blocked by Lumbridge fence at (${nx}, ${ny}).`),
          },
          result: false,
        };
      }
      return {
        state: {
          ...state,
          player: { x: nx, y: ny, facing: action.dir },
        },
        result: true,
      };
    }

    case 'HARVEST': {
      const { x, y } = state.player;
      const cell = state.grid[y][x];
      if (getInventoryTotal(state.inventory) >= state.bagCapacity) {
        return {
          state: {
            ...state,
            logs: addLog(state.logs, 'Your backpack is full! Visit the Bank Chest at (0, 0).'),
          },
          result: false,
        };
      }

      const harvestMap = {
        [TILES.TREE]: { item: 'logs', replace: TILES.STUMP, cd: 6 },
        [TILES.OAK_TREE]: { item: 'oak_logs', replace: TILES.STUMP, cd: 10 },
        [TILES.COPPER_ROCK]: { item: 'copper_ore', replace: TILES.EMPTY_ROCK, cd: 5 },
        [TILES.TIN_ROCK]: { item: 'tin_ore', replace: TILES.EMPTY_ROCK, cd: 5 },
        [TILES.IRON_ROCK]: { item: 'iron_ore', replace: TILES.EMPTY_ROCK, cd: 8 },
        [TILES.WHEAT]: { item: 'wheat', replace: TILES.GRASS, cd: 4 },
        [TILES.FLAX]: { item: 'flax', replace: TILES.GRASS, cd: 6 },
        [TILES.FISHING_SPOT]: { item: 'raw_shrimp', replace: TILES.FISHING_SPOT, cd: 0 },
        [TILES.COW]: { item: 'raw_beef', replace: TILES.COW, cd: 0 },
      };

      const spec = harvestMap[cell.type];
      if (!spec) {
        return {
          state: {
            ...state,
            logs: addLog(state.logs, `Nothing to harvest on ${cell.type} at (${x}, ${y}).`),
          },
          result: false,
        };
      }

      const itemMeta = ITEMS[spec.item];
      const prevXp = state.skills[itemMeta.skill] || 0;
      const nextXp = prevXp + itemMeta.xp;
      const prevLvl = getLevelForXp(prevXp);
      const nextLvl = getLevelForXp(nextXp);

      const nextGrid = state.grid.map((row, ry) =>
        row.map((c, rx) =>
          rx === x && ry === y && spec.cd > 0
            ? { ...c, type: spec.replace, restoreType: cell.type, cooldown: spec.cd }
            : c
        )
      );

      let nextLogs = addLog(state.logs, `+1 ${itemMeta.name} (+${itemMeta.xp} ${itemMeta.skill} XP)`);
      if (nextLvl > prevLvl) {
        nextLogs = addLog(nextLogs, `Congratulations! Your ${itemMeta.skill} level is now ${nextLvl}!`);
      }

      return {
        state: {
          ...state,
          grid: nextGrid,
          inventory: {
            ...state.inventory,
            [spec.item]: (state.inventory[spec.item] || 0) + 1,
          },
          skills: {
            ...state.skills,
            [itemMeta.skill]: nextXp,
          },
          floatingDrops: [
            ...state.floatingDrops,
            { id: Date.now() + Math.random(), x, y, text: `+${itemMeta.xp} XP`, ttl: 4 },
          ],
          logs: nextLogs,
        },
        result: true,
      };
    }

    case 'SMELT': {
      const { x, y } = state.player;
      const cell = state.grid[y][x];
      if (cell.type !== TILES.FURNACE) {
        return {
          state: {
            ...state,
            logs: addLog(state.logs, 'You must stand on the Furnace at (0, 2) to smelt.'),
          },
          result: false,
        };
      }

      const inv = { ...state.inventory };
      let barKey = null;
      if ((inv.copper_ore || 0) >= 1 && (inv.tin_ore || 0) >= 1) {
        inv.copper_ore -= 1;
        inv.tin_ore -= 1;
        if (inv.copper_ore === 0) delete inv.copper_ore;
        if (inv.tin_ore === 0) delete inv.tin_ore;
        barKey = 'bronze_bar';
      } else if ((inv.iron_ore || 0) >= 1) {
        inv.iron_ore -= 1;
        if (inv.iron_ore === 0) delete inv.iron_ore;
        barKey = 'iron_bar';
      } else {
        return {
          state: {
            ...state,
            logs: addLog(state.logs, 'Need Copper+Tin Ore or Iron Ore to smelt.'),
          },
          result: false,
        };
      }

      const barMeta = ITEMS[barKey];
      inv[barKey] = (inv[barKey] || 0) + 1;

      return {
        state: {
          ...state,
          inventory: inv,
          skills: {
            ...state.skills,
            smithing: (state.skills.smithing || 0) + barMeta.xp,
          },
          floatingDrops: [
            ...state.floatingDrops,
            { id: Date.now() + Math.random(), x, y, text: `+${barMeta.xp} XP`, ttl: 4 },
          ],
          logs: addLog(state.logs, `Smelted 1 ${barMeta.name} (+${barMeta.xp} Smithing XP).`),
        },
        result: true,
      };
    }

    case 'COOK': {
      const { x, y } = state.player;
      const cell = state.grid[y][x];
      if (cell.type !== TILES.CAMPFIRE) {
        return {
          state: {
            ...state,
            logs: addLog(state.logs, 'Stand on the Campfire at (0, 4) to cook raw food.'),
          },
          result: false,
        };
      }

      const inv = { ...state.inventory };
      let cookedKey = null;
      if ((inv.raw_shrimp || 0) >= 1) {
        inv.raw_shrimp -= 1;
        if (inv.raw_shrimp === 0) delete inv.raw_shrimp;
        cookedKey = 'cooked_shrimp';
      } else if ((inv.raw_beef || 0) >= 1) {
        inv.raw_beef -= 1;
        if (inv.raw_beef === 0) delete inv.raw_beef;
        cookedKey = 'cooked_beef';
      } else {
        return {
          state: {
            ...state,
            logs: addLog(state.logs, 'No raw shrimp or raw beef in backpack to cook.'),
          },
          result: false,
        };
      }

      const foodMeta = ITEMS[cookedKey];
      inv[cookedKey] = (inv[cookedKey] || 0) + 1;

      return {
        state: {
          ...state,
          inventory: inv,
          skills: {
            ...state.skills,
            cooking: (state.skills.cooking || 0) + foodMeta.xp,
          },
          floatingDrops: [
            ...state.floatingDrops,
            { id: Date.now() + Math.random(), x, y, text: `+${foodMeta.xp} XP`, ttl: 4 },
          ],
          logs: addLog(state.logs, `Cooked 1 ${foodMeta.name} (+${foodMeta.xp} Cooking XP).`),
        },
        result: true,
      };
    }

    case 'BANK': {
      const { x, y } = state.player;
      const cell = state.grid[y][x];
      if (cell.type !== TILES.BANK) {
        return {
          state: {
            ...state,
            logs: addLog(state.logs, 'Walk to the Bank Chest at (0, 0) to deposit items.'),
          },
          result: false,
        };
      }

      const entries = Object.entries(state.inventory);
      if (entries.length === 0) {
        return {
          state: { ...state, logs: addLog(state.logs, 'Backpack is already empty.') },
          result: false,
        };
      }

      const nextBank = { ...state.bank };
      let depositedCount = 0;
      for (const [k, qty] of entries) {
        nextBank[k] = (nextBank[k] || 0) + qty;
        depositedCount += qty;
      }

      return {
        state: {
          ...state,
          inventory: {},
          bank: nextBank,
          logs: addLog(state.logs, `Deposited ${depositedCount} items into Lumbridge Bank.`),
        },
        result: true,
      };
    }

    case 'SELL_ALL_BANK': {
      let earned = 0;
      for (const [k, qty] of Object.entries(state.bank)) {
        earned += (ITEMS[k]?.value || 1) * qty;
      }
      if (earned === 0) return { state, result: false };
      return {
        state: {
          ...state,
          bank: {},
          gp: state.gp + earned,
          logs: addLog(state.logs, `Sold bank stock on the Grand Exchange for ${earned} GP!`),
        },
        result: true,
      };
    }

    case 'BUY_UPGRADE': {
      const upg = UPGRADES.find((u) => u.id === action.id);
      if (!upg || state.unlocked.includes(upg.id) || state.gp < upg.costGp) {
        return { state, result: false };
      }
      let nextGridSize = state.gridSize;
      let nextGrid = state.grid;
      let nextBag = state.bagCapacity;

      if (upg.id === 'expand_grid') {
        nextGridSize = 8;
        nextGrid = buildGrid(8);
      }
      if (upg.id === 'bag_upgrade') {
        nextBag = 28;
      }

      return {
        state: {
          ...state,
          gp: state.gp - upg.costGp,
          gridSize: nextGridSize,
          grid: nextGrid,
          bagCapacity: nextBag,
          unlocked: [...state.unlocked, upg.id],
          logs: addLog(state.logs, `Unlocked: ${upg.name}!`),
        },
        result: true,
      };
    }

    case 'CLAIM_QUEST': {
      const quest = QUESTS.find((q) => q.id === action.id);
      if (!quest || state.completedQuests.includes(quest.id) || !quest.requirement(state)) {
        return { state, result: false };
      }
      return {
        state: {
          ...state,
          gp: state.gp + quest.rewardGp,
          completedQuests: [...state.completedQuests, quest.id],
          logs: addLog(state.logs, `Quest Complete: ${quest.title}! Earned ${quest.rewardText}.`),
        },
        result: true,
      };
    }

    default:
      return { state, result: false };
  }
}