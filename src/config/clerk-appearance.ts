import type { ComponentProps } from "react";
import type { ClerkProvider } from "@clerk/nextjs";

type Appearance = NonNullable<ComponentProps<typeof ClerkProvider>["appearance"]>;

/**
 * Makes every Clerk screen (sign-in modal, /sign-in, /sign-up, account menu) look like the app.
 * Colours come from the app's own CSS variables, so light/dark mode and the
 * Admin → Theme palette are followed automatically.
 */
export const clerkAppearance: Appearance = {
  variables: {
    colorPrimary: "var(--accent)",
    colorPrimaryForeground: "var(--accent-fg)",
    colorBackground: "var(--surface)",
    colorForeground: "var(--fg)",
    colorMutedForeground: "var(--muted)",
    colorMuted: "var(--bg)",
    colorInput: "var(--bg)",
    colorInputForeground: "var(--fg)",
    colorBorder: "var(--border)",
    colorRing: "var(--accent)",
    colorNeutral: "var(--fg)",
    colorDanger: "var(--danger)",
    colorSuccess: "var(--ok)",
    colorWarning: "var(--warn)",
    colorShadow: "transparent",
    colorModalBackdrop: "rgb(0 0 0 / 0.5)",
    fontFamily: "var(--font-sans)",
    fontFamilyButtons: "var(--font-sans)",
    borderRadius: "0.75rem",
  },
  elements: {
    // Modal backdrop + the card itself
    modalBackdrop: "bg-black/50 backdrop-blur-sm",
    cardBox: "w-full max-w-[26rem] rounded-2xl border border-border bg-surface shadow-none",
    card: "bg-surface shadow-none",
    headerTitle: "font-semibold tracking-tight text-fg",
    headerSubtitle: "text-muted",

    // Main action button: same pill as the rest of the app
    formButtonPrimary:
      "h-10 rounded-full bg-accent text-sm font-medium normal-case text-accent-fg shadow-none transition hover:brightness-110 hover:bg-accent focus:shadow-none",

    // Google / other social buttons
    socialButtonsBlockButton:
      "h-10 rounded-full border border-border bg-surface text-fg shadow-none transition hover:border-fg/40 hover:bg-surface",
    socialButtonsBlockButtonText: "font-medium",

    // Inputs
    formFieldLabel: "text-sm font-medium text-fg",
    formFieldInput:
      "h-10 rounded-xl border border-border bg-bg text-fg shadow-none transition focus:border-accent focus:ring-2 focus:ring-accent/30",
    formFieldInputShowPasswordButton: "text-muted hover:text-fg",
    otpCodeFieldInput: "rounded-xl border border-border bg-bg text-fg",
    formFieldErrorText: "text-danger",
    alert: "rounded-xl border border-danger/40 bg-danger/10 text-danger",

    // Divider + links
    dividerLine: "bg-border",
    dividerText: "text-muted",
    footer: "bg-transparent",
    footerActionText: "text-muted",
    footerActionLink: "font-medium text-accent hover:text-accent hover:brightness-110",
    identityPreviewEditButton: "text-accent",
    formResendCodeLink: "text-accent",

    // Account menu (avatar button) + profile
    userButtonPopoverCard: "rounded-2xl border border-border bg-surface shadow-none",
    userButtonPopoverActionButton: "text-fg hover:bg-accent-soft",
    userButtonPopoverFooter: "hidden",
    avatarBox: "rounded-full",
  },
};
