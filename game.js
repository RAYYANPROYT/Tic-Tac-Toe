/**
 * Game Module — Tic Tac Toe
 * Controls UI, game loop, animations, and background effects.
 */

// ─── STATE ─────────────────────────────────────────────────────────────────
let gameState = {
  board: [],
  size: 3,
  difficulty: 'easy',
  currentPlayer: 'X',     // X = human, O = AI
  gameOver: false,
  scores: { X: 0, O: 0, draw: 0 },
  winLines: [],
  aiDelay: { easy: 300, medium: 500, hard: 800 },
};

// ─── DOM ───────────────────────────────────────────────────────────────────
const menuScreen   = document.getElementById('menu-screen');
const gameScreen   = document.getElementById('game-screen');
const boardEl      = document.getElementById('board');
const statusText   = document.getElementById('status-text');
const statusIndicator = document.getElementById('status-indicator');
const modeLabel    = document.getElementById('mode-label');
const diffLabel    = document.getElementById('diff-label');
const aiThinking   = document.getElementById('ai-thinking');
const winOverlay   = document.getElementById('win-overlay');
const winIcon      = document.getElementById('win-icon');
const winText      = document.getElementById('win-text');
const winSub       = document.getElementById('win-sub');
const scoreX       = document.getElementById('score-x-val');
const scoreO       = document.getElementById('score-o-val');
const scoreDraw    = document.getElementById('score-draw-val');
const particleCanvas = document.getElementById('particle-canvas');

// ─── INIT ──────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initBackground();
  bindMenuEvents();
  bindGameEvents();
});

// ─── MENU EVENTS ──────────────────────────────────────────────────────────
function bindMenuEvents() {
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      gameState.size = parseInt(btn.dataset.size);
    });
  });

  document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      gameState.difficulty = btn.dataset.diff;
    });
  });

  document.getElementById('start-btn').addEventListener('click', startGame);
}

// ─── GAME EVENTS ──────────────────────────────────────────────────────────
function bindGameEvents() {
  document.getElementById('back-btn').addEventListener('click', goToMenu);
  document.getElementById('restart-btn').addEventListener('click', () => newRound(false));
  document.getElementById('play-again-btn').addEventListener('click', () => {
    hideOverlay();
    newRound(false);
  });
  document.getElementById('menu-btn').addEventListener('click', () => {
    hideOverlay();
    goToMenu();
  });
}

// ─── NAVIGATION ───────────────────────────────────────────────────────────
function startGame() {
  menuScreen.classList.remove('active');
  gameScreen.classList.add('active');

  modeLabel.textContent = `${gameState.size}×${gameState.size}`;
  diffLabel.textContent = gameState.difficulty.toUpperCase();

  gameState.scores = { X: 0, O: 0, draw: 0 };
  updateScoreboard();
  newRound(true);
}

function goToMenu() {
  gameScreen.classList.remove('active');
  menuScreen.classList.add('active');
  clearTimeout(gameState.aiTimer);
}

// ─── ROUND MANAGEMENT ─────────────────────────────────────────────────────
function newRound(isFirst) {
  const size = gameState.size;
  gameState.board = Array(size * size).fill(null);
  gameState.gameOver = false;
  gameState.currentPlayer = 'X';
  gameState.winLines = AI.generateWinLines(size);

  renderBoard();
  setStatus('YOUR TURN', 'X');
  aiThinking.classList.add('hidden');
  clearTimeout(gameState.aiTimer);
}

// ─── BOARD RENDER ─────────────────────────────────────────────────────────
function renderBoard() {
  const size = gameState.size;
  boardEl.className = `board-${size}`;
  boardEl.innerHTML = '';
  boardEl.style.gridTemplateColumns = `repeat(${size}, 1fr)`;

  gameState.board.forEach((_, i) => {
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.dataset.index = i;

    const sym = document.createElement('span');
    sym.className = 'cell-symbol';
    cell.appendChild(sym);

    cell.addEventListener('click', () => handleCellClick(i));
    boardEl.appendChild(cell);
  });
}

// ─── CELL CLICK ───────────────────────────────────────────────────────────
function handleCellClick(index) {
  if (gameState.gameOver) return;
  if (gameState.currentPlayer !== 'X') return;
  if (gameState.board[index] !== null) return;

  placeMove(index, 'X');

  if (gameState.gameOver) return;

  // AI turn
  triggerAI();
}

