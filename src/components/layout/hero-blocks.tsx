import { cn } from "@/lib/utils";

/**
 * Hero backdrop: an array drawn as stacks of pixel blocks, caught halfway
 * through being sorted. Two columns (i and j) are about to swap.
 */
const HEIGHTS = [2, 3, 1, 4, 2, 5, 4, 7, 5, 6, 8, 9, 10, 11];
const I = 7; // taller than its neighbour, so these two are out of order
const J = 8;
const SORTED_FROM = 11;

const BLOCK = 18;
const STEP = 23; // block + gap
const TOP = 26; // room for the i / j labels
const WIDTH = HEIGHTS.length * STEP - (STEP - BLOCK);
const HEIGHT = Math.max(...HEIGHTS) * STEP + TOP;

const tone = (column: number) =>
  column === I
    ? "fill-accent stroke-accent"
    : column === J
      ? "fill-accent-soft stroke-accent"
      : column >= SORTED_FROM
        ? "fill-fg/15 stroke-fg/30"
        : "fill-fg/[0.03] stroke-fg/20";

export function HeroBlocks({ className }: { className?: string }) {
  return (
    <svg
      viewBox={`-1 -1 ${WIDTH + 2} ${HEIGHT + 2}`}
      preserveAspectRatio="xMaxYMax meet"
      aria-hidden="true"
      className={cn("pointer-events-none select-none", className)}
    >
      {HEIGHTS.map((height, column) =>
        Array.from({ length: height }, (_, row) => (
          <rect
            key={`${column}-${row}`}
            x={column * STEP}
            y={HEIGHT - BLOCK - row * STEP}
            width={BLOCK}
            height={BLOCK}
            rx={3}
            className={cn("hero-block", tone(column))}
            // Columns build up from left to right, bottom block first.
            style={{ animationDelay: `${column * 45 + row * 30}ms` }}
          />
        )),
      )}
      {[
        ["i", I],
        ["j", J],
      ].map(([label, column]) => (
        <text
          key={label}
          x={Number(column) * STEP + BLOCK / 2}
          y={HEIGHT - HEIGHTS[Number(column)] * STEP - 4}
          textAnchor="middle"
          className="hero-block fill-accent font-pixel text-[15px]"
          style={{ animationDelay: "900ms" }}
        >
          {label}
        </text>
      ))}
    </svg>
  );
}

/** A hero section with the block array: beside the text on wide screens, under it on small ones. */
export function Hero({ children }: { children: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden border-b border-border">
      <div className="relative mx-auto w-full max-w-6xl">
        {children}
        <HeroBlocks className="mx-auto -mt-6 block h-28 w-full px-4 sm:h-36 xl:absolute xl:right-6 xl:bottom-0 xl:mt-0 xl:h-72 xl:w-80 xl:px-0" />
      </div>
    </section>
  );
}
