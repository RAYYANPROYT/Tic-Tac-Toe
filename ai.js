/**
 * AI Module — Tic Tac Toe
 * Supports 3×3, 4×4, 5×5 boards
 * Easy: random | Medium: win/block aware | Hard: minimax + alpha-beta pruning
 */

const AI = (() => {
  // Win length required per board size
  const WIN_LENGTH = { 3: 3, 4: 4, 5: 4 };

  // Depth limits for minimax to keep it responsive
  const DEPTH_LIMIT = { 3: 9, 4: 5, 5: 4 };

  /**
   * Generate all winning lines for a given board size.
   */
  function generateWinLines(size) {
    const lines = [];
    const wl = WIN_LENGTH[size];

    // Rows
    for (let r = 0; r < size; r++) {
      for (let c = 0; c <= size - wl; c++) {
        const line = [];
        for (let k = 0; k < wl; k++) line.push(r * size + c + k);
        lines.push(line);
      }
    }
    // Cols
    for (let c = 0; c < size; c++) {
      for (let r = 0; r <= size - wl; r++) {
        const line = [];
        for (let k = 0; k < wl; k++) line.push((r + k) * size + c);
        lines.push(line);
      }
    }
    // Diag TL→BR
    for (let r = 0; r <= size - wl; r++) {
      for (let c = 0; c <= size - wl; c++) {
        const line = [];
        for (let k = 0; k < wl; k++) line.push((r + k) * size + (c + k));
        lines.push(line);
      }
    }
    // Diag TR→BL
    for (let r = 0; r <= size - wl; r++) {
      for (let c = wl - 1; c < size; c++) {
        const line = [];
        for (let k = 0; k < wl; k++) line.push((r + k) * size + (c - k));
        lines.push(line);
      }
    }
    return lines;
  }

  /**
   * Check if a player has won.
   */
  function checkWinner(board, player, lines) {
    for (const line of lines) {
      if (line.every(i => board[i] === player)) return line;
    }
    return null;
  }

  /**
   * Get all empty cell indices.
   */
  function getEmpty(board) {
    return board.map((v, i) => v === null ? i : -1).filter(i => i !== -1);
  }

  // ─── EASY: purely random ──────────────────────────────────────────────────
  function easyMove(board) {
    const empty = getEmpty(board);
    return empty[Math.floor(Math.random() * empty.length)];
  }

  // ─── MEDIUM: win if possible, block if needed, else random ───────────────
  function mediumMove(board, size) {
    const lines = generateWinLines(size);
    const empty = getEmpty(board);

    // 1. Take winning move if available
    for (const i of empty) {
      const copy = [...board];
      copy[i] = 'O';
      if (checkWinner(copy, 'O', lines)) return i;
    }
    // 2. Block player's winning move
    for (const i of empty) {
      const copy = [...board];
      copy[i] = 'X';
      if (checkWinner(copy, 'X', lines)) return i;
    }
    // 3. Prefer center, then corners, then edges
    const center = Math.floor(board.length / 2);
    if (board[center] === null) return center;

    const corners = [0, size - 1, size * (size - 1), size * size - 1];
    const freeCorner = corners.filter(i => board[i] === null);
    if (freeCorner.length) return freeCorner[Math.floor(Math.random() * freeCorner.length)];

    return empty[Math.floor(Math.random() * empty.length)];
  }

  // ─── HARD: minimax with alpha-beta pruning ────────────────────────────────

  /**
   * Heuristic for non-terminal states (used when depth limit hit)
   */
  function heuristic(board, lines) {
    let score = 0;
    for (const line of lines) {
      const vals = line.map(i => board[i]);
      const oCount = vals.filter(v => v === 'O').length;
      const xCount = vals.filter(v => v === 'X').length;
      if (oCount > 0 && xCount === 0) score += Math.pow(10, oCount);
      if (xCount > 0 && oCount === 0) score -= Math.pow(10, xCount);
    }
    return score;
  }

  function minimax(board, depth, isMax, alpha, beta, lines, maxDepth) {
    const oWin = checkWinner(board, 'O', lines);
    const xWin = checkWinner(board, 'X', lines);
    const empty = getEmpty(board);

    if (oWin) return 1000 + depth;   // AI wins sooner = better
    if (xWin) return -(1000 + depth);
    if (empty.length === 0) return 0;
    if (depth >= maxDepth) return heuristic(board, lines);

    if (isMax) {
      let best = -Infinity;
      for (const i of empty) {
        board[i] = 'O';
        const val = minimax(board, depth + 1, false, alpha, beta, lines, maxDepth);
        board[i] = null;
        best = Math.max(best, val);
        alpha = Math.max(alpha, best);
        if (beta <= alpha) break;
      }
      return best;
    } else {
      let best = Infinity;
      for (const i of empty) {
        board[i] = 'X';
        const val = minimax(board, depth + 1, true, alpha, beta, lines, maxDepth);
        board[i] = null;
        best = Math.min(best, val);
        beta = Math.min(beta, best);
        if (beta <= alpha) break;
      }
      return best;
    }
  }

  function hardMove(board, size) {
    const lines = generateWinLines(size);
    const empty = getEmpty(board);
    const maxDepth = DEPTH_LIMIT[size];

    // On large boards with mostly empty cells, limit candidates to smart moves
    const candidates = empty.length > 16
      ? getSmartCandidates(board, size, empty)
      : empty;

    let bestScore = -Infinity;
    let bestMove = candidates[0];

    for (const i of candidates) {
      board[i] = 'O';
      const score = minimax(board, 0, false, -Infinity, Infinity, lines, maxDepth);
      board[i] = null;
      if (score > bestScore) {
        bestScore = score;
        bestMove = i;
      }
    }
    return bestMove;
  }

  /**
   * For large boards: only consider cells adjacent to occupied cells,
   * plus a few random ones (prevents brute-forcing all 25 empty cells).
   */
  function getSmartCandidates(board, size, empty) {
    const occupied = board.map((v, i) => v !== null ? i : -1).filter(i => i !== -1);
    const adjacent = new Set();

    for (const idx of occupied) {
      const r = Math.floor(idx / size);
      const c = idx % size;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
            const ni = nr * size + nc;
            if (board[ni] === null) adjacent.add(ni);
          }
        }
      }
    }
    const result = [...adjacent];
    // Pad with random empties if not enough candidates
    if (result.length < 4) {
      for (const i of empty) {
        if (!adjacent.has(i)) result.push(i);
        if (result.length >= 8) break;
      }
    }
    return result;
  }

  // ─── PUBLIC API ──────────────────────────────────────────────────────────
  return {
    generateWinLines,
    checkWinner,
    getEmpty,
    getBestMove(board, size, difficulty) {
      if (difficulty === 'easy')   return easyMove(board);
      if (difficulty === 'medium') return mediumMove(board, size);
      if (difficulty === 'hard')   return hardMove(board, size);
    }
  };
})();
