import { memo, useMemo } from "react";
import type { Status } from "@/hooks/useSudoku";
import { gridPaths, inkCircle } from "@/lib/surface";
import { cn } from "@/utils/cn";

interface BoardProps {
  puzzle: number[];
  values: number[];
  notes: number[];
  solution: number[];
  hintCells: number[];
  selected: number | null;
  status: Status;
  loading: boolean;
  onSelect: (index: number) => void;
}

/** the ink grid is deterministic – build it once for the whole app */
const INK_GRID = gridPaths(1885);

const ROW_LABEL = "ABCDEFGHI";

function BoardComponent({
  puzzle,
  values,
  notes,
  solution,
  hintCells,
  selected,
  status,
  loading,
  onSelect,
}: BoardProps) {
  const hintSet = useMemo(() => new Set(hintCells), [hintCells]);

  const selRow = selected === null ? -1 : Math.floor(selected / 9);
  const selCol = selected === null ? -1 : selected % 9;
  const selBox = selRow < 0 ? -1 : Math.floor(selRow / 3) * 3 + Math.floor(selCol / 3);
  const selValue = selected === null ? 0 : values[selected];

  const selectionLoop = useMemo(() => {
    if (selected === null) return "";
    return inkCircle(selCol * 100 + 50, selRow * 100 + 50, 40, 40, selected + 3);
  }, [selected, selRow, selCol]);

  const cells = [];

  for (let i = 0; i < 81; i++) {
    const row = Math.floor(i / 9);
    const col = i % 9;
    const box = Math.floor(row / 3) * 3 + Math.floor(col / 3);
    const value = values[i];
    const given = puzzle[i] !== 0;
    const hinted = hintSet.has(i);
    const wrong = !given && value !== 0 && value !== solution[i];
    const isSelected = selected === i;
    const isPeer =
      selected !== null &&
      !isSelected &&
      (row === selRow || col === selCol || box === selBox);
    const isSame = selValue !== 0 && !isSelected && value === selValue;
    const mask = notes[i];

    const label = given
      ? `Vorgabe ${value}`
      : value !== 0
        ? `${wrong ? "Falsch: " : ""}${value}`
        : mask
          ? "leer, mit Notizen"
          : "leer";

    cells.push(
      <button
        key={i}
        type="button"
        className={cn(
          "cell",
          given && "given",
          hinted && "hinted",
          !given && !hinted && value !== 0 && "entered",
          wrong && "wrong",
          isSelected && "sel",
          isPeer && "peer",
          isSame && "same"
        )}
        aria-label={`Zeile ${row + 1}, Spalte ${col + 1}, ${label}`}
        aria-pressed={isSelected}
        disabled={loading}
        onClick={() => onSelect(i)}
      >
        {value !== 0 ? (
          <span key={`d${value}`} className="digit">
            {value}
          </span>
        ) : mask ? (
          <span className="notes" aria-hidden="true">
            {Array.from({ length: 9 }, (_, n) => (
              <span key={n} className={cn((mask >> (n + 1)) & 1 && "on")}>
                {(mask >> (n + 1)) & 1 ? n + 1 : ""}
              </span>
            ))}
          </span>
        ) : null}

        {wrong && (
          <svg className="err" viewBox="0 0 100 14" aria-hidden="true">
            <path d="M4 9 C 14 3, 22 11, 33 7 S 52 2, 63 8 S 83 12, 97 6" />
          </svg>
        )}

        <span className="cell-index" aria-hidden="true">
          {ROW_LABEL[row]}
          {col + 1}
        </span>
      </button>
    );
  }

  return (
    <div className="board-wrap">
      <div
        className={cn("board", status !== "playing" && "board-locked")}
        aria-busy={loading}
      >
        <div className="cells" role="group" aria-label="Sudoku-Spielfeld">
          {cells}
        </div>

        <svg
          className="grid-lines"
          viewBox="0 0 900 900"
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <filter id="ink-rough" x="-3%" y="-3%" width="106%" height="106%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.028"
                numOctaves="2"
                seed="11"
                result="noise"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="noise"
                scale="4.5"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
          <g filter="url(#ink-rough)" fill="none" stroke="currentColor" strokeLinecap="round">
            <path d={INK_GRID.frame} strokeWidth="7" />
            {INK_GRID.thick.map((d, i) => (
              <path key={`t${i}`} d={d} strokeWidth="5" />
            ))}
            {INK_GRID.thin.map((d, i) => (
              <path key={`s${i}`} d={d} strokeWidth="2.4" />
            ))}
          </g>
        </svg>

        {selected !== null && !loading && (
          <svg
            className="ink-select"
            viewBox="0 0 900 900"
            aria-hidden="true"
            focusable="false"
          >
            <path d={selectionLoop} />
          </svg>
        )}

        {loading && (
          <div className="board-loading" role="status">
            <span className="deck-shuffle" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="loading-text">Karten werden gemischt …</span>
          </div>
        )}
      </div>
    </div>
  );
}

export const Board = memo(BoardComponent);
