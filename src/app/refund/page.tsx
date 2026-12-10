import type { Metadata } from "next";
import Link from "next/link";
import { LegalContact, LegalPage } from "@/components/layout/legal-page";
import { legal } from "@/config/legal";
import { pageSeo } from "@/config/seo";

export const metadata: Metadata = pageSeo({
  title: "Refund & Cancellation Policy",
  description: "When a payment on Neo is refunded, and how to ask for it.",
  path: "/refund",
});

export default function RefundPage() {
  return (
    <LegalPage title="Refund & Cancellation Policy">
      <section>
        <p>
          {legal.website.replace("https://", "")} (&quot;Neo&quot;) is run by {legal.legalName}. Everything sold on Neo is a
          digital product: online courses, lessons, projects and premium features of apps and browser extensions. Access is
          given to your account the moment the payment succeeds.
        </p>
      </section>

      <section>
        <h2>No refunds once access is given</h2>
        <p>
          Because the product is digital and opens at once, payments are <strong>not refundable</strong> after access has been
          given. Please read the plan details and the free lessons before you buy. Changing your mind, not using the product, or
          buying the wrong plan are not reasons for a refund.
        </p>
      </section>

      <section>
        <h2>When you do get a refund</h2>
        <ul>
          <li>
            <strong>Double payment:</strong> you were charged more than once for the same purchase. The extra payment is
            refunded in full.
          </li>
          <li>
            <strong>Charged but no access:</strong> money left your account but the purchase never unlocked, and we cannot
            unlock it. The payment is refunded in full.
          </li>
        </ul>
        <p>
          A payment that failed but was still debited by your bank is usually reversed by the bank on its own within 5–7 working
          days. If it is not, write to us with the payment ID.
        </p>
      </section>

      <section>
        <h2>How to ask for a refund</h2>
        <p>
          Email <a href={`mailto:${legal.email}`}>{legal.email}</a> within 30 days of the payment, from the email of your Neo
          account, with the Razorpay payment ID (it is in the payment receipt email). We reply within 2 working days.
        </p>
        <p>
          An approved refund is sent back to the same card, UPI or bank account you paid with, within {legal.refundDays}. Your bank
          may take a few more days to show it.
        </p>
      </section>

      <section>
        <h2>Cancellation</h2>
        <p>
          Premium plans are one-time payments, so there is nothing to cancel and you are never charged again. If a plan with
          renewal is offered later, you can cancel it at any time from your account or by email: it then does not renew, you
          keep access until the end of the period you paid for, and that period is not refunded.
        </p>
      </section>

      <section>
        <h2>Contact</h2>
        <LegalContact />
        <p className="mt-3">
          See also the <Link href="/terms">Terms &amp; Conditions</Link>.
        </p>
      </section>
    </LegalPage>
  );
}
