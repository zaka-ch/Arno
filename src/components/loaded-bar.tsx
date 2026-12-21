import type { Plate } from "@/lib/plates";

const HEIGHT = 100;
const COLLAR = 4;
const SLEEVE_TIP = 10;
const GAP = 1;

interface LoadedBarProps {
  /** From the inside out. */
  plates: readonly Plate[];
  /** Length of bare bar before the plates, in the drawing's units (plates are 100 tall). */
  shaft?: number;
  /** Slides the plates onto the bar one by one. */
  animated?: boolean;
  className?: string;
}

/** One end of a barbell, loaded with these plates. */
export function LoadedBar({ plates, shaft = 24, animated, className }: LoadedBarProps) {
  const starts = plates.map((_, index) =>
    plates.slice(0, index).reduce((x, plate) => x + plate.width + GAP, shaft + COLLAR + GAP),
  );
  const platesEnd = plates.reduce((x, plate) => x + plate.width + GAP, shaft + COLLAR + GAP);
  const width = platesEnd + SLEEVE_TIP;
  const middle = HEIGHT / 2;

  return (
    <svg
      viewBox={`0 0 ${width} ${HEIGHT}`}
      className={className}
      role="img"
      aria-label={`Per side: ${plates.map(({ kg }) => kg).join(" + ") || "empty bar"}`}
    >
      <rect x={0} y={middle - 2} width={shaft} height={4} fill="var(--steel)" />
      <rect x={shaft} y={middle - 9} width={COLLAR} height={18} rx={1} fill="var(--steel)" />
      <rect
        x={shaft + COLLAR}
        y={middle - 4}
        width={width - shaft - COLLAR}
        height={8}
        rx={1}
        fill="var(--steel)"
      />
      {plates.map((plate, index) => (
        <rect
          key={index}
          className={animated ? "load-plate" : undefined}
          style={{ animationDelay: `${index * 140}ms` }}
          x={starts[index]}
          y={middle - plate.height / 2}
          width={plate.width}
          height={plate.height}
          rx={2}
          fill={`var(--plate-${plate.color})`}
          stroke={plate.color === "white" ? "var(--steel)" : "none"}
          strokeWidth={0.75}
        />
      ))}
    </svg>
  );
}
