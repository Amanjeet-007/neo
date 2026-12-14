import type { ReactNode } from "react";
import { Container } from "@/components/ui/container";
import { legal } from "@/config/legal";

/** Shared frame of the policy pages: a title, the last-updated date, then the text. */
export function LegalPage({ title, updated, children }: { title: string; updated?: string; children: ReactNode }) {
  return (
    <Container className="max-w-3xl py-14 sm:py-20">
      <p className="font-pixel text-sm text-accent">legal</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-3 text-sm text-muted">Last updated: {updated ?? legal.lastUpdated}</p>
      <div className="mt-10 space-y-8 leading-relaxed [&_a]:text-accent [&_a]:underline [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_li]:mt-1.5 [&_p+p]:mt-3 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5 [&_ul]:text-muted [&_p]:text-muted">
        {children}
      </div>
    </Container>
  );
}

/** The contact lines every policy ends with. */
export function LegalContact() {
  return (
    <ul>
      <li>Name: {legal.legalName}</li>
      <li>
        Email: <a href={`mailto:${legal.email}`}>{legal.email}</a>
      </li>
      <li>
        Phone: <a href={legal.phoneHref}>{legal.phone}</a>
      </li>
      <li>Address: {legal.address}</li>
    </ul>
  );
}
