/**
 * Small helpers that give the board its hand-inked, hand-torn character:
 * seeded randomness, torn paper outlines, wobbly ink lines and circles.
 */

export function formatTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/** Tiny deterministic PRNG – keeps the "hand made" jitter stable between renders. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clampPct = (n: number) => Math.min(100, Math.max(0, n));
const round1 = (n: number) => Math.round(n * 10) / 10;

function tearOffset(rnd: () => number, amp: number): number {
  // mostly a fine deckle, now and then a deeper bite
  let offset = amp * (0.18 + 0.82 * rnd() * rnd());
  if (rnd() < 0.09) offset += amp * (0.6 + rnd() * 1.2);
  return offset;
}

/**
 * Builds a torn-paper outline as a CSS polygon string (percent coordinates).
 * Every side gets its own deckled edge; the corners end up slightly clipped.
 */
export function tornPolygon(seed: number, amp = 0.55): string {
  const rnd = mulberry32(seed * 7919 + 17);
  const points: Array<[number, number]> = [];
  const stepsH = 30;
  const stepsV = 22;

  for (let i = 0; i < stepsH; i++) {
    points.push([clampPct((i / stepsH) * 100), clampPct(tearOffset(rnd, amp))]);
  }
  for (let i = 0; i < stepsV; i++) {
    points.push([
      clampPct(100 - tearOffset(rnd, amp)),
      clampPct((i / stepsV) * 100),
    ]);
  }
  for (let i = 0; i < stepsH; i++) {
    points.push([
      clampPct(100 - (i / stepsH) * 100),
      clampPct(100 - tearOffset(rnd, amp)),
    ]);
  }
  for (let i = 0; i < stepsV; i++) {
    points.push([
      clampPct(tearOffset(rnd, amp)),
      clampPct(100 - (i / stepsV) * 100),
    ]);
  }

  return points
    .map(([x, y]) => `${round1(x)}% ${round1(y)}%`)
    .join(", ");
}

export interface GridInk {
  /** outer frame */
  frame: string;
  /** the two strong lines per direction that separate the 3×3 boxes */
  thick: string[];
  /** thin cell separators */
  thin: string[];
}

/**
 * Hand-drawn sudoku grid inside a 900×900 viewBox. Cell boundaries sit at
 * multiples of 100 so the lines match the HTML grid exactly.
 */
export function gridPaths(seed = 1885): GridInk {
  const rnd = mulberry32(seed);
  const j = (amp: number) => round1((rnd() - 0.5) * 2 * amp);

  const R = 900;
  const mid = R / 2;
  const inset = 6;
  const top = inset - 3;
  const bottom = R - inset + 3;
  const left = inset - 3;
  const right = R - inset + 3;

  const corner = (x: number, y: number): [number, number] => [x + j(1.3), y + j(1.3)];
  const c0 = corner(inset, inset);
  const c1 = corner(R - inset, inset);
  const c2 = corner(R - inset, R - inset);
  const c3 = corner(inset, R - inset);

  const frame = [
    `M ${c0[0]} ${c0[1]}`,
    `Q ${round1(mid + j(10))} ${round1(c0[1] + j(2.6))} ${c1[0]} ${c1[1]}`,
    `Q ${round1(c1[0] + j(2.6))} ${round1(mid + j(10))} ${c2[0]} ${c2[1]}`,
    `Q ${round1(mid + j(10))} ${round1(c2[1] + j(2.6))} ${c3[0]} ${c3[1]}`,
    `Q ${round1(c3[0] + j(2.6))} ${round1(mid + j(10))} ${c0[0]} ${c0[1]}`,
    "Z",
  ].join(" ");

  const thick: string[] = [];
  const thin: string[] = [];

  const vertical = (x: number, strong: boolean) => {
    const bow = strong ? 1.9 : 2.6;
    const cap = strong ? 1.1 : 1.6;
    return `M ${round1(x + j(cap))} ${round1(top + j(1))} Q ${round1(x + j(bow))} ${round1(mid + j(11))} ${round1(x + j(cap))} ${round1(bottom + j(1))}`;
  };
  const horizontal = (y: number, strong: boolean) => {
    const bow = strong ? 1.9 : 2.6;
    const cap = strong ? 1.1 : 1.6;
    return `M ${round1(left + j(1))} ${round1(y + j(cap))} Q ${round1(mid + j(11))} ${round1(y + j(bow))} ${round1(right + j(1))} ${round1(y + j(cap))}`;
  };

  for (let i = 1; i < 9; i++) {
    const strong = i === 3 || i === 6;
    (strong ? thick : thin).push(vertical(i * 100, strong));
  }
  for (let i = 1; i < 9; i++) {
    const strong = i === 3 || i === 6;
    (strong ? thick : thin).push(horizontal(i * 100, strong));
  }

  return { frame, thick, thin };
}

/**
 * A closed, slightly wobbly ink loop around a cell – drawn in viewBox units
 * of the 900×900 board.
 */
export function inkCircle(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number
): string {
  const rnd = mulberry32(seed * 131 + 7);
  const n = 10;
  const start = -0.35;
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) {
    const angle = start + (i / n) * Math.PI * 2;
    const wobble = 1 + (rnd() - 0.5) * 0.07;
    pts.push([cx + Math.cos(angle) * rx * wobble, cy + Math.sin(angle) * ry * wobble]);
  }

  const at = (i: number) => pts[(i + n) % n];
  const round = (v: number) => Math.round(v * 10) / 10;

  let d = `M ${round(pts[0][0])} ${round(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${round(c1x)} ${round(c1y)}, ${round(c2x)} ${round(c2y)}, ${round(p2[0])} ${round(p2[1])}`;
  }
  return `${d} Z`;
}
