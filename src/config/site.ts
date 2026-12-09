import { publicEnv } from "./env";

export const siteConfig = {
  name: publicEnv.siteName,
  /** Home page title: the name plus what the site is about. */
  title: `${publicEnv.siteName} - Free AI, Machine Learning & DSA Lessons with Code That Runs in Your Browser`,
  description:
    "Free hands-on lessons in AI, machine learning and DSA, with code that runs in your browser. Plus the apps and tools I build.",
  keywords: [
    "learn machine learning",
    "learn AI for free",
    "data structures and algorithms",
    "DSA tutorial",
    "Python for machine learning",
    "JavaScript DSA",
    "run code in browser",
    "free coding lessons",
  ],
  nav: [
    { label: "Learn", href: "/learn" },
    { label: "Projects", href: "/projects" },
    { label: "Community", href: "/community" },
  ],
} as const;
