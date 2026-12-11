import { publicEnv } from "./env";

export const siteConfig = {
  name: publicEnv.siteName,
  /** Home page title: the name plus what the site is about. */
  title: `${publicEnv.siteName} - Free AI, Machine Learning & DSA Lessons with Code You Can Run and Edit in the Browser`,
  description:
    "Free hands-on lessons in AI, machine learning, DSA and SQL, with code you can run and edit in the browser. Plus the apps and tools I build.",
  keywords: [
    "learn machine learning",
    "learn AI for free",
    "data structures and algorithms",
    "DSA tutorial",
    "Python for machine learning",
    "JavaScript DSA",
    "learn SQL",
    "SQL tutorial for beginners",
    "run code in browser",
    "free coding lessons",
  ],
  nav: [
    { label: "Learn", href: "/learn" },
    { label: "Projects", href: "/projects" },
    { label: "Pricing", href: "/pricing" },
    { label: "Community", href: "/community" },
  ],
} as const;
