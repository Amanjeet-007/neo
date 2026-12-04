"use client";

import { Eye, EyeOff, Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { deleteProjectAction, togglePublishAction } from "../project.actions";

export function AdminProjectActions({ id, name, published }: { id: string; name: string; published: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      const res = await fn();
      if (!res.ok) alert(res.error);
      router.refresh();
    });

  return (
    <div className="flex items-center gap-1">
      {pending && <Loader2 size={14} className="animate-spin text-muted" />}
      <Button
        variant="ghost"
        size="icon"
        title={published ? "Unpublish" : "Publish"}
        onClick={() => run(() => togglePublishAction(id, !published))}
      >
        {published ? <EyeOff size={15} /> : <Eye size={15} />}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="hover:text-danger"
        title="Delete"
        onClick={() => {
          if (confirm(`Delete "${name}" permanently? Chat messages stay, plans are removed.`))
            run(() => deleteProjectAction(id));
        }}
      >
        <Trash2 size={15} />
      </Button>
    </div>
  );
}
