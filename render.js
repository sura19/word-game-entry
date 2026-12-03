// render.js — what the player sees: the how-to-play screen, the board, the
// steal banner, and the results. One file, one job: turn the state into HTML.
// Every screen is built to be readable at a glance when shrunk: big type,
// high contrast, no text near an edge, nothing empty.
import { TOTAL_ROUNDS, currentWord, rankFor } from './thief.js';

const WORD_COUNT = 2788;

function esc(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function header(state) {
  const best = state.bestWord ? `${esc(state.bestWord.word)} +${state.bestWord.points}` : '—';
  return `
  <header class="hud">
    <div class="hud-brand">LETTER&nbsp;THIEF</div>
    <div class="hud-mid">ROUND ${state.round} / ${TOTAL_ROUNDS}</div>
    <div class="hud-right">
      <span class="hud-score">SCORE <b>${state.score}</b></span>
      <span class="hud-best">BEST <b>${best}</b></span>
    </div>
  </header>`;
}

function demandBanner(state) {
  if (state.round === 1 || !state.required) {
    return `<div class="demand demand-free">ROUND 1 IS FREE — SPELL ANY WORD</div>`;
  }
  return `<div class="demand">THE THIEF DEMANDS THE LETTER <span class="demand-letter">${esc(state.required)}</span> — YOUR WORD MUST USE IT</div>`;
}

function pouch(state) {
  const letters = state.pouch.length
    ? state.pouch.map((l) => `<span class="pouch-tile">${esc(l)}</span>`).join('')
    : '<span class="pouch-empty">empty… for now</span>';
  return `
  <div class="pouch">
    <div class="pouch-title">THE THIEF'S POUCH</div>
    <div class="pouch-letters">${letters}</div>
  </div>`;
}

function rackTiles(state) {
  return state.rack
    .map(
      (tile, i) => `<button class="tile${tile.picked ? ' picked' : ''}" data-action="pick" data-index="${i}" ${state.phase !== 'play' ? 'disabled' : ''}>
        <span class="tile-letter">${esc(tile.letter)}</span><span class="tile-value">${tile.value}</span>
      </button>`,
    )
    .join('');
}

function historyList(state) {
  if (!state.history.length) return '<div class="history-empty">No words yet — the thief is waiting.</div>';
  return state.history
    .map(
      (h) => `<div class="history-row"><span>R${h.round}</span><b>${esc(h.word)}</b><span>+${h.points}</span></div>`,
    )
    .join('');
}

function playScreen(state) {
  const word = currentWord(state);
  const wordBoxes = word
    ? word.split('').map((ch) => `<span class="word-box">${esc(ch)}</span>`).join('')
    : '<span class="word-placeholder">SPELL A WORD</span>';
  return `
  ${header(state)}
  ${demandBanner(state)}
  <div class="board">
    <div class="board-left">
      ${pouch(state)}
      <div class="history">
        <div class="history-title">WORDS SO FAR</div>
        ${historyList(state)}
      </div>
    </div>
    <div class="board-main">
      <div class="word-display">${wordBoxes}</div>
      <div class="feedback ${state.feedback.kind}">${esc(state.feedback.text)}</div>
      <div class="rack">${rackTiles(state)}</div>
      <div class="actions">
        <button class="btn btn-primary" data-action="submit">SUBMIT&nbsp;(ENTER)</button>
        <button class="btn" data-action="clear">CLEAR</button>
        <button class="btn" data-action="shuffle">SHUFFLE&nbsp;(S)</button>
        <button class="btn btn-ghost" data-action="howto">HOW TO PLAY</button>
      </div>
    </div>
  </div>
  <footer class="foot">Click tiles or type letters · ENTER submits · BACKSPACE undoes · Long words score more</footer>`;
}

function stealScreen(state) {
  const steal = state.steal;
  return `
  ${header(state)}
  ${demandBanner(state)}
  <div class="board board-dim">
    <div class="board-left">
      ${pouch(state)}
      <div class="history">
        <div class="history-title">WORDS SO FAR</div>
        ${historyList(state)}
      </div>
    </div>
    <div class="board-main">
      <div class="word-display">${steal.word.split('').map((ch) => `<span class="word-box">${esc(ch)}</span>`).join('')}</div>
      <div class="feedback good">+${steal.points}! The thief stole your ${steal.letter}.</div>
      <div class="rack">${rackTiles(state)}</div>
    </div>
  </div>
  <div class="steal-overlay">
    <div class="steal-card">
      <div class="steal-eyes">👁️&nbsp;👁️</div>
      <div class="steal-title">THE THIEF STOLE YOUR ${esc(steal.letter)}!</div>
      <div class="steal-sub">"${esc(steal.word)}" scored +${steal.points} — but your best letter is his now.</div>
      <div class="steal-sub">Your next word MUST use the letter ${esc(steal.letter)}.</div>
      <button class="btn btn-primary btn-big" data-action="advance">${state.round >= TOTAL_ROUNDS ? 'SEE RESULTS' : 'NEXT ROUND →'}</button>
    </div>
  </div>`;
}

function howtoScreen(state, inProgress) {
  return `
  <div class="howto">
    <div class="howto-kicker">A WORD GAME WITH A THIEF IN IT</div>
    <h1 class="howto-title">LETTER THIEF</h1>
    <p class="howto-tag">Spell a word. Lose a letter. Steal it back.</p>
    <div class="howto-twist">THE TWIST — every word you spell feeds the thief. He steals your
      best letter, and your next word must win it back.</div>
    <div class="howto-rules">
      <div class="rule"><span class="rule-num">1</span><span><b>Spell a word.</b> Click tiles or type letters — words need 3 or more letters.</span></div>
      <div class="rule"><span class="rule-num">2</span><span><b>Press ENTER to submit.</b> Real words only — the dictionary of ${WORD_COUNT.toLocaleString('en-US')} words decides.</span></div>
      <div class="rule"><span class="rule-num">3</span><span><b>The thief steals your best letter.</b> Highest value goes in his pouch.</span></div>
      <div class="rule"><span class="rule-num">4</span><span><b>Your next word MUST use the stolen letter.</b> 7 rounds — outsmart him!</span></div>
    </div>
    <div class="howto-controls">CONTROLS — Mouse: click tiles · Keyboard: type letters, ENTER submit, BACKSPACE undo, S shuffle</div>
    <div class="howto-stats">7 ROUNDS &nbsp;·&nbsp; 9 TILES &nbsp;·&nbsp; 1 THIEF &nbsp;·&nbsp; ${WORD_COUNT.toLocaleString('en-US')} WORDS</div>
    <button class="btn btn-primary btn-big" data-action="start">${inProgress ? 'RESUME THE HEIST' : 'START THE HEIST'}</button>
  </div>`;
}

function endScreen(state) {
  const rank = rankFor(state.score);
  const rows = state.history
    .map(
      (h) => `<div class="history-row"><span>ROUND ${h.round}</span><b>${esc(h.word)}</b><span>+${h.points}</span></div>`,
    )
    .join('');
  const haul = state.pouch.map((l) => `<span class="pouch-tile">${esc(l)}</span>`).join('');
  return `
  <div class="end">
    <div class="end-kicker">THE HEIST IS OVER</div>
    <h1 class="end-title">${esc(rank.title)}</h1>
    <p class="end-note">${esc(rank.note)}</p>
    <div class="end-score">FINAL SCORE <b>${state.score}</b></div>
    <div class="end-grid">
      <div class="end-panel">
        <div class="history-title">YOUR 7 WORDS</div>
        ${rows}
        <div class="history-row history-total"><span>BEST WORD</span><b>${esc(state.bestWord.word)}</b><span>+${state.bestWord.points}</span></div>
      </div>
      <div class="end-panel">
        <div class="history-title">THE THIEF'S HAUL</div>
        <div class="pouch-letters">${haul}</div>
        <p class="end-haul-note">Seven letters, stolen fair and square — one per word you spelled.</p>
        <button class="btn btn-primary btn-big" data-action="restart">PLAY AGAIN</button>
      </div>
    </div>
  </div>`;
}

// Render the whole screen from the state, then announce it for screen readers.
export function render(state) {
  const screen = document.getElementById('screen');
  let html;
  if (state.phase === 'howto') html = howtoScreen(state, state.history.length > 0 || state.round > 1);
  else if (state.phase === 'play') html = playScreen(state);
  else if (state.phase === 'steal') html = stealScreen(state);
  else html = endScreen(state);
  screen.innerHTML = html;
  const status = document.getElementById('status');
  if (status) {
    status.textContent =
      state.phase === 'howto'
        ? 'Letter Thief: how to play.'
        : state.phase === 'end'
          ? `Game over. Final score ${state.score}. ${rankFor(state.score).title}.`
          : `Round ${state.round} of ${TOTAL_ROUNDS}. Score ${state.score}. ${state.feedback.text}`;
  }
}
