import { ChevronDown, Clock, X } from "lucide-react";
import {
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  type Difficulty,
} from "@/lib/sudoku";
import { formatTime } from "@/lib/surface";
import { cn } from "@/utils/cn";

interface StatsProps {
  elapsed: number;
  mistakes: number;
  limit: number;
  difficulty: Difficulty;
  onDifficulty: (difficulty: Difficulty) => void;
}

/** Ledger-style read-out: clock, mistakes and the difficulty picker. */
export function Stats({
  elapsed,
  mistakes,
  limit,
  difficulty,
  onDifficulty,
}: StatsProps) {
  return (
    <div className="stats">
      <div className="stat">
        <span className="stat-label">
          <Clock size={13} strokeWidth={1.7} aria-hidden="true" />
          Zeit
        </span>
        <i className="leader" aria-hidden="true" />
        <span className="stat-value tabular">{formatTime(elapsed)}</span>
      </div>

      <div className={cn("stat", mistakes > 0 && "stat-warn")}>
        <span className="stat-label">
          <X size={14} strokeWidth={1.9} aria-hidden="true" />
          Fehler
        </span>
        <i className="leader" aria-hidden="true" />
        <span className="stat-value tabular">
          {mistakes}
          <em>/{limit}</em>
        </span>
      </div>

      <label className="stat stat-select">
        <span className="stat-label">Grad</span>
        <i className="leader" aria-hidden="true" />
        <span className="select-wrap">
          <select
            value={difficulty}
            onChange={(event) => onDifficulty(event.target.value as Difficulty)}
            aria-label="Schwierigkeitsgrad"
          >
            {DIFFICULTY_ORDER.map((key) => (
              <option key={key} value={key}>
                {DIFFICULTIES[key].label}
              </option>
            ))}
          </select>
          <ChevronDown size={14} strokeWidth={1.8} aria-hidden="true" />
        </span>
      </label>
    </div>
  );
}
