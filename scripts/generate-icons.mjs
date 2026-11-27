import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { knightPath } from '../src/pieces.js';
import { splashes } from './splash-sizes.mjs';

mkdirSync('public/icons', { recursive: true });
mkdirSync('public/splash', { recursive: true });
const paper = '#f7f5ff';
const mark = (x, y, size, maskable = false) => `<g transform="translate(${x} ${y}) scale(${size / 64})">
  <rect width="64" height="64" rx="${maskable ? 0 : 14}" fill="#6744e3"/>
  <path d="${knightPath}" transform="${maskable ? 'translate(8 8) scale(.75)' : 'translate(3 2) scale(.91)'}" fill="#fff8df" stroke="#342166" stroke-width="2.6" stroke-linejoin="round"/>
  <circle cx="${maskable ? 28 : 27.5}" cy="${maskable ? 24 : 21.1}" r="1.8" fill="#342166"/>
</g>`;

function render(path, width, height, contents) {
  const source = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${contents}</svg>`;
  writeFileSync(path, execFileSync('rsvg-convert', [], { input: source, maxBuffer: 8_000_000 }));
}

for (const [name, size, maskable] of [['icon-192', 192], ['icon-512', 512], ['apple-touch-icon', 180], ['maskable-512', 512, true]]) {
  render(`public/icons/${name}.png`, size, size, `<rect width="100%" height="100%" fill="#6744e3"/>${mark(0, 0, size, maskable)}`);
}

for (const { name, width, height } of splashes) {
  const size = Math.round(Math.min(width, height) * .17);
  render(`public/splash/${name}.png`, width, height, `<rect width="100%" height="100%" fill="${paper}"/>${mark((width - size) / 2, (height - size) / 2, size)}`);
}
