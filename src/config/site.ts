import { publicEnv } from "./env";

export const siteConfig = {
  name: publicEnv.siteName,
  description:
    "Free hands-on lessons in AI, machine learning and DSA, with code that runs in your browser. Plus the apps and tools I build.",
  nav: [
    { label: "Learn", href: "/learn" },
    { label: "Projects", href: "/projects" },
    { label: "Community", href: "/community" },
  ],
} as const;
