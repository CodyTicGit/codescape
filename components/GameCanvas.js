'use client';

import { useEffect, useRef } from 'react';
import { TILES } from '@/engine/constants';

const TILE_LABELS = {
  [TILES.BANK]: 'BANK',
  [TILES.FURNACE]: 'SMELT',
  [TILES.TREE]: 'TREE',
  [TILES.OAK_TREE]: 'OAK',
  [TILES.STUMP]: 'STUMP',
  [TILES.COPPER_ROCK]: 'COPPER',
  [TILES.TIN_ROCK]: 'TIN',
  [TILES.IRON_ROCK]: 'IRON',
  [TILES.EMPTY_ROCK]: 'EMPTY',
  [TILES.WHEAT]: 'WHEAT',
  [TILES.FLAX]: 'FLAX',
  [TILES.FISHING_SPOT]: 'FISH',
  [TILES.COW]: 'COW',
  [TILES.CAMPFIRE]: 'COOK',
};

export default function GameCanvas({ state }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const size = state.gridSize;
    const tilePx = Math.floor(canvas.width / size);

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Lumbridge grid tiles
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const cell = state.grid[y][x];
        const px = x * tilePx;
        const py = y * tilePx;

        // Checkerboard grass or water
        ctx.fillStyle = (x + y) % 2 === 0 ? '#3b5e2b' : '#355626';
        if (cell.type === TILES.FISHING_SPOT || cell.type === TILES.WATER) ctx.fillStyle = '#1f4e78';
        ctx.fillRect(px, py, tilePx, tilePx);

        // Tile grid border
        ctx.strokeStyle = 'rgba(0,0,0,0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px, py, tilePx, tilePx);

        const cx = px + tilePx / 2;
        const cy = py + tilePx / 2;

        // Draw tile landmarks & resources
        if (cell.type === TILES.BANK) {
          ctx.fillStyle = '#8b5a2b';
          ctx.fillRect(px + 10, py + 12, tilePx - 20, tilePx - 24);
          ctx.strokeStyle = '#ffd700';
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 10, py + 12, tilePx - 20, tilePx - 24);
        } else if (cell.type === TILES.CAMPFIRE) {
          ctx.fillStyle = '#5d4037';
          ctx.fillRect(cx - 10, cy + 4, 20, 5);
          ctx.fillStyle = '#ff9800';
          ctx.beginPath();
          ctx.arc(cx, cy, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffeb3b';
          ctx.beginPath();
          ctx.arc(cx, cy + 2, 4, 0, Math.PI * 2);
          ctx.fill();
        } else if (cell.type === TILES.FURNACE) {
          ctx.fillStyle = '#555555';
          ctx.fillRect(px + 10, py + 10, tilePx - 20, tilePx - 20);
          ctx.fillStyle = '#ff5722';
          ctx.fillRect(px + 16, py + 20, tilePx - 32, tilePx - 26);
        } else if (cell.type === TILES.TREE || cell.type === TILES.OAK_TREE) {
          ctx.fillStyle = '#5c3a21';
          ctx.fillRect(cx - 4, cy + 4, 8, 12);
          ctx.fillStyle = cell.type === TILES.OAK_TREE ? '#1b4d20' : '#2e7d32';
          ctx.beginPath();
          ctx.arc(cx, cy - 2, tilePx * 0.26, 0, Math.PI * 2);
          ctx.fill();
        } else if (cell.type === TILES.STUMP) {
          ctx.fillStyle = '#6d4c41';
          ctx.fillRect(cx - 6, cy + 2, 12, 10);
        } else if (
          cell.type === TILES.COPPER_ROCK ||
          cell.type === TILES.TIN_ROCK ||
          cell.type === TILES.IRON_ROCK ||
          cell.type === TILES.EMPTY_ROCK
        ) {
          ctx.fillStyle = '#616161';
          ctx.beginPath();
          ctx.arc(cx, cy + 2, tilePx * 0.24, Math.PI, 0);
          ctx.fill();
          if (cell.type !== TILES.EMPTY_ROCK) {
            ctx.fillStyle =
              cell.type === TILES.COPPER_ROCK
                ? '#d97724'
                : cell.type === TILES.TIN_ROCK
                ? '#cfd8dc'
                : '#4e342e';
            ctx.fillRect(cx - 6, cy - 4, 5, 5);
            ctx.fillRect(cx + 2, cy - 2, 5, 5);
          }
        } else if (cell.type === TILES.WHEAT || cell.type === TILES.FLAX) {
          ctx.fillStyle = cell.type === TILES.WHEAT ? '#f4c430' : '#7e57c2';
          for (let s = -8; s <= 8; s += 8) {
            ctx.fillRect(cx + s - 2, cy - 8, 4, 16);
          }
        } else if (cell.type === TILES.COW) {
          ctx.fillStyle = '#f5f5f5';
          ctx.fillRect(cx - 10, cy - 6, 20, 12);
          ctx.fillStyle = '#212121';
          ctx.fillRect(cx - 5, cy - 6, 6, 6);
        }
          

        // coordinate label
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.font = '10px monospace';
        ctx.fillText(`${x},${y}`, px + 4, py + 11);

        // Bottom status/regrowth label
        const label =
          cell.cooldown > 0 ? `${cell.cooldown}t` : TILE_LABELS[cell.type] || '';
        if (label) {
          ctx.fillStyle = '#ffeb3b';
          ctx.font = 'bold 10px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(label, cx, py + tilePx - 5);
          ctx.textAlign = 'left';
        }
      }
    }

    // Draw Adventurer Sprite
    const px = state.player.x * tilePx + tilePx / 2;
    const py = state.player.y * tilePx + tilePx / 2;

    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(px, py + 12, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2e7d32';
    ctx.fillRect(px - 7, py - 4, 14, 12);
    ctx.fillStyle = '#ffcc80';
    ctx.beginPath();
    ctx.arc(px, py - 10, 7, 0, Math.PI * 2);
    ctx.fill();


    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    for (const drop of state.floatingDrops) {
      const dx = drop.x * tilePx + tilePx / 2;
      const dy = drop.y * tilePx + 14 - (4 - drop.ttl) * 4;
      ctx.fillStyle = '#000';
      ctx.fillText(drop.text, dx + 1, dy + 1);
      ctx.fillStyle = '#00e676';
      ctx.fillText(drop.text, dx, dy);
    }
    ctx.textAlign = 'left';
  }, [state]);

  return (
    <canvas
      ref={canvasRef}
      width={480}
      height={480}
      className="osrs-canvas"
    />
  );
}