import { useCallback, useEffect, useReducer } from "react";
import {
  CELL_COUNT,
  DIFFICULTIES,
  generatePuzzle,
  isSolved,
  peersOf,
  type Difficulty,
} from "@/lib/sudoku";

const STORAGE_KEY = "sudoku-ww-v1";
const HISTORY_LIMIT = 80;
const HISTORY_SAVED = 20;

export interface Snapshot {
  values: number[];
  notes: number[];
  hintCells: number[];
  mistakes: number;
}

export type Status = "playing" | "won" | "lost";

export interface GameState {
  difficulty: Difficulty;
  puzzle: number[];
  solution: number[];
  values: number[];
  /** one 9-bit note mask per cell (bit 1..9) */
  notes: number[];
  /** cells that were filled by a hint – painted in blue ink */
  hintCells: number[];
  mistakes: number;
  history: Snapshot[];
  selected: number | null;
  notesMode: boolean;
  elapsed: number;
  status: Status;
  loading: boolean;
  paused: boolean;
}

type Action =
  | { type: "pause"; paused: boolean }
  | { type: "loading"; difficulty: Difficulty }
  | { type: "new"; state: GameState }
  | { type: "select"; index: number | null }
  | { type: "input"; digit: number }
  | { type: "erase" }
  | { type: "toggleNotes" }
  | { type: "undo" }
  | { type: "hint" }
  | { type: "tick" }
  | { type: "continue" };

const zeros = () => new Array<number>(CELL_COUNT).fill(0);

function blankState(difficulty: Difficulty, loading: boolean): GameState {
  return {
    difficulty,
    puzzle: zeros(),
    solution: zeros(),
    values: zeros(),
    notes: zeros(),
    hintCells: [],
    mistakes: 0,
    history: [],
    selected: null,
    notesMode: false,
    elapsed: 0,
    status: "playing",
    loading,
    paused: false,
  };
}

function freshState(difficulty: Difficulty): GameState {
  const { puzzle, solution } = generatePuzzle(difficulty);
  return {
    ...blankState(difficulty, false),
    puzzle,
    solution,
    values: puzzle.slice(),
  };
}

const snapshotOf = (s: GameState): Snapshot => ({
  values: s.values.slice(),
  notes: s.notes.slice(),
  hintCells: s.hintCells.slice(),
  mistakes: s.mistakes,
});

const pushHistory = (s: GameState, snap: Snapshot): Snapshot[] => [
  ...s.history.slice(-(HISTORY_LIMIT - 1)),
  snap,
];

const mistakeLimit = (difficulty: Difficulty) => DIFFICULTIES[difficulty].mistakes;

function withSolvedCheck(
  values: number[],
  solution: number[],
  status: Status
): Status {
  if (status === "lost") return status;
  return isSolved(values, solution) ? "won" : status;
}

