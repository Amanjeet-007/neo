import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { LearnDashboard } from "@/modules/learn/components/learn-dashboard";
import { learnCatalog } from "@/modules/learn/learn.catalog";

export const metadata: Metadata = {
  title: "My learning",
  robots: { index: false },
};

export default function MyLearningPage() {
  return (
    <Container className="py-10 sm:py-14">
      <Link href="/learn" className="mb-8 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
        <ArrowLeft size={14} /> All paths
      </Link>
      <h1 className="mb-8 text-3xl font-semibold tracking-tight sm:text-4xl">My learning</h1>
      {/* Progress is read in the browser (and synced to the account by <ProgressSync>), so the page itself stays generic. */}
      <LearnDashboard tracks={learnCatalog.tracks()} />
    </Container>
  );
}
