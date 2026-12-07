# Ideas and known issues

A running list of problems spotted in the app and ideas for what to do next.
Move an item to **Done** with the date when it ships.

## Open issues

### Mobile: home page
- **"1 projects · 1 platforms"**: the hero label does not handle the singular.
  It should read "1 project · 1 platform". Source: `src/app/page.tsx` (hero `label-mono` line).
- **Hero buttons are different widths**: on a ~360px phone, "Browse projects" and "Join the community"
  wrap onto two lines at different widths. Make both full width below `sm` (`w-full sm:w-auto`).
- **Too much empty space under the hero**: `py-20` on the hero plus `py-20` on the next container
  leaves a large gap before the "01" section on phones. Use smaller padding below `sm`.

### Mobile: header
- With the Admin link visible (signed in as admin), the header may still run out of room on narrow phones.
  If it does, move the nav links into a menu (see ideas).

## Ideas

- **Mobile menu**: below `sm`, show the logo, theme toggle, sign-in/avatar and a menu button.
  The menu opens a sheet with Projects, Community and Admin. This removes the header width problem for good.
- **Check every page at 360px wide** (`/projects`, `/projects/[slug]`, `/community`, `/admin`)
  and add what breaks to this list.

## Done

- **2026-12-07: header overflowed on mobile.** The "Sign in" button was pushed off screen at ~360px.
  Fixed in `src/components/layout/site-header.tsx`: the "neo" wordmark is hidden below `sm`,
  nav padding and gaps are tighter, and the buttons no longer shrink or wrap.
