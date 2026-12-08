import { ImageResponse } from "next/og";
import { publicEnv } from "@/config/env";
import { getSiteTheme } from "@/modules/theme/theme.service";

/** The picture shown when a link is shared (WhatsApp, LinkedIn, X…). */
export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 };

export async function shareImage({ eyebrow, title, footer }: { eyebrow: string; title: string; footer: string }) {
  // The dark palette of the site theme (CSS variables don't work in here).
  const COLOR = (await getSiteTheme()).dark;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: COLOR.bg,
          color: COLOR.fg,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 36 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: COLOR.accent,
              color: COLOR.bg,
            }}
          >
            {publicEnv.siteName.charAt(0).toUpperCase()}
          </div>
          {publicEnv.siteName}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", fontSize: 30, color: COLOR.accent }}>{eyebrow}</div>
          <div style={{ display: "flex", fontSize: 76, lineHeight: 1.1, maxWidth: 1000 }}>{title}</div>
        </div>
        <div style={{ display: "flex", fontSize: 30, color: COLOR.muted }}>{footer}</div>
      </div>
    ),
    SHARE_IMAGE_SIZE,
  );
}
