import { ImageResponse } from "next/og";

/** The StepStack Dashboard app icon (192 and 512 px), for its web app manifest. Built once at build time. */
const SIZES = [192, 512] as const;

export const dynamic = "force-static";
export const generateStaticParams = () => SIZES.map((s) => ({ size: String(s) }));

export async function GET(_req: Request, ctx: { params: Promise<{ size: string }> }) {
  const { size: raw } = await ctx.params;
  const size = SIZES.find((s) => String(s) === raw);
  if (!size) return new Response("Not found", { status: 404 });

  // Three stacked steps, inside the middle 60% so the icon also works as a maskable icon.
  const unit = size / 10;
  const bars = [
    { w: 3, top: 2.4 },
    { w: 4.5, top: 4.35 },
    { w: 6, top: 6.3 },
  ];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#ff4f1a" }}>
        {bars.map((b) => (
          <div
            key={b.top}
            style={{
              position: "absolute",
              left: 2 * unit,
              top: b.top * unit,
              width: b.w * unit,
              height: 1.3 * unit,
              borderRadius: 0.35 * unit,
              background: "#ffffff",
            }}
          />
        ))}
      </div>
    ),
    { width: size, height: size },
  );
}
