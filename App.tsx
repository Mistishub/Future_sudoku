import { useCallback, useEffect, useMemo, useState } from "react";
import sceneUrl from "@/assets/scene.jpg";
import { Board } from "@/components/Board";
import { Ornament, SudokuTitle } from "@/components/Header";
import { ConfirmDialog, LostDialog, WinDialog } from "@/components/Modals";
import { NumberPad } from "@/components/NumberPad";
import { Paper } from "@/components/Paper";
import { Stats } from "@/components/Stats";
import { Tools } from "@/components/Tools";
import { mistakeLimit, useSudoku } from "@/hooks/useSudoku";
import { digitCounts, type Difficulty } from "@/lib/sudoku";

type ModalKind = "win" | "lost" | "confirm" | null;

const LAMP_KEY = "sudoku-ww-lamp";

function readLampDim(): boolean {
  try {
    return window.localStorage.getItem(LAMP_KEY) === "dim";
  } catch {
    return false;
  }
}

export default function App() {
  const {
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
  } = useSudoku();

  const [lampDim, setLampDim] = useState<boolean>(readLampDim);
  const [modal, setModal] = useState<ModalKind>(null);
  const [pendingDifficulty, setPendingDifficulty] = useState<Difficulty | null>(null);
  const [tabHidden, setTabHidden] = useState(false);

  const limit = mistakeLimit(state.difficulty);
  const playing = state.status === "playing" && !state.loading;

  /* ---- stop the clock while a dialog is open or the tab is away ---- */
  useEffect(() => {
    setPaused(modal !== null || tabHidden);
  }, [modal, tabHidden, setPaused]);

  useEffect(() => {
    const handleVisibility = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  /* ---- saloon lamp ------------------------------------------------ */
  useEffect(() => {
    document.documentElement.dataset.lamp = lampDim ? "dim" : "on";
    try {
      window.localStorage.setItem(LAMP_KEY, lampDim ? "dim" : "on");
    } catch {
      /* ignore */
    }
  }, [lampDim]);

  /* ---- open the win / loss dialog --------------------------------- */
  useEffect(() => {
    if (state.status === "won") {
      const id = window.setTimeout(() => setModal("win"), 700);
      return () => window.clearTimeout(id);
    }
    if (state.status === "lost") {
      const id = window.setTimeout(() => setModal("lost"), 520);
      return () => window.clearTimeout(id);
    }
  }, [state.status]);

  /* ---- has the player already scribbled something? ---------------- */
  const hasProgress = useMemo(() => {
    // a finished board is a trophy – starting the next game needs no warning
    if (state.loading || state.status === "won") return false;
    for (let i = 0; i < 81; i++) {
      if (state.puzzle[i] === 0 && (state.values[i] !== 0 || state.notes[i] !== 0)) {
        return true;
      }
    }
    return false;
  }, [state.loading, state.puzzle, state.values, state.notes]);

  const startNewGame = useCallback(
    (difficulty: Difficulty) => {
      setModal(null);
      setPendingDifficulty(null);
      newGame(difficulty);
    },
    [newGame]
  );

  const handleNewClick = useCallback(() => {
    if (state.loading) return;
    if (hasProgress) setModal("confirm");
    else startNewGame(state.difficulty);
  }, [state.loading, state.difficulty, hasProgress, startNewGame]);

  const handleDifficulty = useCallback(
    (next: Difficulty) => {
      if (state.loading || next === state.difficulty) return;
      if (hasProgress) {
        setPendingDifficulty(next);
        setModal("confirm");
      } else {
        startNewGame(next);
      }
    },
    [state.loading, state.difficulty, hasProgress, startNewGame]
  );

  const handleConfirm = useCallback(() => {
    startNewGame(pendingDifficulty ?? state.difficulty);
  }, [pendingDifficulty, state.difficulty, startNewGame]);

  const handleCancel = useCallback(() => {
    setModal(null);
    setPendingDifficulty(null);
  }, []);

  const handleNewFromDialog = useCallback(() => {
    startNewGame(state.difficulty);
  }, [startNewGame, state.difficulty]);

  const handleRetry = useCallback(() => {
    setModal(null);
    continueGame();
  }, [continueGame]);

  const handleCloseWin = useCallback(() => setModal(null), []);
  const toggleLamp = useCallback(() => setLampDim((dim) => !dim), []);

  /* ---- keyboard --------------------------------------------------- */
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (modal !== null) return;

      const target = event.target as HTMLElement | null;
      const tag = target?.tagName ?? "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (event.ctrlKey || event.metaKey) {
        if (event.key.toLowerCase() === "z") {
          event.preventDefault();
          undo();
        }
        return;
      }
      if (event.altKey) return;

      const key = event.key;

      if (key.toLowerCase() === "l") {
        event.preventDefault();
        toggleLamp();
        return;
      }

      if (state.loading || state.status !== "playing") return;

      if (/^[1-9]$/.test(key)) {
        event.preventDefault();
        input(Number(key));
        return;
      }

      if (key === "Backspace" || key === "Delete" || key === "0") {
        event.preventDefault();
        erase();
        return;
      }

      if (key.startsWith("Arrow")) {
        event.preventDefault();
        const current = state.selected ?? 40;
        let row = Math.floor(current / 9);
        let col = current % 9;
        if (key === "ArrowUp") row = (row + 8) % 9;
        else if (key === "ArrowDown") row = (row + 1) % 9;
        else if (key === "ArrowLeft") col = (col + 8) % 9;
        else col = (col + 1) % 9;
        select(row * 9 + col);
        return;
      }

      const lower = key.toLowerCase();
      if (lower === "n") {
        event.preventDefault();
        toggleNotes();
      } else if (lower === "h") {
        event.preventDefault();
        hint();
      } else if (lower === "u") {
        event.preventDefault();
        undo();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    modal,
    state.loading,
    state.status,
    state.selected,
    input,
    erase,
    undo,
    hint,
    select,
    toggleNotes,
    toggleLamp,
  ]);

  /* ---- derived helpers -------------------------------------------- */
  const counts = useMemo(() => digitCounts(state.values), [state.values]);
  const selectedDigit =
    state.selected === null ? 0 : state.values[state.selected];

  return (
    <div className="app">
      <div className="scene" aria-hidden="true">
        <img src={sceneUrl} alt="" draggable={false} />
      </div>
      <div className="scene-glow" aria-hidden="true" />

      <div className="stage">
        <Paper seed={11} rotate={-0.4} className="sheet">
          <div className="sheet-grid">
            <header className="head">
              <p className="eyebrow">Wild West Edition</p>
              <SudokuTitle />
              <Ornament />
            </header>

            <Board
              puzzle={state.puzzle}
              values={state.values}
              notes={state.notes}
              solution={state.solution}
              hintCells={state.hintCells}
              selected={state.selected}
              status={state.status}
              loading={state.loading}
              onSelect={select}
            />

            <aside className="side">
              <Stats
                elapsed={state.elapsed}
                mistakes={state.mistakes}
                limit={limit}
                difficulty={state.difficulty}
                onDifficulty={handleDifficulty}
              />

              <Tools
                canUndo={state.history.length > 0 && state.status === "playing"}
                notesMode={state.notesMode}
                playing={playing}
                busy={state.loading}
                lampDim={lampDim}
                onUndo={undo}
                onToggleNotes={toggleNotes}
                onHint={hint}
                onNew={handleNewClick}
                onToggleLamp={toggleLamp}
              />

              <NumberPad
                counts={counts}
                selectedDigit={selectedDigit}
                disabled={!playing}
                onDigit={input}
                onErase={erase}
              />

              <p className="side-note">
                <span>Pfeiltasten bewegen</span>
                <span>1–9 setzen</span>
                <span>N Notizen</span>
                <span>H Hinweis</span>
                <span>U zurück</span>
              </p>
            </aside>

            <footer className="foot">
              <span className="foot-rule" aria-hidden="true" />
              <p>Sudoku 2027 · in Blei &amp; Tinte gesetzt</p>
              <span className="foot-rule" aria-hidden="true" />
            </footer>
          </div>
        </Paper>
      </div>

      {modal === "win" && (
        <WinDialog
          elapsed={state.elapsed}
          mistakes={state.mistakes}
          difficulty={state.difficulty}
          onNew={handleNewFromDialog}
          onClose={handleCloseWin}
        />
      )}

      {modal === "lost" && (
        <LostDialog limit={limit} onRetry={handleRetry} onNew={handleNewFromDialog} />
      )}

      {modal === "confirm" && (
        <ConfirmDialog
          difficulty={state.difficulty}
          nextDifficulty={pendingDifficulty ?? state.difficulty}
          onCancel={handleCancel}
          onConfirm={handleConfirm}
        />
      )}
    </div>
  );
}
