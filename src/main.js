import { Chess } from 'chess.js';
import { chooseMove } from './ai.js';
import { gambits, loadGambit } from './gambits.js';
import { boardResult, drawClaim, opposite, side } from './rules.js';
import { icon, piece, pieceNames } from './pieces.js';
import './style.css';

const levels = {
  easy: ['Easy', 'Random moves'],
  medium: ['Medium', 'Basic strategy'],
  hard: ['Hard', 'Thinks ahead']
};
const themes = { mint: 'Mint', lavender: 'Lavender', peach: 'Peach' };
const files = 'abcdefgh';
const storagePrefix = 'ali-chess:';
const read = (key) => {
  try { return JSON.parse(localStorage.getItem(storagePrefix + key)); } catch { return null; }
};
const save = (key, value) => {
  try { localStorage.setItem(storagePrefix + key, JSON.stringify(value)); } catch {}
};
const choice = (options, value, fallback) => Object.hasOwn(options, value) ? value : fallback;
const preferences = read('settings');
const settings = { sound: preferences?.sound === true, theme: choice(themes, preferences?.theme, 'mint') };
const saved = read('game');
let game = new Chess();
let moves = [];
try {
  moves = (saved?.moves ?? []).map((move) => game.move(move));
} catch {
  game.reset();
}
let mode = saved?.mode === 'local' ? 'local' : 'ai';
let difficulty = choice(levels, saved?.difficulty, 'easy');
let result = moves.length === saved?.moves?.length ? saved.result : null;
result ??= boardResult(game, moves);
let archive = saved?.archive;
if (!Array.isArray(archive?.games)) archive = { games: [], totals: { wins: 0, losses: 0, draws: 0 } };
let selected = null;
let legal = [];
let promotion = null;
let pendingClaim = null;
let draftMode = mode;
let worker = null;
let aiTimer = null;
let audio = null;
let practice = null;
const savedPractice = read('training');
const completedGambits = new Set(savedPractice?.completed?.filter?.((id) => Object.hasOwn(gambits, id)));

const $ = (selector) => document.querySelector(selector);
const esc = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);
const button = (name, label, id, style = '') => `<button type="button" id="${id}" class="button ${style}">${icon(name)}<span>${label}</span></button>`;
const modal = (id, title, body) => `<dialog id="${id}" aria-labelledby="${id}-title"><div class="dialog-inner"><div class="dialog-heading"><h2 id="${id}-title">${title}</h2><button type="button" class="icon-button close" aria-label="Close">${icon('close')}</button></div>${body}</div></dialog>`;

