import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { authService } from "@/modules/auth/auth.service";
import { AdminTabs } from "./admin-tabs";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await authService.guardAdminPage();
  return (
    <Container className="max-w-5xl py-12">
      <p className="font-pixel text-sm text-accent">admin</p>
      <AdminTabs />
      {children}
    </Container>
  );
}
