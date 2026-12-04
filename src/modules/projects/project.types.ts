export const PROJECT_KINDS = ["web", "mobile", "extension", "desktop", "api", "other"] as const;
export const PROJECT_STATUSES = ["live", "beta", "in_development", "archived"] as const;
export const LINK_TYPES = [
  "website",
  "chrome_store",
  "play_store",
  "app_store",
  "github",
  "docs",
  "video",
  "other",
] as const;

export type ProjectKind = (typeof PROJECT_KINDS)[number];
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];
export type LinkType = (typeof LINK_TYPES)[number];

export type ProjectLink = { label: string; url: string; type: LinkType };
export type ProjectFeature = { title: string; description: string };
export type HowToStep = { title: string; body: string; image: string | null };
export type GalleryImage = { url: string; caption: string };

export type Project = {
  id: string;
  slug: string;
  name: string;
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
  created_at: string;
  updated_at: string;
};

/** Lightweight shape used by chat mentions / autocomplete. */
export type ProjectRef = Pick<Project, "id" | "slug" | "name" | "logo_image" | "kind">;

export const KIND_LABEL: Record<ProjectKind, string> = {
  web: "Web app",
  mobile: "Mobile app",
  extension: "Extension",
  desktop: "Desktop",
  api: "API",
  other: "Other",
};

export const STATUS_LABEL: Record<ProjectStatus, string> = {
  live: "Live",
  beta: "Beta",
  in_development: "In development",
  archived: "Archived",
};

export const LINK_LABEL: Record<LinkType, string> = {
  website: "Website",
  chrome_store: "Chrome Web Store",
  play_store: "Play Store",
  app_store: "App Store",
  github: "GitHub",
  docs: "Docs",
  video: "Video",
  other: "Link",
};