$('#app').innerHTML = `
  <header class="topbar">
    <div class="topbar-inner">
      <div class="brand"><span class="brand-mark">${piece('n', 'w')}</span><span>Ali Chess</span></div>
      <div class="header-actions">${button('bulb', 'Gambit Training', 'training', 'training-button')}<button type="button" id="install" class="offline-pill">${icon('offline')}<span>Offline play</span></button>
      ${button('settings', 'Settings', 'settings', 'settings-button')}</div>
    </div>
  </header>
  <main class="page">
    <div class="play-layout">
      <section class="play-area" aria-labelledby="game-title">
        <div class="game-heading"><div><h1 id="game-title" tabindex="-1">Chess Arena</h1><p id="game-subtitle">Pick a piece. Make your move.</p></div>
          <div class="mode-chip" id="mode-chip"></div>
        </div>
        <div id="opponent" class="player-card"></div>
        <div id="coach" class="coach" hidden>
          <div role="status" class="coach-copy"><strong id="coach-status"></strong><span id="coach-detail"></span></div>
          ${button('bulb', 'Hint', 'practice-hint', 'secondary')}
        </div>
        <div id="board" class="board" role="group" aria-label="Chessboard"></div>
        <div id="player" class="player-card"></div>
      </section>
      <aside class="sidebar" aria-label="Game details">
        <section class="card controls">
          <h2>Game controls</h2>
          ${button('plus', 'New Game', 'new-game', 'primary')}
          <div class="control-row">${button('undo', 'Undo', 'undo', 'secondary')}${button('flag', 'Resign', 'resign', 'secondary')}</div>
          <button type="button" id="claim-draw" class="button secondary" hidden>Claim draw</button>
          <div class="status" role="status"><span id="status-dot" class="status-dot"></span><div><strong id="status-title"></strong><span id="status-detail"></span></div></div>
        </section>
        <section class="card practice-card" aria-labelledby="lesson-title" hidden>
          <h2 id="lesson-title"></h2>
          <p id="lesson-goal"></p>
          <label for="lesson-progress" id="lesson-progress-label"></label>
          <progress id="lesson-progress"></progress>
          ${button('undo', 'Restart drill', 'practice-reset', 'secondary full')}
          ${button('list', 'Choose a gambit', 'practice-choose', 'primary full')}
          ${button('close', 'Back to game', 'practice-exit', 'secondary full')}
        </section>
        <section class="card moves-card">
          <h2>${icon('list')} Move history</h2>
          <div class="move-table" id="move-table"></div>
        </section>
        <section class="card record-card">
          <div class="record-heading"><h2>${icon('trophy')} AI record</h2><button type="button" id="archive" class="text-button">Past games ${icon('chevron')}</button></div>
          <div class="stats" id="stats"></div>
        </section>
      </aside>
    </div>
  </main>
  <footer class="footer">Games and settings are saved on this device.</footer>
  ${modal('training-dialog', 'Gambit Training', `
    <p class="dialog-note">A gambit offers a pawn or piece to gain something else, like time to bring out your pieces. Practice one opening line at a time.</p>
    <p class="training-count" id="training-count"></p>
    <div id="gambit-list" class="gambit-list"></div>`)}
  ${modal('setup-dialog', 'New game', `
    <fieldset><legend>Who are you playing?</legend><div id="modes" class="option-grid">
      <button type="button" data-mode="ai">${icon('bot')} Computer</button><button type="button" data-mode="local">${icon('users')} A friend</button>
    </div></fieldset>
    <fieldset id="difficulty-options"><legend>Difficulty</legend><div class="option-grid levels">
      ${Object.entries(levels).map(([key, [label, description]]) => `<label><input type="radio" name="difficulty" value="${key}"><strong>${label}</strong><small>${description}</small></label>`).join('')}
    </div></fieldset>
    <p id="setup-note" class="dialog-note">Your current game will be reset.</p>
    <button type="button" id="start" class="button primary full">Start game</button>`)}
  ${modal('settings-dialog', 'Settings', `
    <label class="sound-setting"><span><strong>Move sounds</strong><small>Play a sound for moves and captures.</small></span><input type="checkbox" id="sound" class="switch"></label>
    <fieldset><legend>Board theme</legend><div class="option-grid theme-options">
      ${Object.entries(themes).map(([key, label]) => `<label><input type="radio" name="theme" value="${key}"><i class="swatch ${key}"></i><strong>${label}</strong></label>`).join('')}
    </div></fieldset>`)}
  ${modal('resign-dialog', 'Resign this game?', '<p id="resign-note" class="dialog-note"></p><div class="control-row"><button type="button" class="button secondary close">Keep playing</button><button type="button" id="confirm-resign" class="button danger">Resign</button></div>')}
  ${modal('promotion-dialog', 'Promote your pawn', '<p class="dialog-note">Choose a piece for your pawn to become.</p><div id="promotion-options" class="promotion-options"></div>')}
  ${modal('claim-dialog', 'Claim a draw', '<p class="dialog-note" id="claim-note"></p><div id="claim-options" class="claim-options"></div>')}
  ${modal('archive-dialog', 'Past games', '<div id="archive-list"></div>')}
  ${modal('install-dialog', 'Play offline on iPad', '<p class="dialog-note" id="offline-message"></p><ol class="install-steps"><li>Open Ali Chess in Safari.</li><li>Tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>.</li><li>Open Ali Chess from your Home Screen while online once. Wait until this panel says it’s ready.</li></ol>')}
`;

