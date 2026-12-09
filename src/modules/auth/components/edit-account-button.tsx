"use client";

import { useClerk } from "@clerk/nextjs";
import { Settings } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Opens Clerk's account window: change name, photo, email, password, connected accounts. */
export function EditAccountButton() {
  const { openUserProfile } = useClerk();
  return (
    <Button variant="secondary" size="sm" onClick={() => openUserProfile()}>
      <Settings size={14} /> Edit account
    </Button>
  );
}
