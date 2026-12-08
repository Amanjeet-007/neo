import type { Metadata } from "next";
import { setThemeAction } from "@/modules/theme/theme.actions";
import { ThemePicker } from "@/modules/theme/components/theme-picker";
import { getSiteTheme } from "@/modules/theme/theme.service";

export const metadata: Metadata = { title: "Theme · Admin" };

export default async function AdminThemePage() {
  const theme = await getSiteTheme();
  return (
    <>
      <div className="mt-2 mb-8">
        <h1 className="text-3xl font-semibold tracking-tight">Theme</h1>
        <p className="mt-1 text-sm text-muted">
          The colours of the whole site, for every visitor. Each theme has a light and a dark version.
        </p>
      </div>
      <ThemePicker current={theme.id} save={setThemeAction} />
    </>
  );
}
