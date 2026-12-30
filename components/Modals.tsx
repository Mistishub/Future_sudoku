import { useEffect, type ReactNode } from "react";
import { DIFFICULTIES, type Difficulty } from "@/lib/sudoku";
import { formatTime } from "@/lib/surface";
import { Paper } from "./Paper";

interface ModalProps {
  children: ReactNode;
  titleId: string;
  seed?: number;
  onDismiss?: () => void;
}

function Modal({ children, titleId, seed = 6, onDismiss }: ModalProps) {
  useEffect(() => {
    if (!onDismiss) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onDismiss();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onDismiss]);

  return (
    <div
      className="overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onDismiss?.();
      }}
    >
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <Paper seed={seed} amp={0.75} rotate={-0.8} className="dialog-paper">
          <div className="dialog-body">{children}</div>
        </Paper>
      </div>
    </div>
  );
}

interface DialogActionProps {
  label: string;
  onClick: () => void;
  variant?: "primary" | "ghost";
  autoFocus?: boolean;
}

function DialogAction({ label, onClick, variant = "ghost", autoFocus }: DialogActionProps) {
  return (
    <button
      type="button"
      className={variant === "primary" ? "btn btn-primary" : "btn btn-ghost"}
      onClick={onClick}
      autoFocus={autoFocus}
    >
      {label}
    </button>
  );
}

/* ------------------------------------------------------------------ */

interface WinDialogProps {
  elapsed: number;
  mistakes: number;
  difficulty: Difficulty;
  onNew: () => void;
  onClose: () => void;
}

export function WinDialog({
  elapsed,
  mistakes,
  difficulty,
  onNew,
  onClose,
}: WinDialogProps) {
  return (
    <Modal titleId="win-title" seed={9} onDismiss={onClose}>
      <div className="seal" aria-hidden="true">
        <span>★</span>
      </div>
      <p className="dialog-eyebrow">Runde beendet</p>
      <h2 id="win-title" className="dialog-title">
        Gelöst!
      </h2>
      <p className="dialog-text">
        Alle Felder sitzen. Der Saloon hebt ein Glas auf dich.
      </p>

      <dl className="ledger">
        <div>
          <dt>Zeit</dt>
          <dd className="tabular">{formatTime(elapsed)}</dd>
        </div>
        <div>
          <dt>Fehler</dt>
          <dd className="tabular">
            {mistakes}
            <em>/{DIFFICULTIES[difficulty].mistakes}</em>
          </dd>
        </div>
        <div>
          <dt>Grad</dt>
          <dd>{DIFFICULTIES[difficulty].label}</dd>
        </div>
      </dl>

      <div className="dialog-actions">
        <DialogAction label="Schließen" onClick={onClose} />
        <DialogAction label="Neues Rätsel" onClick={onNew} variant="primary" autoFocus />
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */

interface LostDialogProps {
  limit: number;
  onRetry: () => void;
  onNew: () => void;
}

export function LostDialog({ limit, onRetry, onNew }: LostDialogProps) {
  return (
    <Modal titleId="lost-title" seed={13}>
      <p className="dialog-eyebrow">Zu viele Fehler</p>
      <h2 id="lost-title" className="dialog-title">
        Pech gehabt!
      </h2>
      <p className="dialog-text">
        Beim {limit}. Fehler ist Schluss. Willst du es noch einmal versuchen?
      </p>
      <div className="dialog-actions">
        <DialogAction label="Weiterspielen" onClick={onRetry} />
        <DialogAction label="Neues Rätsel" onClick={onNew} variant="primary" autoFocus />
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */

interface ConfirmDialogProps {
  difficulty: Difficulty;
  nextDifficulty: Difficulty;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  difficulty,
  nextDifficulty,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const changesDifficulty = nextDifficulty !== difficulty;
  return (
    <Modal titleId="confirm-title" seed={17} onDismiss={onCancel}>
      <p className="dialog-eyebrow">Der Stift ist noch nicht trocken</p>
      <h2 id="confirm-title" className="dialog-title">
        Neues Rätsel?
      </h2>
      <p className="dialog-text">
        {changesDifficulty
          ? `Der Grad wechselt auf „${DIFFICULTIES[nextDifficulty].label}“. Dein bisheriger Fortschritt geht verloren.`
          : "Dein bisheriger Fortschritt geht verloren."}
      </p>
      <div className="dialog-actions">
        <DialogAction label="Abbrechen" onClick={onCancel} autoFocus />
        <DialogAction label="Neu mischen" onClick={onConfirm} variant="primary" />
      </div>
    </Modal>
  );
}
