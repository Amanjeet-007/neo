import { Container } from "@/components/ui/container";
import { authService } from "@/modules/auth/auth.service";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await authService.guardAdminPage();
  return (
    <Container className="max-w-5xl py-12">
      <p className="font-pixel text-sm text-accent">admin</p>
      {children}
    </Container>
  );
}