const board = $('#board');
const squares = new Map();
for (let row = 0; row < 8; row++) {
  for (let col = 0; col < 8; col++) {
    const square = files[col] + (8 - row);
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.dataset.square = square;
    cell.className = `square ${(row + col) % 2 ? 'dark-square' : 'light-square'}`;
    cell.tabIndex = square === 'e2' ? 0 : -1;
    cell.innerHTML = `${col === 0 ? `<span class="coord rank" aria-hidden="true">${8 - row}</span>` : ''}${row === 7 ? `<span class="coord file" aria-hidden="true">${files[col]}</span>` : ''}<span class="occupant"></span>`;
    squares.set(square, cell);
    board.append(cell);
  }
}

function persist() {
  save('game', { mode, difficulty, moves: moves.map(({ from, to, promotion }) => ({ from, to, promotion })), result, archive });
}

function renderBoard() {
  const last = moves.at(-1);
  const check = game.isCheck();
  for (const [square, cell] of squares) {
    const value = game.get(square);
    const token = value ? value.color + value.type : '';
    if (cell.dataset.piece !== token) {
      cell.querySelector('.occupant').innerHTML = value ? piece(value.type, value.color) : '';
      cell.dataset.piece = token;
    }
    const destination = legal.some((move) => move.to === square);
    const checkedKing = check && value?.type === 'k' && value.color === game.turn();
    cell.classList.toggle('last', last?.from === square || last?.to === square);
    cell.classList.toggle('selected', selected === square);
    cell.classList.toggle('legal', destination);
    cell.classList.toggle('capture', legal.some((move) => move.to === square && move.captured));
    cell.classList.toggle('check', checkedKing);
    const hinted = practice?.hint?.from === square || practice?.hint?.to === square;
    cell.classList.toggle('hinted', hinted);
    cell.setAttribute('aria-label', [square, value && `${side(value.color)} ${pieceNames[value.type]}`, destination && 'Legal move', hinted && (practice.hint.from === square ? 'Hint source' : 'Hint destination'), checkedKing && 'In check'].filter(Boolean).join(', '));
    cell.setAttribute('aria-pressed', selected === square);
  }
}

function renderPlayer(selector, color) {
  const ai = mode === 'ai' && color === 'b';
  const name = practice ? 'You' : mode === 'local' ? side(color) : ai ? 'Computer' : 'You';
  const captured = moves.filter((move) => move.color === color && move.captured);
  const container = $(selector);
  container.classList.toggle('active', (practice ? practice.step < practice.lesson.steps.length : !result) && game.turn() === color);
  container.innerHTML = `<span class="avatar ${color === 'b' ? 'avatar-black' : 'avatar-white'}">${icon(ai ? 'bot' : 'person')}</span>
    <div class="player-info"><strong>${name}</strong><small>${side(color)} pieces</small></div>
    <div class="captured" aria-label="${captured.length ? 'Captured ' + captured.map((move) => pieceNames[move.captured]).join(', ') : 'No captured pieces'}">
      ${captured.length ? captured.map((move) => piece(move.captured, opposite(color))).join('') : '<span>—</span>'}
    </div>`;
}

