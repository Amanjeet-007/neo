import Link from "next/link";
import { legal, legalLinks } from "@/config/legal";
import { siteConfig } from "@/config/site";
import { Container } from "../ui/container";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border">
      <Container className="flex flex-col gap-6 py-8 text-sm text-muted">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p>
            <span className="font-pixel lowercase text-fg">{siteConfig.name}</span> · built &
            maintained in public
          </p>
          <div className="flex gap-4">
            <Link href="/learn" className="hover:text-fg">Learn</Link>
            <Link href="/projects" className="hover:text-fg">Projects</Link>
            <Link href="/community" className="hover:text-fg">Community</Link>
          </div>
        </div>
        {/* Payment providers check that these pages are linked from every page. */}
        <div className="flex flex-col gap-3 border-t border-border pt-6 text-xs sm:flex-row sm:items-center sm:justify-between">
          <nav aria-label="Legal" className="flex flex-wrap gap-x-4 gap-y-2">
            {legalLinks.map((l) => (
              <Link key={l.href} href={l.href} className="hover:text-fg">{l.label}</Link>
            ))}
          </nav>
          <p>
            © {new Date().getFullYear()} {legal.legalName} · {legal.address} ·{" "}
            <a href={`mailto:${legal.email}`} className="hover:text-fg">{legal.email}</a>
          </p>
        </div>
      </Container>
    </footer>
  );
}