function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "loading":
      return { ...state, difficulty: action.difficulty, loading: true };

    case "new":
      return action.state;

    case "select": {
      if (state.loading || state.status !== "playing") return state;
      if (action.index !== null && (action.index < 0 || action.index >= CELL_COUNT))
        return state;
      if (state.selected === action.index) return state;
      return { ...state, selected: action.index };
    }

    case "toggleNotes":
      if (state.loading || state.status !== "playing") return state;
      return { ...state, notesMode: !state.notesMode };

    case "pause":
      if (state.paused === action.paused) return state;
      return { ...state, paused: action.paused };

    case "tick":
      if (state.loading || state.paused || state.status !== "playing") return state;
      return { ...state, elapsed: state.elapsed + 1 };

    case "continue":
      if (state.status !== "lost") return state;
      return { ...state, status: "playing", mistakes: 0 };

    case "input": {
      const { selected, notesMode, status, loading, puzzle } = state;
      if (status !== "playing" || loading || selected === null) return state;
      if (puzzle[selected] !== 0) return state; // clues are carved in stone
      const digit = action.digit;
      if (digit < 1 || digit > 9) return state;

      const bit = 1 << digit;
      const current = state.values[selected];
      const sol = state.solution[selected];
      const history = pushHistory(state, snapshotOf(state));

      if (notesMode) {
        if (current === sol) return state; // don't scribble over a fixed digit
        const values = state.values.slice();
        const notes = state.notes.slice();
        values[selected] = 0;
        notes[selected] = (current !== 0 ? 0 : notes[selected]) ^ bit;
        return { ...state, values, notes, history };
      }

      if (current === digit) return state;

      const values = state.values.slice();
      const notes = state.notes.slice();
      values[selected] = digit;
      notes[selected] = 0;

      const wrong = digit !== sol;
      let mistakes = state.mistakes;
      let nextStatus: Status = status;

      if (wrong) {
        mistakes += 1;
        if (mistakes >= mistakeLimit(state.difficulty)) nextStatus = "lost";
      } else {
        for (const peer of peersOf(selected)) notes[peer] &= ~bit;
      }

      if (!wrong) nextStatus = withSolvedCheck(values, state.solution, nextStatus);

      return {
        ...state,
        values,
        notes,
        mistakes,
        status: nextStatus,
        history,
      };
    }

    case "erase": {
      const { selected, status, loading, puzzle, hintCells } = state;
      if (status !== "playing" || loading || selected === null) return state;
      if (puzzle[selected] !== 0) return state;
      if (hintCells.includes(selected)) return state; // hints are reliable
      if (state.values[selected] === 0 && state.notes[selected] === 0) return state;

      const values = state.values.slice();
      const notes = state.notes.slice();
      values[selected] = 0;
      notes[selected] = 0;
      return { ...state, values, notes, history: pushHistory(state, snapshotOf(state)) };
    }

    case "undo": {
      if (state.loading || state.status !== "playing") return state;
      if (state.history.length === 0) return state;
      const previous = state.history[state.history.length - 1];
      return {
        ...state,
        values: previous.values,
        notes: previous.notes,
        hintCells: previous.hintCells,
        mistakes: previous.mistakes,
        history: state.history.slice(0, -1),
      };
    }

    case "hint": {
      if (state.loading || state.status !== "playing") return state;

      let target: number | null = null;
      const sel = state.selected;
      if (
        sel !== null &&
        state.puzzle[sel] === 0 &&
        state.values[sel] !== state.solution[sel]
      ) {
        target = sel;
      }
      if (target === null) {
        const candidates: number[] = [];
        for (let i = 0; i < CELL_COUNT; i++) {
          if (state.puzzle[i] === 0 && state.values[i] !== state.solution[i]) {
            candidates.push(i);
          }
        }
        if (candidates.length === 0) return state;
        target = candidates[(Math.random() * candidates.length) | 0];
      }

      const digit = state.solution[target];
      const bit = 1 << digit;
      const values = state.values.slice();
      const notes = state.notes.slice();
      values[target] = digit;
      notes[target] = 0;
      for (const peer of peersOf(target)) notes[peer] &= ~bit;

      const hintCells = state.hintCells.includes(target)
        ? state.hintCells
        : [...state.hintCells, target];

      const status = withSolvedCheck(values, state.solution, state.status);

      return {
        ...state,
        values,
        notes,
        hintCells,
        status,
        history: pushHistory(state, snapshotOf(state)),
        selected: target,
      };
    }

    default:
      return state;
  }
}

/* ------------------------------------------------------------------ */
/* persistence                                                         */
/* ------------------------------------------------------------------ */

interface SavedGame {
  v: 1;
  difficulty: Difficulty;
  puzzle: number[];
  solution: number[];
  values: number[];
  notes: number[];
  hintCells: number[];
  mistakes: number;
  elapsed: number;
  selected: number | null;
  notesMode: boolean;
  history: Snapshot[];
}

const isIndexArray = (value: unknown, max: number): value is number[] =>
  Array.isArray(value) &&
  value.length === CELL_COUNT &&
  value.every(
    (n) => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= max
  );

