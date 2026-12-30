/**
 * Sudoku engine – bitmask based solver with MRV heuristic.
 * Everything is synchronous and fast enough to run on the main thread.
 */

export type Difficulty = "easy" | "medium" | "hard" | "expert";

export interface DifficultySpec {
  label: string;
  /** number of clues that should remain in the puzzle */
  clues: number;
  /** mistakes allowed before the round is lost */
  mistakes: number;
}

export const DIFFICULTIES: Record<Difficulty, DifficultySpec> = {
  easy: { label: "Leicht", clues: 40, mistakes: 5 },
  medium: { label: "Mittel", clues: 34, mistakes: 4 },
  hard: { label: "Schwer", clues: 28, mistakes: 3 },
  expert: { label: "Experte", clues: 24, mistakes: 2 },
};

export const DIFFICULTY_ORDER: Difficulty[] = ["easy", "medium", "hard", "expert"];

export const CELL_COUNT = 81;

/** popcount for every 9 bit mask */
const POP = new Uint8Array(1 << 10);
for (let i = 1; i < POP.length; i++) POP[i] = POP[i >> 1] + (i & 1);

/** single-bit -> digit (1..9) */
const DIGIT: Uint8Array = new Uint8Array(1 << 10);
for (let d = 1; d <= 9; d++) DIGIT[1 << d] = d;

/** bits 1..9 set, bit 0 unused */
const ALL = 0b11_1111_1110;

const rowOf = (i: number) => (i / 9) | 0;
const colOf = (i: number) => i % 9;
const boxOf = (i: number) => (((i / 9) | 0) / 3 | 0) * 3 + ((i % 9) / 3 | 0);

/**
 * Counts solutions of `grid` up to `limit` (1 or 2 is all we need).
 * When `out` is provided, the first solution found is written into it.
 * With `random` the candidate order is shuffled – used to create a full grid.
 */
function solve(
  grid: Uint8Array,
  limit: number,
  out: Uint8Array | null,
  random: boolean
): number {
  const rows = new Uint16Array(9);
  const cols = new Uint16Array(9);
  const boxes = new Uint16Array(9);

  for (let i = 0; i < CELL_COUNT; i++) {
    const v = grid[i];
    if (!v) continue;
    const bit = 1 << v;
    rows[rowOf(i)] |= bit;
    cols[colOf(i)] |= bit;
    boxes[boxOf(i)] |= bit;
  }

  let count = 0;

  const recurse = (): void => {
    if (count >= limit) return;

    // pick the empty cell with the fewest candidates (MRV)
    let best = -1;
    let bestMask = 0;
    let bestCount = 10;
    for (let i = 0; i < CELL_COUNT; i++) {
      if (grid[i]) continue;
      const mask = ALL & ~(rows[rowOf(i)] | cols[colOf(i)] | boxes[boxOf(i)]);
      const n = POP[mask];
      if (n === 0) return;
      if (n < bestCount) {
        bestCount = n;
        best = i;
        bestMask = mask;
        if (n === 1) break;
      }
    }

    if (best === -1) {
      count++;
      if (out && count === 1) out.set(grid);
      return;
    }

    const r = rowOf(best);
    const c = colOf(best);
    const b = boxOf(best);

    // collect candidates into a small array so we can shuffle them
    const bits: number[] = [];
    for (let m = bestMask; m; m &= m - 1) bits.push(m & -m);

    if (random) {
      for (let i = bits.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        const tmp = bits[i];
        bits[i] = bits[j];
        bits[j] = tmp;
      }
    }

    for (let k = 0; k < bits.length; k++) {
      const bit = bits[k];
      grid[best] = DIGIT[bit];
      rows[r] |= bit;
      cols[c] |= bit;
      boxes[b] |= bit;

      recurse();

      grid[best] = 0;
      rows[r] &= ~bit;
      cols[c] &= ~bit;
      boxes[b] &= ~bit;

      if (count >= limit) return;
    }
  };

  recurse();
  return count;
}

function shuffled<T>(input: T[]): T[] {
  const arr = input.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export interface Puzzle {
  puzzle: number[];
  solution: number[];
}

/** Creates a random, uniquely solvable sudoku for the given difficulty. */
export function generatePuzzle(difficulty: Difficulty): Puzzle {
  const solution = new Uint8Array(CELL_COUNT);
  solve(new Uint8Array(CELL_COUNT), 1, solution, true);

  const puzzle = solution.slice();
  const target = DIFFICULTIES[difficulty].clues;
  const order = shuffled(Array.from({ length: CELL_COUNT }, (_, i) => i));

  let clues = CELL_COUNT;
  for (const index of order) {
    if (clues <= target) break;
    const backup = puzzle[index];
    puzzle[index] = 0;
    // unique solution still guaranteed?
    if (solve(puzzle, 2, null, false) === 1) {
      clues--;
    } else {
      puzzle[index] = backup;
    }
  }

  return { puzzle: Array.from(puzzle), solution: Array.from(solution) };
}

/** True when every cell holds the correct digit. */
export function isSolved(values: number[], solution: number[]): boolean {
  for (let i = 0; i < CELL_COUNT; i++) {
    if (values[i] !== solution[i]) return false;
  }
  return true;
}

/** Indices that share row, column or box with `index` (without `index`). */
export function peersOf(index: number): number[] {
  const r = rowOf(index);
  const c = colOf(index);
  const b = boxOf(index);
  const peers: number[] = [];
  for (let i = 0; i < CELL_COUNT; i++) {
    if (i === index) continue;
    if (rowOf(i) === r || colOf(i) === c || boxOf(i) === b) peers.push(i);
  }
  return peers;
}

/** Counts how often each digit (1..9) is currently on the board. */
export function digitCounts(values: number[]): number[] {
  const counts = new Array<number>(10).fill(0);
  for (let i = 0; i < CELL_COUNT; i++) {
    const v = values[i];
    if (v > 0) counts[v]++;
  }
  return counts;
}
