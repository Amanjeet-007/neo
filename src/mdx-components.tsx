import type { MDXComponents } from "mdx/types";
import Link from "next/link";

// Required by @next/mdx. Lesson-specific components are passed per page
// (see src/modules/learn/components/lesson-components.tsx); styling comes from `.lesson-prose`.
const components: MDXComponents = {
  a: ({ href = "", children, ...props }) =>
    href.startsWith("/") ? (
      <Link href={href} {...props}>
        {children}
      </Link>
    ) : (
      <a href={href} target="_blank" rel="noreferrer" {...props}>
        {children}
      </a>
    ),
};

export function useMDXComponents(): MDXComponents {
  return components;
}
