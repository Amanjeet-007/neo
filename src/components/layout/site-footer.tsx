import Link from "next/link";
import { siteConfig } from "@/config/site";
import { Container } from "../ui/container";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border">
      <Container className="flex flex-col gap-3 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>
          <span className="font-pixel lowercase text-fg">{siteConfig.name}</span> · built &
          maintained in public
        </p>
        <div className="flex gap-4">
          <Link href="/learn" className="hover:text-fg">Learn</Link>
          <Link href="/projects" className="hover:text-fg">Projects</Link>
          <Link href="/community" className="hover:text-fg">Community</Link>
        </div>
      </Container>
    </footer>
  );
}
