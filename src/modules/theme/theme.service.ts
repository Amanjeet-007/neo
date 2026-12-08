import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { AppError } from "@/lib/action-result";
import { getAdminClient } from "@/lib/supabase/admin";
import { SettingsRepository } from "./theme.repository";
import { DEFAULT_THEME, findTheme, type SiteTheme } from "./themes";

export const THEME_TAG = "site-theme";
const KEY = "theme";

const settings = () => new SettingsRepository(getAdminClient());

// Every page needs the theme, so it is cached. Saving a new one expires the tag at once.
const readThemeId = unstable_cache(() => settings().get(KEY), [THEME_TAG], { tags: [THEME_TAG], revalidate: 300 });

/** The theme of the site. A database problem must never take pages down: fall back to the default. */
export const getSiteTheme = cache(async (): Promise<SiteTheme> => {
  try {
    return findTheme(await readThemeId()) ?? DEFAULT_THEME;
  } catch (e) {
    console.error("[theme] could not read the site theme", e);
    return DEFAULT_THEME;
  }
});

export async function saveSiteTheme(id: unknown): Promise<void> {
  const theme = findTheme(id);
  if (!theme) throw new AppError("Unknown theme.");
  await settings().set(KEY, theme.id);
}
