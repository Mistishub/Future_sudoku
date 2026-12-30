const TITLE_LETTERS = ["S", "U", "D", "O", "K", "U"];

/** Arched, hand-set title in the style of an old saloon poster. */
export function SudokuTitle() {
  return (
    <h1 className="title" aria-label="Sudoku">
      {TITLE_LETTERS.map((letter, i) => {
        const p = (i - (TITLE_LETTERS.length - 1) / 2) / ((TITLE_LETTERS.length - 1) / 2);
        return (
          <span
            key={`${letter}-${i}`}
            aria-hidden="true"
            style={{
              transform: `translateY(${(0.13 * p * p).toFixed(4)}em) rotate(${(6.5 * p).toFixed(2)}deg)`,
            }}
          >
            {letter}
          </span>
        );
      })}
    </h1>
  );
}

/** Letterpress rule with a lozenge – sits underneath the title. */
export function Ornament() {
  return (
    <svg
      className="ornament"
      viewBox="0 0 340 22"
      aria-hidden="true"
      focusable="false"
    >
      <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <path d="M10 11 H134" />
        <path d="M206 11 H330" />
        <path d="M170 3.5 L181 11 L170 18.5 L159 11 Z" />
        <path d="M10 11 c-4 -4.5 -7 -1.5 -3.5 1.2" />
        <path d="M330 11 c4 -4.5 7 -1.5 3.5 1.2" />
        <path d="M145 11 c3 -4 9 -4 10 0 c-1 4 -7 4 -10 0" />
        <path d="M195 11 c-3 -4 -9 -4 -10 0 c1 4 7 4 10 0" />
      </g>
      <circle cx="143" cy="11" r="2.2" fill="currentColor" />
      <circle cx="197" cy="11" r="2.2" fill="currentColor" />
    </svg>
  );
}