function saveGame(state: GameState): void {
  if (typeof window === "undefined") return;
  try {
    const payload: SavedGame = {
      v: 1,
      difficulty: state.difficulty,
      puzzle: state.puzzle,
      solution: state.solution,
      values: state.values,
      notes: state.notes,
      hintCells: state.hintCells,
      mistakes: state.mistakes,
      elapsed: state.elapsed,
      selected: state.selected,
      notesMode: state.notesMode,
      history: state.history.slice(-HISTORY_SAVED),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    /* storage might be blocked – the game still works in memory */
  }
}

function clearSave(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

function loadGame(): GameState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as SavedGame;
    if (!saved || saved.v !== 1) return null;
    if (!DIFFICULTIES[saved.difficulty]) return null;
    if (!isIndexArray(saved.puzzle, 9) || !isIndexArray(saved.solution, 9)) return null;
    if (!isIndexArray(saved.values, 9) || !isIndexArray(saved.notes, 0x3fe)) return null;
    if (!Array.isArray(saved.hintCells)) return null;
    if (saved.hintCells.some((i) => !Number.isInteger(i) || i < 0 || i >= CELL_COUNT))
      return null;
    for (let i = 0; i < CELL_COUNT; i++) {
      // clues are immutable – anything else would mean the save is corrupt
      if (saved.puzzle[i] !== 0 && saved.values[i] !== saved.puzzle[i]) return null;
    }
    if (!Number.isFinite(saved.elapsed) || saved.elapsed < 0) return null;
    if (isSolved(saved.values, saved.solution)) return null;

    const history: Snapshot[] = Array.isArray(saved.history)
      ? saved.history.filter(
          (snap): snap is Snapshot =>
            !!snap &&
            isIndexArray(snap.values, 9) &&
            isIndexArray(snap.notes, 0x3fe) &&
            Array.isArray(snap.hintCells)
        )
      : [];

    return {
      difficulty: saved.difficulty,
      puzzle: saved.puzzle,
      solution: saved.solution,
      values: saved.values,
      notes: saved.notes,
      hintCells: saved.hintCells,
      mistakes: Number.isFinite(saved.mistakes) ? Math.max(0, saved.mistakes) : 0,
      history,
      selected:
        typeof saved.selected === "number" &&
        saved.selected >= 0 &&
        saved.selected < CELL_COUNT
          ? saved.selected
          : null,
      notesMode: !!saved.notesMode,
      elapsed: Math.floor(saved.elapsed),
      status: "playing",
      loading: false,
      paused: false,
    };
  } catch {
    return null;
  }
}

function initialState(): GameState {
  return loadGame() ?? blankState("medium", true);
}

/* ------------------------------------------------------------------ */
/* hook                                                                */
/* ------------------------------------------------------------------ */

export function useSudoku() {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);

  /* generate a puzzle whenever the state asks for one */
  useEffect(() => {
    if (!state.loading) return;
    const difficulty = state.difficulty;
    const id = window.setTimeout(() => {
      dispatch({ type: "new", state: freshState(difficulty) });
    }, 50);
    return () => window.clearTimeout(id);
  }, [state.loading, state.difficulty]);

  /* game clock */
  useEffect(() => {
    if (state.loading || state.paused || state.status !== "playing") return;
    const id = window.setInterval(() => dispatch({ type: "tick" }), 1000);
    return () => window.clearInterval(id);
  }, [state.loading, state.paused, state.status]);

  /* autosave */
  useEffect(() => {
    if (state.loading) return;
    if (state.status !== "playing") {
      clearSave();
      return;
    }
    const id = window.setTimeout(() => saveGame(state), 250);
    return () => window.clearTimeout(id);
  }, [state]);

  const select = useCallback((index: number | null) => {
    dispatch({ type: "select", index });
  }, []);
  const input = useCallback((digit: number) => {
    dispatch({ type: "input", digit });
  }, []);
  const erase = useCallback(() => {
    dispatch({ type: "erase" });
  }, []);
  const toggleNotes = useCallback(() => {
    dispatch({ type: "toggleNotes" });
  }, []);
  const undo = useCallback(() => {
    dispatch({ type: "undo" });
  }, []);
  const hint = useCallback(() => {
    dispatch({ type: "hint" });
  }, []);
  const continueGame = useCallback(() => {
    dispatch({ type: "continue" });
  }, []);
  const newGame = useCallback((difficulty: Difficulty) => {
    dispatch({ type: "loading", difficulty });
  }, []);
  const setPaused = useCallback((paused: boolean) => {
    dispatch({ type: "pause", paused });
  }, []);

  return {
    state,
    select,
    input,
    erase,
    toggleNotes,
    undo,
    hint,
    continueGame,
    newGame,
    setPaused,
  };
}

export type SudokuApi = ReturnType<typeof useSudoku>;
export { mistakeLimit };
