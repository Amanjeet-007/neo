import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function NotFound() {
  return (
    <Container className="py-32 text-center">
      <p className="font-pixel text-6xl text-accent">404</p>
      <h1 className="mt-4 text-2xl font-semibold">This page doesn&apos;t exist</h1>
      <ButtonLink href="/" className="mt-8" variant="secondary">
        Back home
      </ButtonLink>
    </Container>
  );
}
