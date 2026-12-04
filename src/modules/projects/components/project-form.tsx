"use client";

import { Loader2, Save } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { slugify } from "@/lib/utils";
import { saveProjectAction } from "../project.actions";
import type { ProjectInput } from "../project.schema";
import {
  KIND_LABEL,
  LINK_LABEL,
  LINK_TYPES,
  PROJECT_KINDS,
  PROJECT_STATUSES,
  STATUS_LABEL,
  type GalleryImage,
  type HowToStep,
  type LinkType,
  type Project,
  type ProjectFeature,
  type ProjectKind,
  type ProjectLink,
  type ProjectStatus,
} from "../project.types";
import { ImageUpload } from "./image-upload";
import { ListEditor } from "./list-editor";

type FormState = {
  name: string;
  slug: string;
  tagline: string;
  description: string;
  kind: ProjectKind;
  status: ProjectStatus;
  logo_image: string | null;
  cover_image: string | null;
  gallery: GalleryImage[];
  links: ProjectLink[];
  features: ProjectFeature[];
  how_to_use: HowToStep[];
  tech_stack: string[];
  is_featured: boolean;
  is_published: boolean;
  sort_order: number;
};

function initialState(p?: Project): FormState {
  return {
    name: p?.name ?? "",
    slug: p?.slug ?? "",
    tagline: p?.tagline ?? "",
    description: p?.description ?? "",
    kind: p?.kind ?? "web",
    status: p?.status ?? "live",
    logo_image: p?.logo_image ?? null,
    cover_image: p?.cover_image ?? null,
    gallery: p?.gallery ?? [],
    links: p?.links ?? [],
    features: p?.features ?? [],
    how_to_use: p?.how_to_use ?? [],
    tech_stack: p?.tech_stack ?? [],
    is_featured: p?.is_featured ?? false,
    is_published: p?.is_published ?? false,
    sort_order: p?.sort_order ?? 0,
  };
}

