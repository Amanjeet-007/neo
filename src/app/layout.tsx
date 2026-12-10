import { ClerkProvider } from "@clerk/nextjs";
import { GeistMono } from "geist/font/mono";
import { GeistPixelSquare } from "geist/font/pixel/square";
import { GeistSans } from "geist/font/sans";
import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import { Providers } from "@/components/layout/providers";
import { SiteFooter } from "@/components/layout/site-footer";
import { ScrollReady } from "@/components/ui/scroll-to-top";
import { SiteHeader } from "@/components/layout/site-header";
import { clerkAppearance } from "@/config/clerk-appearance";
import { publicEnv } from "@/config/env";
import { siteConfig } from "@/config/site";
import { getSiteTheme } from "@/modules/theme/theme.service";
import { themeCss } from "@/modules/theme/themes";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(publicEnv.siteUrl),
  title: { default: siteConfig.name, template: `%s · ${siteConfig.name}` },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  keywords: [...siteConfig.keywords],
  openGraph: { siteName: siteConfig.name, type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const theme = await getSiteTheme();

  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-palette={theme.id}
      className={`${GeistSans.variable} ${GeistMono.variable} ${GeistPixelSquare.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        {/* Colours picked in Admin → Theme. */}
        <style>{themeCss(theme)}</style>
        <ClerkProvider appearance={clerkAppearance(theme.light.accent)}>
          <Providers>
            <SiteHeader />
            <main className="flex-1">{children}</main>
            <SiteFooter />
          </Providers>
        </ClerkProvider>
        <ScrollReady />
        <SpeedInsights/>
        <Analytics/>
      </body>
    </html>
  );
}
