import { Mail, MapPin, MessageSquare, Phone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { legal } from "@/config/legal";
import { pageSeo } from "@/config/seo";

export const metadata: Metadata = pageSeo({
  title: "Contact Us",
  description: "Email, phone and address for questions, payments and support on Neo.",
  path: "/contact",
});

const rows = [
  { icon: Mail, label: "Email", value: legal.email, href: `mailto:${legal.email}` },
  { icon: Phone, label: "Phone", value: legal.phone, href: legal.phoneHref },
  { icon: MapPin, label: "Address", value: legal.address, href: null },
] as const;

export default function ContactPage() {
  return (
    <Container className="max-w-3xl py-14 sm:py-20">
      <p className="font-pixel text-sm text-accent">contact</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight">Contact Us</h1>
      <p className="mt-3 text-lg text-muted">
        Questions about a course, a payment or your account? Write or call. We reply within 2 working days.
      </p>

      <div className="mt-10 divide-y divide-border rounded-3xl border border-border bg-surface">
        <div className="p-6">
          <p className="label-mono">Business</p>
          <p className="mt-1 font-medium">Neo, run by {legal.legalName}</p>
        </div>
        {rows.map(({ icon: Icon, label, value, href }) => (
          <div key={label} className="flex items-start gap-4 p-6">
            <Icon size={20} className="mt-0.5 shrink-0 text-accent" />
            <div>
              <p className="label-mono">{label}</p>
              {href ? (
                <a href={href} className="mt-1 block font-medium hover:text-accent">
                  {value}
                </a>
              ) : (
                <p className="mt-1 font-medium">{value}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      <section className="mt-10 space-y-3 text-muted">
        <p>
          <strong className="text-fg">Payment problem?</strong> Include the Razorpay payment ID from your receipt email so we can
          find it quickly. See the <Link href="/refund" className="text-accent underline">Refund Policy</Link>.
        </p>
        <p className="flex items-start gap-2">
          <MessageSquare size={16} className="mt-1 shrink-0" />
          <span>
            For questions about a lesson or to suggest a feature, the{" "}
            <Link href="/community" className="text-accent underline">Community</Link> is often fastest.
          </span>
        </p>
      </section>
    </Container>
  );
}
