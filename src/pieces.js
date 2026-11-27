const shapes = {
  p: '<path d="M15 49c0-4 4-7 7-10 2-3 3-6 3-10h14c0 4 1 7 3 10 3 3 7 6 7 10v5H15z"/><circle cx="32" cy="22" r="9"/><path d="M21 33h22M17 48h30" class="detail"/>',
  r: '<path d="M15 49l5-6 3-18-7-4V11h8v7h5v-7h6v7h5v-7h8v10l-7 4 3 18 5 6v5H15z"/><path d="M23 25h18M20 43h24M17 48h30" class="detail"/>',
  n: '<path d="M15 54v-5c0-10 8-12 13-19l-8 4-7-5 9-12 8-4 2-6 6 6c11 2 16 13 15 25l-2 16z"/><path d="M17 49h33M34 15c9 3 14 11 14 20" class="detail"/><circle cx="27" cy="21" r="2" class="eye"/>',
  b: '<path d="M15 54v-5c0-5 6-8 10-10h14c4 2 10 5 10 10v5z"/><path d="M25 39c-4-2-7-5-7-9 0-7 7-12 14-18 7 6 14 11 14 18 0 4-3 7-7 9z"/><circle cx="32" cy="10" r="3"/><path d="m34 19-6 10m-10 19h28" class="detail"/>',
  q: '<path d="M14 54v-5l7-8-6-21 11 11 6-17 6 17 11-11-6 21 7 8v5z"/><circle cx="14" cy="18" r="4"/><circle cx="32" cy="12" r="4"/><circle cx="50" cy="18" r="4"/><path d="M21 41h22M17 48h30" class="detail"/>',
  k: '<path d="M15 54v-5l6-8c-2-4-10-8-10-15 0-8 11-11 21-2 10-9 21-6 21 2 0 7-8 11-10 15l6 8v5z"/><path d="M32 8v16m-6-11h12M21 41h22M17 48h30" class="detail"/>'
};

export const pieceNames = { p: 'pawn', r: 'rook', n: 'knight', b: 'bishop', q: 'queen', k: 'king' };
export const knightPath = 'M15 54v-5c0-10 8-12 13-19l-8 4-7-5 9-12 8-4 2-6 6 6c11 2 16 13 15 25l-2 16z';

export function piece(type, color) {
  return `<svg class="piece ${color === 'w' ? 'white' : 'black'}" viewBox="0 0 64 64" aria-hidden="true"><g>${shapes[type]}</g></svg>`;
}

const icons = {
  plus: '<path d="M12 5v14M5 12h14"/>', undo:'<path d="M9 8H4V3m0 5 3-3a7 7 0 1 1 2 12"/>',
  flag:'<path d="M5 21V4m0 1c5-4 8 4 14 0v10c-6 4-9-4-14 0"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="m9 3-.6 2.4-2 .9L4 5.5l-2 3.4 1.8 1.7v2.8L2 15l2 3.5 2.4-.7 2 .9L9 21h6l.6-2.3 2-.9 2.4.7 2-3.5-1.8-1.6v-2.8L22 9l-2-3.5-2.4.8-2-.9L15 3z"/>',
  bot:'<rect x="4" y="7" width="16" height="13" rx="4"/><path d="M12 7V3m-2 0h4M2 12v4m20-4v4M9 12v1m6-1v1m-6 4h6"/>',
  person:'<circle cx="12" cy="8" r="3"/><path d="M6 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/>',
  users:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2m1-15a3 3 0 0 1 0 6m2 3a4 4 0 0 1 3 4v2"/>',
  history:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  list:'<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M9 8h6m-6 4h6m-6 4h4"/>',
  trophy:'<path d="M8 3h8v8a4 4 0 0 1-8 0zM8 5H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 4v5m-4 0h8"/>',
  offline:'<path d="M3 9a14 14 0 0 1 18 0M6 12a9 9 0 0 1 12 0m-9 3a4 4 0 0 1 6 0m-3 4h.01"/>',
  bulb:'<path d="M9 18h6m-5 3h4m-5-6v-1a6 6 0 1 1 6 0v1"/>',
  chevron:'<path d="m9 6 6 6-6 6"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  install:'<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M11 18h2"/>'
};
export function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}
