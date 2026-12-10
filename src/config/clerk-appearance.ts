import type { ComponentProps } from "react";
import type { ClerkProvider } from "@clerk/nextjs";

type Appearance = NonNullable<ComponentProps<typeof ClerkProvider>["appearance"]>;

/**
 * Makes every Clerk screen (sign-in modal, /sign-in, /sign-up, account menu) look like the app.
 *
 * Styles are written as objects, not Tailwind classes: Clerk applies those on top of its own defaults,
 * while Tailwind classes lose to Clerk's CSS. Colours in them use the app's own CSS variables, so
 * light/dark mode and the Admin → Theme palette are followed automatically.
 *
 * `colorPrimary` has to be a real colour (not a var()): Clerk makes its shades from it, and with a var()
 * the main button ended up transparent. `accent` is the theme's accent colour.
 */
const mix = (colour: string, percent: number) => `color-mix(in srgb, ${colour} ${percent}%, transparent)`;

export function clerkAppearance(accent: string): Appearance {
  return {
    variables: {
      colorPrimary: accent,
      fontFamily: "var(--font-sans)",
      fontFamilyButtons: "var(--font-sans)",
      borderRadius: "0.75rem",
    },
    elements: {
      // Modal backdrop + the card itself
      modalBackdrop: { backgroundColor: "rgb(0 0 0 / 0.5)", backdropFilter: "blur(4px)" },
      cardBox: {
        width: "100%",
        maxWidth: "26rem",
        borderRadius: "1rem",
        border: "1px solid var(--border)",
        backgroundColor: "var(--surface)",
        boxShadow: "none",
      },
      card: { backgroundColor: "var(--surface)", boxShadow: "none" },
      modalCloseButton: { color: "var(--muted)", "&:hover": { color: "var(--fg)", backgroundColor: "transparent" } },
      headerTitle: { color: "var(--fg)", fontWeight: 600, letterSpacing: "-0.01em" },
      headerSubtitle: { color: "var(--muted)" },

      // Main action button: same pill as the rest of the app
      formButtonPrimary: {
        height: "2.5rem",
        borderRadius: "9999px",
        backgroundColor: "var(--accent)",
        color: "var(--accent-fg)",
        fontSize: "0.875rem",
        fontWeight: 500,
        textTransform: "none",
        boxShadow: "none",
        "&:hover, &:focus, &:active": { backgroundColor: "var(--accent)", boxShadow: "none", filter: "brightness(1.1)" },
      },

      // Google / GitHub buttons
      socialButtonsBlockButton: {
        height: "2.5rem",
        borderRadius: "9999px",
        border: "1px solid var(--border)",
        backgroundColor: "var(--surface)",
        color: "var(--fg)",
        boxShadow: "none",
        "&:hover": { borderColor: mix("var(--fg)", 40), backgroundColor: "var(--surface)" },
      },
      socialButtonsBlockButtonText: { color: "var(--fg)", fontWeight: 500 },

      // Inputs
      formFieldLabel: { color: "var(--fg)", fontWeight: 500 },
      formFieldInput: {
        height: "2.5rem",
        borderRadius: "0.75rem",
        border: "1px solid var(--border)",
        backgroundColor: "var(--bg)",
        color: "var(--fg)",
        boxShadow: "none",
        "&::placeholder": { color: "var(--muted)" },
        "&:focus": { borderColor: "var(--accent)", boxShadow: `0 0 0 3px ${mix("var(--accent)", 25)}` },
      },
      formFieldInputShowPasswordButton: { color: "var(--muted)", "&:hover": { color: "var(--fg)" } },
      otpCodeFieldInput: {
        borderRadius: "0.75rem",
        border: "1px solid var(--border)",
        backgroundColor: "var(--bg)",
        color: "var(--fg)",
      },
      formFieldErrorText: { color: "var(--danger)" },
      alert: {
        borderRadius: "0.75rem",
        border: `1px solid ${mix("var(--danger)", 40)}`,
        backgroundColor: mix("var(--danger)", 10),
        color: "var(--danger)",
      },

      // Divider + links
      dividerLine: { backgroundColor: "var(--border)" },
      dividerText: { color: "var(--muted)" },
      footer: { backgroundColor: "var(--bg)" },
      footerActionText: { color: "var(--muted)" },
      footerActionLink: { color: "var(--accent)", fontWeight: 500, "&:hover": { color: "var(--accent)", filter: "brightness(1.1)" } },
      identityPreviewEditButton: { color: "var(--accent)" },
      formResendCodeLink: { color: "var(--accent)" },

      // Account menu (avatar button)
      userButtonPopoverCard: {
        borderRadius: "1rem",
        border: "1px solid var(--border)",
        backgroundColor: "var(--surface)",
        boxShadow: "none",
      },
      userButtonPopoverActionButton: { color: "var(--fg)", "&:hover": { backgroundColor: "var(--accent-soft)" } },
      avatarBox: { borderRadius: "9999px" },
    },
  };
}
