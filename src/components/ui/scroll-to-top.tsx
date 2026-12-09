"use client";

import { useEffect, useLayoutEffect } from "react";

// False while the page being opened hydrates, true once the app is running. The browser
// (or a reload) owns the scroll position while it opens; after that, navigations are ours.
let appReady = false;

/** Put once in the root layout. */
export function ScrollReady() {
  useEffect(() => {
    appReady = true;
  }, []);
  return null;
}

/**
 * Put in a loading skeleton. When a page is slow, the skeleton replaces a tall page, the
 * browser clamps the scroll to the skeleton's height, and Next.js then sees the skeleton's
 * top edge in view and skips its own scroll-to-top. The next page would then open part way down.
 */
export function ScrollToTop() {
  useLayoutEffect(() => {
    if (appReady) window.scrollTo(0, 0);
  }, []);
  return null;
}