// ─── PLACE MOVE ───────────────────────────────────────────────────────────
function placeMove(index, player) {
  gameState.board[index] = player;

  const cell = boardEl.querySelector(`[data-index="${index}"]`);
  const sym  = cell.querySelector('.cell-symbol');

  cell.classList.add('taken', `${player.toLowerCase()}-cell`);
  sym.textContent = player;
  // Force reflow to re-trigger animation
  sym.classList.remove('pop-in');
  void sym.offsetWidth;
  sym.classList.add('pop-in');

  // Check result
  const winLine = AI.checkWinner(gameState.board, player, gameState.winLines);
  if (winLine) {
    endGame(player, winLine);
    return;
  }
  if (AI.getEmpty(gameState.board).length === 0) {
    endGame(null, null);
    return;
  }

  // Switch turn
  gameState.currentPlayer = player === 'X' ? 'O' : 'X';
  setStatus(
    gameState.currentPlayer === 'X' ? 'YOUR TURN' : 'AI TURN',
    gameState.currentPlayer
  );
}

// ─── AI TRIGGER ───────────────────────────────────────────────────────────
function triggerAI() {
  if (gameState.gameOver) return;

  const delay = gameState.aiDelay[gameState.difficulty];
  aiThinking.classList.remove('hidden');
  setStatus('AI THINKING...', 'O');

  gameState.aiTimer = setTimeout(() => {
    if (gameState.gameOver) return;

    // Run AI in a non-blocking way via setTimeout(0) after a tick
    setTimeout(() => {
      const boardCopy = [...gameState.board];
      const move = AI.getBestMove(boardCopy, gameState.size, gameState.difficulty);
      aiThinking.classList.add('hidden');

      if (move === undefined || move === null) return;
      placeMove(move, 'O');
    }, 0);
  }, delay);
}

// ─── END GAME ─────────────────────────────────────────────────────────────
function endGame(winner, winLine) {
  gameState.gameOver = true;

  if (winLine) {
    highlightWin(winLine, winner);
  }

  setTimeout(() => {
    if (winner === 'X') {
      gameState.scores.X++;
      showOverlay('X', '🏆 YOU WIN!', 'Nicely played!');
      launchParticles('x');
    } else if (winner === 'O') {
      gameState.scores.O++;
      showOverlay('O', '💀 AI WINS', 'Better luck next time.');
      launchParticles('o');
    } else {
      gameState.scores.draw++;
      showOverlay(null, '⚡ DRAW', 'Perfectly balanced.');
      launchParticles('draw');
    }
    updateScoreboard(winner || 'draw');
  }, winLine ? 700 : 200);
}

// ─── HIGHLIGHT WIN CELLS ──────────────────────────────────────────────────
function highlightWin(line, winner) {
  line.forEach(i => {
    const cell = boardEl.querySelector(`[data-index="${i}"]`);
    if (cell) {
      setTimeout(() => cell.classList.add('win-cell'), 50);
    }
  });
}

// ─── STATUS BAR ───────────────────────────────────────────────────────────
function setStatus(text, player) {
  statusText.textContent = text;
  statusIndicator.className = 'indicator';
  if (player === 'X') statusIndicator.classList.add('x-indicator');
  else if (player === 'O') statusIndicator.classList.add('o-indicator');
}

// ─── SCOREBOARD ───────────────────────────────────────────────────────────
function updateScoreboard(justScored) {
  const animateVal = (el, val) => {
    el.textContent = val;
    el.classList.remove('bump');
    void el.offsetWidth;
    if (justScored) el.classList.add('bump');
    setTimeout(() => el.classList.remove('bump'), 500);
  };

  if (justScored === 'X')    animateVal(scoreX, gameState.scores.X);
  else if (justScored === 'O') animateVal(scoreO, gameState.scores.O);
  else if (justScored === 'draw') animateVal(scoreDraw, gameState.scores.draw);
  else {
    scoreX.textContent    = gameState.scores.X;
    scoreO.textContent    = gameState.scores.O;
    scoreDraw.textContent = gameState.scores.draw;
  }
}

// ─── WIN OVERLAY ──────────────────────────────────────────────────────────
function showOverlay(winner, text, sub) {
  if (winner === 'X') {
    winIcon.textContent = 'X';
    winIcon.style.color = 'var(--x-color)';
    winIcon.style.textShadow = '0 0 30px var(--x-glow)';
    winText.style.color = 'var(--x-color)';
  } else if (winner === 'O') {
    winIcon.textContent = 'O';
    winIcon.style.color = 'var(--o-color)';
    winIcon.style.textShadow = '0 0 30px var(--o-glow)';
    winText.style.color = 'var(--o-color)';
  } else {
    winIcon.textContent = '=';
    winIcon.style.color = 'var(--draw-color)';
    winIcon.style.textShadow = '0 0 30px rgba(245,166,35,0.5)';
    winText.style.color = 'var(--draw-color)';
  }

  winText.textContent = text;
  winSub.textContent  = sub;

  winOverlay.classList.remove('hidden');
  winOverlay.classList.add('visible');
}

