"use client";

import { ImagePlus, Loader2, X } from "lucide-react";
import { useRef, useState } from "react";
import { Input } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { uploadImageAction } from "@/modules/media/media.actions";

type Props = {
  value: string | null;
  onChange: (url: string | null) => void;
  folder: string;
  aspect?: "square" | "wide";
};

/** Upload to Supabase Storage OR paste an external image URL. */
export function ImageUpload({ value, onChange, folder, aspect = "wide" }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    const fd = new FormData();
    fd.set("file", file);
    fd.set("folder", folder);
    const res = await uploadImageAction(fd);
    setBusy(false);
    if (res.ok) onChange(res.data.url);
    else setError(res.error);
  }

  return (
    <div className="space-y-2">
      <div
        className={cn(
          "relative overflow-hidden rounded-xl border border-dashed border-border bg-surface-2",
          aspect === "square" ? "h-24 w-24" : "aspect-[16/9] w-full max-w-sm",
        )}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files?.[0];
          if (f) void upload(f);
        }}
      >
        {value ? (
          <>
            <img src={value} alt="" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => onChange(null)}
              className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-black/60 text-white"
              aria-label="Remove image"
            >
              <X size={14} />
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="flex h-full w-full flex-col items-center justify-center gap-1 text-xs text-muted hover:text-fg"
          >
            {busy ? <Loader2 className="animate-spin" size={20} /> : <ImagePlus size={20} />}
            {aspect === "wide" && (busy ? "Uploading…" : "Click or drop image")}
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void upload(f);
          e.target.value = "";
        }}
      />
      {!value && (
        <Input
          placeholder="…or paste image URL"
          className="h-8 max-w-sm text-xs"
          onBlur={(e) => e.target.value.trim() && onChange(e.target.value.trim())}
        />
      )}
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}
