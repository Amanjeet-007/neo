import { z } from "zod";
import { LINK_TYPES, PROJECT_KINDS, PROJECT_STATUSES } from "./project.types";

const url = z.url({ message: "Must be a valid URL (https://…)" });
const optionalUrl = z.union([url, z.literal("")]).transform((v) => v || null);

export const projectInputSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(80),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug: lowercase letters, numbers and dashes"),
  tagline: z.string().trim().max(160).default(""),
  description: z.string().trim().max(10000).default(""),
  kind: z.enum(PROJECT_KINDS),
  status: z.enum(PROJECT_STATUSES),
  logo_image: optionalUrl.nullable().default(null),
  cover_image: optionalUrl.nullable().default(null),
  gallery: z
    .array(z.object({ url, caption: z.string().trim().max(160).default("") }))
    .max(20)
    .default([]),
  links: z
    .array(
      z.object({
        label: z.string().trim().min(1, "Link label required").max(40),
        url,
        type: z.enum(LINK_TYPES),
      }),
    )
    .max(10)
    .default([]),
  features: z
    .array(
      z.object({
        title: z.string().trim().min(1, "Feature title required").max(80),
        description: z.string().trim().max(500).default(""),
      }),
    )
    .max(30)
    .default([]),
  how_to_use: z
    .array(
      z.object({
        title: z.string().trim().min(1, "Step title required").max(100),
        body: z.string().trim().max(3000).default(""),
        image: optionalUrl.nullable().default(null),
      }),
    )
    .max(30)
    .default([]),
  tech_stack: z.array(z.string().trim().min(1).max(30)).max(20).default([]),
  is_featured: z.boolean().default(false),
  is_published: z.boolean().default(false),
  sort_order: z.number().int().min(0).max(9999).default(0),
});

export type ProjectInput = z.input<typeof projectInputSchema>;
export type ProjectData = z.output<typeof projectInputSchema>;
