import type { Metadata } from "next";
import { LegalContact, LegalPage } from "@/components/layout/legal-page";
import { legal } from "@/config/legal";
import { pageSeo } from "@/config/seo";

export const metadata: Metadata = pageSeo({
  title: "Shipping & Delivery Policy",
  description: "Neo sells digital products only. How and when you get access after paying.",
  path: "/shipping",
});

export default function ShippingPage() {
  return (
    <LegalPage title="Shipping & Delivery Policy">
      <section>
        <h2>Digital products only</h2>
        <p>
          Neo, run by {legal.legalName}, sells only digital products: online courses, lessons, projects and premium features of
          apps and browser extensions. Nothing physical is shipped, and there are no shipping charges.
        </p>
      </section>

      <section>
        <h2>How you get access</h2>
        <ul>
          <li>You buy while signed in to your Neo account.</li>
          <li>Access is added to that account the moment the payment succeeds, usually within a few seconds.</li>
          <li>
            In rare cases (for example, a slow bank confirmation) it can take up to 30 minutes. Signing out and in again, or
            refreshing the page, shows it.
          </li>
          <li>Access works from any device where you sign in with the same account.</li>
          <li>Customers in India and outside India get access the same way.</li>
        </ul>
      </section>

      <section>
        <h2>Access did not arrive?</h2>
        <p>
          If you paid and still have no access after 30 minutes, email us with the Razorpay payment ID. We fix it within 2 working
          days, or refund the payment under the Refund Policy.
        </p>
        <LegalContact />
      </section>
    </LegalPage>
  );
}