export function ProjectForm({ project }: { project?: Project }) {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(() => initialState(project));
  const [slugTouched, setSlugTouched] = useState(!!project);
  const [techText, setTechText] = useState(form.tech_stack.join(", "));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));
  const folder = form.slug || "misc";

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const payload: ProjectInput = {
      ...form,
      gallery: form.gallery.filter((g) => g.url),
      tech_stack: techText.split(",").map((t) => t.trim()).filter(Boolean),
      logo_image: form.logo_image ?? "",
      cover_image: form.cover_image ?? "",
      how_to_use: form.how_to_use.map((s) => ({ ...s, image: s.image ?? "" })),
    };
    const res = await saveProjectAction(payload, project?.id);
    setSaving(false);
    if (!res.ok) {
      setError(res.error);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    router.push("/admin");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-8 pb-28">
      {error && <p className="rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p>}

      <Card title="Basics">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name">
            <Input
              required
              value={form.name}
              onChange={(e) => {
                const name = e.target.value;
                setForm((f) => ({ ...f, name, slug: slugTouched ? f.slug : slugify(name) }));
              }}
              placeholder="Step Stack"
            />
          </Field>
          <Field label="Slug" hint={`URL: /projects/${form.slug || "…"} · chat mention: @${form.slug || "…"}`}>
            <Input
              required
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set("slug", slugify(e.target.value));
              }}
              placeholder="step-stack"
            />
          </Field>
          <Field label="Tagline" className="sm:col-span-2">
            <Input
              value={form.tagline}
              maxLength={160}
              onChange={(e) => set("tagline", e.target.value)}
              placeholder="One line that explains what it does"
            />
          </Field>
          <Field label="Type">
            <Select value={form.kind} onChange={(e) => set("kind", e.target.value as ProjectKind)}>
              {PROJECT_KINDS.map((k) => (
                <option key={k} value={k}>{KIND_LABEL[k]}</option>
              ))}
            </Select>
          </Field>
          <Field label="Status">
            <Select value={form.status} onChange={(e) => set("status", e.target.value as ProjectStatus)}>
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>{STATUS_LABEL[s]}</option>
              ))}
            </Select>
          </Field>
          <Field label="Tech stack" hint="Comma separated">
            <Input value={techText} onChange={(e) => setTechText(e.target.value)} placeholder="nextjs, supabase, clerk" />
          </Field>
          <Field label="Sort order" hint="Lower shows first">
            <Input
              type="number"
              min={0}
              value={form.sort_order}
              onChange={(e) => set("sort_order", Number(e.target.value) || 0)}
            />
          </Field>
        </div>
        <div className="mt-5 flex flex-wrap gap-6">
          <Toggle label="Published" checked={form.is_published} onChange={(v) => set("is_published", v)} />
          <Toggle label="Featured on home" checked={form.is_featured} onChange={(v) => set("is_featured", v)} />
        </div>
      </Card>

      <Card title="Description">
        <Textarea
          rows={8}
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          placeholder="What is it, who is it for, why did you build it… (line breaks are kept)"
        />
      </Card>

      <Card title="Images">
        <div className="flex flex-wrap gap-8">
          <Field label="Logo">
            <ImageUpload aspect="square" folder={folder} value={form.logo_image} onChange={(v) => set("logo_image", v)} />
          </Field>
          <Field label="Cover image" className="flex-1">
            <ImageUpload folder={folder} value={form.cover_image} onChange={(v) => set("cover_image", v)} />
          </Field>
        </div>
        <h4 className="mt-8 mb-3 text-sm font-medium">Gallery / screenshots</h4>
        <ListEditor
          items={form.gallery}
          onChange={(v) => set("gallery", v)}
          create={() => ({ url: "", caption: "" })}
          addLabel="Add screenshot"
          render={(img, update) => (
            <>
              <ImageUpload folder={folder} value={img.url || null} onChange={(url) => update({ url: url ?? "" })} />
              <Input placeholder="Caption" value={img.caption} onChange={(e) => update({ caption: e.target.value })} />
            </>
          )}
        />
      </Card>

      <Card title="Links">
        <ListEditor
          items={form.links}
          onChange={(v) => set("links", v)}
          create={() => ({ label: "Visit website", url: "", type: "website" as LinkType })}
          addLabel="Add link"
          render={(link, update) => (
            <div className="grid gap-3 sm:grid-cols-[160px_1fr_1.5fr]">
              <Select
                value={link.type}
                onChange={(e) => {
                  const type = e.target.value as LinkType;
                  update({ type, label: link.label || LINK_LABEL[type] });
                }}
              >
                {LINK_TYPES.map((t) => (
                  <option key={t} value={t}>{LINK_LABEL[t]}</option>
                ))}
              </Select>
              <Input placeholder="Label" value={link.label} onChange={(e) => update({ label: e.target.value })} />
              <Input placeholder="https://…" type="url" value={link.url} onChange={(e) => update({ url: e.target.value })} />
            </div>
          )}
        />
      </Card>

      <Card title="Features">
        <ListEditor
          items={form.features}
          onChange={(v) => set("features", v)}
          create={() => ({ title: "", description: "" })}
          addLabel="Add feature"
          render={(f, update) => (
            <>
              <Input placeholder="Feature title" value={f.title} onChange={(e) => update({ title: e.target.value })} />
              <Textarea
                rows={2}
                className="min-h-16"
                placeholder="Short description"
                value={f.description}
                onChange={(e) => update({ description: e.target.value })}
              />
            </>
          )}
        />
      </Card>

      <Card title="How to use">
        <ListEditor
          items={form.how_to_use}
          onChange={(v) => set("how_to_use", v)}
          create={() => ({ title: "", body: "", image: null })}
          addLabel="Add step"
          render={(s, update) => (
            <>
              <Input placeholder="Step title (e.g. Install the extension)" value={s.title} onChange={(e) => update({ title: e.target.value })} />
              <Textarea placeholder="Explain this step…" value={s.body} onChange={(e) => update({ body: e.target.value })} />
              <ImageUpload folder={folder} value={s.image} onChange={(image) => update({ image })} />
            </>
          )}
        />
      </Card>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-bg/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-end gap-3 px-5 py-3 sm:px-8">
          <Link href="/admin" className={buttonClass("ghost")}>Cancel</Link>
          <Button type="submit" disabled={saving}>
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            {project ? "Save changes" : "Create project"}
          </Button>
        </div>
      </div>
    </form>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-border bg-surface p-6">
      <h3 className="label-mono mb-5">{title}</h3>
      {children}
    </section>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 rounded-full transition ${checked ? "bg-accent" : "bg-surface-2 border border-border"}`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${checked ? "left-[22px]" : "left-0.5"}`} />
      </button>
      {label}
    </label>
  );
}
