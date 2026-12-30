import { useMemo, type CSSProperties, type ReactNode } from "react";
import parchmentUrl from "@/assets/parchment.jpg";
import { tornPolygon } from "@/lib/surface";
import { cn } from "@/utils/cn";

interface PaperProps {
  seed?: number;
  amp?: number;
  rotate?: number;
  className?: string;
  children: ReactNode;
}

/**
 * A sheet of aged parchment with a deckled, hand-torn outline.
 * The outer shell carries the drop shadow (clip-path would swallow it),
 * the inner sheet carries texture and the torn silhouette.
 */
export function Paper({
  seed = 3,
  amp = 0.55,
  rotate = -0.4,
  className,
  children,
}: PaperProps) {
  const torn = useMemo(() => tornPolygon(seed, amp), [seed, amp]);
  const sheetStyle = {
    "--torn": torn,
    "--parchment": `url("${parchmentUrl}")`,
    clipPath: `polygon(${torn})`,
  } as CSSProperties;

  return (
    <div className="paper-shell" style={{ transform: `rotate(${rotate}deg)` }}>
      <div className={cn("paper", className)} style={sheetStyle}>
        <span className="paper-edge" aria-hidden="true" />
        {children}
      </div>
    </div>
  );
}
