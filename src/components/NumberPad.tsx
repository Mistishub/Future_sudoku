import { Delete } from "lucide-react";
import { cn } from "@/utils/cn";

interface NumberPadProps {
  /** how often each digit (index 1..9) is already on the board */
  counts: number[];
  selectedDigit: number;
  disabled?: boolean;
  onDigit: (digit: number) => void;
  onErase: () => void;
}

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/** Ink-stamped number tokens with a small "still missing" annotation. */
export function NumberPad({
  counts,
  selectedDigit,
  disabled,
  onDigit,
  onErase,
}: NumberPadProps) {
  return (
    <div className="pad" role="group" aria-label="Ziffern">
      {DIGITS.map((n) => {
        const remaining = 9 - (counts[n] ?? 0);
        return (
          <button
            key={n}
            type="button"
            className={cn(
              "pad-btn",
              selectedDigit === n && "active",
              remaining <= 0 && "done"
            )}
            disabled={disabled}
            onClick={() => onDigit(n)}
            aria-label={
              remaining > 0
                ? `Zahl ${n}, noch ${remaining} übrig`
                : `Zahl ${n}, vollständig`
            }
          >
            <span className="pad-num">{n}</span>
            {remaining > 0 && remaining < 9 && (
              <span className="pad-left" aria-hidden="true">
                {remaining}
              </span>
            )}
          </button>
        );
      })}

      <button
        type="button"
        className="pad-btn pad-erase"
        disabled={disabled}
        onClick={onErase}
        aria-label="Eintrag löschen"
        title="Eintrag löschen (Entf)"
      >
        <Delete size={19} strokeWidth={1.6} aria-hidden="true" />
      </button>
    </div>
  );
}