function hideOverlay() {
  winOverlay.classList.remove('visible');
  winOverlay.classList.add('hidden');
}

// ─── PARTICLE SYSTEM ──────────────────────────────────────────────────────
function launchParticles(type) {
  const canvas = particleCanvas;
  canvas.width  = winOverlay.clientWidth;
  canvas.height = winOverlay.clientHeight;
  const ctx = canvas.getContext('2d');

  const colors = {
    x:    ['#00f5ff', '#00d4e8', '#80faff', '#ffffff'],
    o:    ['#ff3cac', '#ff80d5', '#ffb3e6', '#ffffff'],
    draw: ['#f5a623', '#ffc55e', '#ffdd99', '#ffffff'],
  };
  const palette = colors[type];

  const particles = [];
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;

  for (let i = 0; i < 80; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 3 + Math.random() * 8;
    particles.push({
      x: cx, y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2,
      size: 3 + Math.random() * 5,
      color: palette[Math.floor(Math.random() * palette.length)],
      alpha: 1,
      gravity: 0.25,
      life: 1,
    });
  }

  let frame;
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    for (const p of particles) {
      p.vy += p.gravity;
      p.x  += p.vx;
      p.y  += p.vy;
      p.life -= 0.018;
      p.alpha = Math.max(0, p.life);

      if (p.alpha > 0) {
        alive = true;
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle   = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur  = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (alive) frame = requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  if (frame) cancelAnimationFrame(frame);
  draw();
}

// ─── ANIMATED BACKGROUND ──────────────────────────────────────────────────
function initBackground() {
  const canvas = document.getElementById('bg-canvas');
  const ctx    = canvas.getContext('2d');

  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  // Floating grid dots
  const dots = [];
  for (let i = 0; i < 80; i++) {
    dots.push({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 0.5 + Math.random() * 1.5,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      alpha: 0.1 + Math.random() * 0.3,
    });
  }

  // Shooting lines
  const lines = [];
  function spawnLine() {
    const isX = Math.random() > 0.5;
    lines.push({
      x: isX ? -10 : Math.random() * canvas.width,
      y: isX ? Math.random() * canvas.height : -10,
      vx: isX ? 1.5 + Math.random() * 2 : 0,
      vy: isX ? 0 : 1.5 + Math.random() * 2,
      len: 60 + Math.random() * 100,
      alpha: 0.06 + Math.random() * 0.08,
      color: Math.random() > 0.5 ? '#00f5ff' : '#ff3cac',
    });
  }
  for (let i = 0; i < 5; i++) spawnLine();

  let tick = 0;

  function drawBg() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Grid
    ctx.strokeStyle = 'rgba(0,245,255,0.03)';
    ctx.lineWidth   = 1;
    const gs = 60;
    for (let x = 0; x < canvas.width; x += gs) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += gs) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
    }

    // Dots
    for (const d of dots) {
      d.x += d.vx; d.y += d.vy;
      if (d.x < 0) d.x = canvas.width;
      if (d.x > canvas.width) d.x = 0;
      if (d.y < 0) d.y = canvas.height;
      if (d.y > canvas.height) d.y = 0;

      ctx.globalAlpha = d.alpha;
      ctx.fillStyle   = '#00f5ff';
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shooting lines
    for (let i = lines.length - 1; i >= 0; i--) {
      const l = lines[i];
      l.x += l.vx; l.y += l.vy;
      if (l.x > canvas.width + l.len || l.y > canvas.height + l.len) {
        lines.splice(i, 1);
        if (Math.random() > 0.4) spawnLine();
        continue;
      }
      ctx.globalAlpha = l.alpha;
      ctx.strokeStyle = l.color;
      ctx.lineWidth   = 1;
      ctx.shadowColor = l.color;
      ctx.shadowBlur  = 4;
      ctx.beginPath();
      ctx.moveTo(l.x, l.y);
      ctx.lineTo(l.x - l.vx * l.len, l.y - l.vy * l.len);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    ctx.globalAlpha = 1;
    tick++;
    requestAnimationFrame(drawBg);
  }

  drawBg();
}