function renderHistory() {
  const table = $('#move-table');
  if (!moves.length) {
    table.innerHTML = '<table><thead><tr><th scope="col">#</th><th scope="col">White</th><th scope="col">Black</th></tr></thead><tbody><tr><td colspan="3" class="empty-moves">No moves yet.</td></tr></tbody></table>';
    return;
  }
  const rows = [];
  for (let index = 0; index < moves.length; index += 2) {
    rows.push(`<tr><th scope="row">${index / 2 + 1}</th><td>${esc(moves[index].san)}</td><td>${esc(moves[index + 1]?.san ?? '—')}</td></tr>`);
  }
  table.innerHTML = `<table><thead><tr><th scope="col">#</th><th scope="col">White</th><th scope="col">Black</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
  table.scrollTop = table.scrollHeight;
}

function render() {
  renderBoard();
  renderPlayer('#opponent', 'b');
  renderPlayer('#player', 'w');
  renderHistory();
  $('#opponent').hidden = Boolean(practice);
  $('#coach').hidden = !practice;
  $('.controls').hidden = Boolean(practice);
  $('.practice-card').hidden = !practice;
  $('.record-card').hidden = Boolean(practice);
  $('#game-title').textContent = practice ? 'Gambit Training' : 'Chess Arena';
  $('#game-subtitle').textContent = practice ? 'Play the opening as White.' : 'Pick a piece. Make your move.';
  if (practice) {
    renderPractice();
    return;
  }
  $('#mode-chip').innerHTML = mode === 'ai' ? `${icon('bot')} vs Computer <span>·</span> ${levels[difficulty][0]}` : `${icon('users')} Two players`;
  $('#undo').disabled = !moves.length;
  $('#resign').disabled = Boolean(result) || (mode === 'ai' && game.turn() === 'b');
  const thinking = !result && mode === 'ai' && game.turn() === 'b';
  pendingClaim = result || thinking ? null : drawClaim(game, moves);
  $('#claim-draw').hidden = !pendingClaim || pendingClaim.length === 0;
  const playerTurn = mode === 'local' ? `${side(game.turn())} to move` : 'Your turn';
  const victory = mode === 'ai' ? (result?.winner === 'w' ? 'You win!' : 'Computer wins') : `${side(result?.winner)} wins`;
  $('#status-title').textContent = result ? (result.winner ? victory : 'Draw') : thinking ? 'Computer is thinking…' : game.isCheck() ? 'Check!' : playerTurn;
  $('#status-detail').textContent = result ? result.reason : thinking ? (game.isCheck() ? 'Black is in check.' : 'Black to move.') : game.isCheck() ? `${playerTurn}. Protect the king!` : mode === 'ai' ? 'Tap a piece to see its legal moves.' : 'Tap a piece, then a highlighted square.';
  $('#status-dot').classList.toggle('alert', !result && game.isCheck());
  $('#stats').innerHTML = ['wins', 'losses', 'draws'].map((key) => `<div class="stat ${key}"><strong>${Number(archive.totals?.[key]) || 0}</strong><span>${key[0].toUpperCase() + key.slice(1)}</span></div>`).join('');
}

function scoreKey(outcome) {
  if (!outcome.winner) return 'draws';
  return outcome.winner === 'w' ? 'wins' : 'losses';
}

function finish(outcome) {
  const entry = { mode, difficulty, ...outcome, date: Date.now() };
  archive.games.unshift(entry);
  result = { ...outcome, recorded: true, previousGame: archive.games.length > 10 ? archive.games.pop() : null };
  if (mode === 'ai') archive.totals[scoreKey(outcome)]++;
}

function undoResult() {
  if (result?.recorded) {
    archive.games.shift();
    if (result.previousGame) archive.games.push(result.previousGame);
    if (mode === 'ai') archive.totals[scoreKey(result)]--;
  }
  result = null;
}

function clearSelection() {
  selected = null;
  legal = [];
  promotion = null;
}

function slide(from, to) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const origin = squares.get(from).getBoundingClientRect();
  const destination = squares.get(to).getBoundingClientRect();
  squares.get(to).querySelector('.occupant').animate([
    { transform: `translate(${origin.x - destination.x}px, ${origin.y - destination.y}px)` },
    { transform: 'translate(0, 0)' }
  ], { duration: 200, easing: 'cubic-bezier(.2,.8,.2,1)' });
}

function play(move) {
  const played = game.move(move);
  moves.push(played);
  clearSelection();
  const outcome = boardResult(game, moves);
  if (outcome) finish(outcome);
  persist();
  render();
  slide(played.from, played.to);
  if (played.isKingsideCastle()) slide('h' + played.to[1], 'f' + played.to[1]);
  if (played.isQueensideCastle()) slide('a' + played.to[1], 'd' + played.to[1]);
  playSound(played.isCapture() || played.isEnPassant());
  queueAI();
}

function stopAI() {
  clearTimeout(aiTimer);
  worker?.terminate();
  worker = null;
}

function queueAI() {
  stopAI();
  if (practice || result || mode !== 'ai' || game.turn() !== 'b') return;
  const receive = ({ move, reason }) => {
    stopAI();
    if (reason) {
      finish({ winner: null, reason });
      persist();
      render();
    } else if (move) play(move);
  };
  aiTimer = setTimeout(() => {
    const fallback = () => {
      const claim = drawClaim(game, moves);
      const move = chooseMove(game, difficulty, 180);
      const reason = typeof claim === 'string' ? claim : claim?.[0]?.reason;
      receive({ move, reason: move?.san.endsWith('#') ? undefined : reason });
    };
    try {
      worker = new Worker(new URL('./ai-worker.js', import.meta.url), { type: 'module' });
      worker.onmessage = (event) => receive(event.data);
      worker.onerror = fallback;
      worker.postMessage({ difficulty, moves: moves.map(({ from, to, promotion }) => ({ from, to, promotion })) });
    } catch {
      fallback();
    }
  }, 240);
}

function focusSquare(square) {
  board.querySelector('[tabindex="0"]').tabIndex = -1;
  const cell = squares.get(square);
  cell.tabIndex = 0;
  cell.focus({ preventScroll: true });
}

board.addEventListener('click', (event) => {
  const square = event.target.closest('[data-square]')?.dataset.square;
  const locked = practice ? practice.step === practice.lesson.steps.length : result || (mode === 'ai' && game.turn() === 'b');
  if (!square || locked) return;
  wakeSound();
  focusSquare(square);
  const available = legal.filter((move) => move.to === square);
  if (available.length > 1) {
    promotion = available;
    $('#promotion-options').innerHTML = available.map((move) => `<button type="button" data-promotion="${move.promotion}">${piece(move.promotion, move.color)}${pieceNames[move.promotion]}</button>`).join('');
    $('#promotion-dialog').showModal();
  } else if (available.length) {
    if (practice) practiceMove(available[0]);
    else play(available[0]);
  } else {
    selected = game.get(square)?.color === game.turn() && selected !== square ? square : null;
    legal = selected ? game.moves({ square, verbose: true }) : [];
    renderBoard();
  }
});

board.addEventListener('keydown', (event) => {
  const change = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[event.key];
  if (!change) return;
  const square = event.target.dataset.square;
  if (!square) return;
  event.preventDefault();
  const [file, rank] = [files.indexOf(square[0]) + change[0], Number(square[1]) + change[1]];
  if (file >= 0 && file < 8 && rank >= 1 && rank <= 8) focusSquare(files[file] + rank);
});

function wakeSound() {
  if (!settings.sound) return;
  const Audio = window.AudioContext ?? window.webkitAudioContext;
  if (!Audio) return;
  try {
    audio ??= new Audio();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  } catch {}
}

function playSound(capture) {
  if (!settings.sound || audio?.state !== 'running') return;
  const time = audio.currentTime;
  const tone = audio.createOscillator();
  const volume = audio.createGain();
  tone.type = 'sine';
  tone.frequency.setValueAtTime(capture ? 480 : 640, time);
  tone.frequency.exponentialRampToValueAtTime(capture ? 180 : 410, time + 0.12);
  volume.gain.setValueAtTime(0.12, time);
  volume.gain.exponentialRampToValueAtTime(0.001, time + 0.15);
  tone.connect(volume).connect(audio.destination);
  tone.start(time);
  tone.stop(time + 0.16);
}

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelectorAll('.close').forEach((control) => control.onclick = () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
}
$('#promotion-options').addEventListener('click', (event) => {
  const type = event.target.closest('[data-promotion]')?.dataset.promotion;
  const move = promotion?.find((candidate) => candidate.promotion === type);
  if (!move) return;
  $('#promotion-dialog').close();
  play(move);
});
$('#promotion-dialog').addEventListener('close', () => { promotion = null; });

function savePractice() {
  save('training', {
    completed: [...completedGambits],
    active: practice ? { id: practice.id, step: practice.step } : null
  });
}

function renderPractice() {
  const { lesson, step, hint, feedback } = practice;
  const next = lesson.steps[step];
  $('#mode-chip').innerHTML = `${icon('bulb')} ${step} of ${lesson.steps.length} moves`;
  $('#lesson-title').textContent = lesson.name;
  $('#lesson-goal').textContent = lesson.goal;
  $('#lesson-progress-label').textContent = `${step} of ${lesson.steps.length} moves solved`;
  $('#lesson-progress').max = lesson.steps.length;
  $('#lesson-progress').value = step;
  $('#practice-reset span').textContent = next ? 'Restart drill' : 'Practice again';
  $('#coach-status').textContent = next ? (feedback || (hint ? 'Hint' : 'Your move')) : 'Gambit complete!';
  $('#coach-detail').textContent = next ? (hint ? `${hint.from} to ${hint.to}. ${next.hint}` : next.hint) : lesson.takeaway;
  $('#practice-hint').hidden = !next;
  $('#practice-hint').setAttribute('aria-pressed', Boolean(hint));
  $('#practice-hint span').textContent = hint ? 'Hide hint' : 'Hint';
}

function startPractice(id, step = 0) {
  const lesson = gambits[id];
  stopAI();
  const regular = practice?.regular ?? { game, moves };
  practice = { id, lesson, step, regular, hint: null, feedback: '' };
  game = new Chess();
  moves = loadGambit(game, lesson, step);
  clearSelection();
  savePractice();
  render();
}

function practiceMove(move) {
  const step = practice.lesson.steps[practice.step];
  if (move.san !== step.move) {
    practice.feedback = 'That move is legal. Try the lesson move.';
    clearSelection();
    renderBoard();
    renderPractice();
    return;
  }
  moves.push(game.move(move));
  const reply = step.reply ? game.move(step.reply) : null;
  if (reply) moves.push(reply);
  practice.step++;
  practice.hint = null;
  practice.feedback = reply ? `Nice move! Black played ${reply.san}.` : '';
  if (practice.step === practice.lesson.steps.length) completedGambits.add(practice.id);
  clearSelection();
  savePractice();
  render();
  const animated = reply ?? move;
  slide(animated.from, animated.to);
  playSound(Boolean(animated.captured));
}

function openGambits() {
  $('#training-count').textContent = `${completedGambits.size} of ${Object.keys(gambits).length} gambits completed`;
  $('#gambit-list').innerHTML = Object.entries(gambits).map(([id, { name, goal }]) => `
    <button type="button" data-gambit="${id}">
      <span><strong>${name}</strong><small>${goal}</small></span>
      ${completedGambits.has(id) ? '<span class="gambit-done">Done</span>' : icon('chevron')}
    </button>
  `).join('');
  $('#training-dialog').showModal();
}

$('#training').onclick = openGambits;
$('#practice-choose').onclick = openGambits;
$('#gambit-list').onclick = (event) => {
  const id = event.target.closest('[data-gambit]')?.dataset.gambit;
  if (!id) return;
  $('#training-dialog').close();
  startPractice(id);
  $('#game-title').focus();
};
$('#practice-reset').onclick = () => {
  startPractice(practice.id);
  $('#game-title').focus();
};
$('#practice-exit').onclick = () => {
  ({ game, moves } = practice.regular);
  practice = null;
  clearSelection();
  savePractice();
  render();
  queueAI();
  $('#game-title').focus();
};
$('#practice-hint').onclick = () => {
  const next = practice.lesson.steps[practice.step];
  if (!next) return;
  practice.hint = practice.hint ? null : game.moves({ verbose: true }).find((move) => move.san === next.move);
  practice.feedback = '';
  renderBoard();
  renderPractice();
};

function renderSetup() {
  document.querySelectorAll('[data-mode]').forEach((control) => control.setAttribute('aria-pressed', control.dataset.mode === draftMode));
  $('#difficulty-options').hidden = draftMode === 'local';
}
$('#new-game').onclick = () => {
  draftMode = mode;
  $(`[name="difficulty"][value="${difficulty}"]`).checked = true;
  $('#setup-note').hidden = moves.length === 0 || Boolean(result);
  renderSetup();
  $('#setup-dialog').showModal();
};
$('#modes').onclick = (event) => {
  const control = event.target.closest('[data-mode]');
  if (!control) return;
  draftMode = control.dataset.mode;
  renderSetup();
};
$('#start').onclick = () => {
  stopAI();
  mode = draftMode;
  difficulty = $('[name="difficulty"]:checked').value;
  game.reset();
  moves = [];
  result = null;
  clearSelection();
  $('#setup-dialog').close();
  persist();
  render();
};
$('#undo').onclick = () => {
  if (!moves.length) return;
  stopAI();
  undoResult();
  const count = mode === 'ai' && game.turn() === 'w' ? 2 : 1;
  for (let i = 0; i < count && moves.length; i++) {
    game.undo();
    moves.pop();
  }
  clearSelection();
  persist();
  render();
};
$('#resign').onclick = () => {
  $('#resign-note').textContent = mode === 'ai' ? 'The computer will win this game.' : `${side(game.turn())} will resign. ${side(opposite(game.turn()))} will win.`;
  $('#resign-dialog').showModal();
};
$('#confirm-resign').onclick = () => {
  stopAI();
  finish({ winner: opposite(game.turn()), reason: 'Resignation' });
  clearSelection();
  persist();
  render();
  $('#resign-dialog').close();
};
$('#claim-draw').onclick = () => {
  $('#claim-note').textContent = typeof pendingClaim === 'string' ? `You can claim a draw by ${pendingClaim.toLowerCase()}.` : 'Choose the move you would make to reach a draw.';
  $('#claim-options').innerHTML = typeof pendingClaim === 'string' ? '<button type="button" class="button primary" data-claim="current">Claim draw</button>'
    : pendingClaim.map(({ move, reason }, index) => `<button type="button" class="button secondary" data-claim="${index}">${esc(move.san)} · ${reason}</button>`).join('');
  $('#claim-dialog').showModal();
};
$('#claim-options').onclick = (event) => {
  const action = event.target.closest('[data-claim]')?.dataset.claim;
  if (action === undefined) return;
  const reason = action === 'current' ? pendingClaim : pendingClaim[Number(action)].reason;
  finish({ winner: null, reason });
  clearSelection();
  persist();
  render();
  $('#claim-dialog').close();
};
$('#settings').onclick = () => $('#settings-dialog').showModal();
$('#sound').checked = settings.sound;
$('#sound').onchange = (event) => {
  settings.sound = event.target.checked;
  save('settings', settings);
  wakeSound();
  playSound(false);
};
function applyTheme() {
  document.documentElement.dataset.theme = settings.theme;
  $(`[name="theme"][value="${settings.theme}"]`).checked = true;
}
$('.theme-options').onchange = (event) => {
  settings.theme = event.target.value;
  applyTheme();
  save('settings', settings);
};
$('#archive').onclick = () => {
  const list = $('#archive-list');
  const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
  list.innerHTML = archive.games.length ? archive.games.map((entry) => {
    const outcome = !entry.winner ? 'Draw' : entry.mode === 'local' ? `${side(entry.winner)} won` : entry.winner === 'w' ? 'You won' : 'Computer won';
    const matchup = entry.mode === 'local' ? 'Two players' : `Computer · ${levels[choice(levels, entry.difficulty, 'easy')][0]}`;
    return `<div class="archive-row"><div><strong>${outcome}</strong><small>${matchup} · ${esc(entry.reason)}</small></div><time>${dateFormat.format(entry.date)}</time></div>`;
  }).join('') : '<p class="dialog-note">Finished games will appear here.</p>';
  $('#archive-dialog').showModal();
};
$('#install').onclick = () => $('#install-dialog').showModal();
$('#offline-message').textContent = 'Connect once to get Ali Chess ready for offline play.';
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(new URL('sw.js', document.baseURI)).then(() => navigator.serviceWorker.ready).then(() => {
    $('#offline-message').textContent = 'This copy of Ali Chess is ready to play offline.';
    $('#install').classList.add('is-ready');
  }).catch(() => {
    $('#offline-message').textContent = 'Offline setup could not finish. Open the game while online and try reloading.';
  });
} else {
  $('#offline-message').textContent = 'Offline play is available in the production app over HTTPS.';
}

applyTheme();
const active = savedPractice?.active;
if (active && Object.hasOwn(gambits, active.id) && Number.isInteger(active.step)
    && active.step >= 0 && active.step <= gambits[active.id].steps.length) {
  startPractice(active.id, active.step);
} else {
  render();
  queueAI();
}
