"use client";

import { ClerkLoading, Show, SignInButton, UserButton, useAuth } from "@clerk/nextjs";
import { BarChart3, LayoutDashboard, UserRound } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { buttonClass } from "../ui/button";

export function AdminLink() {
  const { userId } = useAuth();
  // Remember which user is the admin, so signing out hides the link at once.
  const [adminId, setAdminId] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    let current = true;
    fetch("/api/viewer")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (current && data?.isAdmin) setAdminId(userId);
      })
      .catch(() => {}); // no link is the safe result
    return () => {
      current = false;
    };
  }, [userId]);

  if (!userId || adminId !== userId) return null;
  return (
    <Link
      href="/admin"
      className="rounded-full px-2 py-1.5 text-sm whitespace-nowrap text-accent sm:px-3 transition hover:bg-accent-soft"
    >
      Admin
    </Link>
  );
}

export function AccountButtons() {
  return (
    <>
      {/* Holds the place while sign-in loads, so the header doesn't jump. */}
      <ClerkLoading>
        <span className="ml-1 h-7 w-7 shrink-0 rounded-full bg-surface-2" aria-hidden />
      </ClerkLoading>
      <Show when="signed-out">
        <SignInButton mode="modal">
          <button className={buttonClass("primary", "sm", "ml-1 shrink-0 whitespace-nowrap")}>Sign in</button>
        </SignInButton>
      </Show>
      <Show when="signed-in">
        <span className="ml-2 flex shrink-0 items-center sm:ml-1">
          <UserButton>
            <UserButton.MenuItems>
              <UserButton.Link label="Profile" labelIcon={<UserRound size={16} />} href="/profile" />
              <UserButton.Link label="My progress" labelIcon={<BarChart3 size={16} />} href="/profile#learning" />
              <UserButton.Link label="StepStack dashboard" labelIcon={<LayoutDashboard size={16} />} href="/stepstack/dashboard" />
            </UserButton.MenuItems>
          </UserButton>
        </span>
      </Show>
    </>
  );
}
