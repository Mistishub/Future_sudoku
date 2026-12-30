import {
  Lamp,
  Lightbulb,
  PencilLine,
  RotateCcw,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/utils/cn";

interface ToolsProps {
  canUndo: boolean;
  notesMode: boolean;
  playing: boolean;
  busy: boolean;
  lampDim: boolean;
  onUndo: () => void;
  onToggleNotes: () => void;
  onHint: () => void;
  onNew: () => void;
  onToggleLamp: () => void;
}

interface ToolButtonProps {
  icon: LucideIcon;
  label: string;
  title: string;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  muted?: boolean;
  pressed?: boolean;
}

function ToolButton({
  icon: Icon,
  label,
  title,
  onClick,
  disabled,
  active,
  muted,
  pressed,
}: ToolButtonProps) {
  return (
    <button
      type="button"
      className={cn("tool", active && "on", muted && "muted")}
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={title}
      aria-pressed={pressed}
    >
      <Icon size={19} strokeWidth={1.5} aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

/** Undo, notes, hint, fresh deal – and the saloon lamp. */
export function Tools({
  canUndo,
  notesMode,
  playing,
  busy,
  lampDim,
  onUndo,
  onToggleNotes,
  onHint,
  onNew,
  onToggleLamp,
}: ToolsProps) {
  return (
    <div className="tools" role="group" aria-label="Werkzeuge">
      <ToolButton
        icon={Undo2}
        label="Zurück"
        title="Letzten Zug zurücknehmen (U)"
        onClick={onUndo}
        disabled={!canUndo || busy}
      />
      <ToolButton
        icon={PencilLine}
        label="Notizen"
        title={notesMode ? "Notizmodus aus (N)" : "Notizmodus an (N)"}
        onClick={onToggleNotes}
        disabled={!playing || busy}
        active={notesMode}
        pressed={notesMode}
      />
      <ToolButton
        icon={Lightbulb}
        label="Hinweis"
        title="Einen Hinweis in blauer Tinte einsetzen (H)"
        onClick={onHint}
        disabled={!playing || busy}
      />
      <ToolButton
        icon={RotateCcw}
        label="Neu"
        title="Neues Rätsel mischen"
        onClick={onNew}
        disabled={busy}
      />
      <ToolButton
        icon={Lamp}
        label="Lampe"
        title={lampDim ? "Laterne heller stellen (L)" : "Laterne dunkler stellen (L)"}
        onClick={onToggleLamp}
        muted={lampDim}
        pressed={!lampDim}
      />
    </div>
  );
}
