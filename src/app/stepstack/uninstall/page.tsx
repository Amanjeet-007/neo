import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { UninstallForm } from "@/modules/stepstack/components/uninstall-form";

export const metadata: Metadata = { title: "Sorry to see you go", robots: { index: false, follow: false } };

/** Opened by the browser after StepStack is removed (CONFIG.UNINSTALL_URL). `v` is the extension version. */
export default async function UninstallPage({ searchParams }: PageProps<"/stepstack/uninstall">) {
  const { v } = await searchParams;

  return (
    <Container className="max-w-md py-16 sm:py-24">
      <div className="rounded-3xl border border-border bg-surface p-7">
        <h1 className="text-2xl font-semibold tracking-tight">Sorry to see you go</h1>
        <p className="mt-3 text-muted">StepStack has been removed. One quick answer helps improve it.</p>
        <UninstallForm version={typeof v === "string" ? v : ""} />
      </div>
    </Container>
  );
}
