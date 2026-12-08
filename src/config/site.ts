import { publicEnv } from "./env";

export const siteConfig = {
  name: publicEnv.siteName,
  description:
    "Apps, extensions and tools I build — with guides, features and a community room to shape what comes next.",
  nav: [
    { label: "Learn", href: "/learn" },
    { label: "Projects", href: "/projects" },
    { label: "Community", href: "/community" },
  ],
} as const;
