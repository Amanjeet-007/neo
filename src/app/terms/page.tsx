import type { Metadata } from "next";
import Link from "next/link";
import { LegalContact, LegalPage } from "@/components/layout/legal-page";
import { legal } from "@/config/legal";
import { pageSeo } from "@/config/seo";

export const metadata: Metadata = pageSeo({
  title: "Terms & Conditions",
  description: "The terms for using Neo and buying its courses, apps and premium features.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <LegalPage title="Terms & Conditions">
      <section>
        <p>
          These terms apply to the website {legal.website} and the apps and browser extensions offered on it (together,
          &quot;Neo&quot;). Neo is run by {legal.legalName}, {legal.address} (&quot;we&quot;, &quot;us&quot;). By using Neo or buying
          anything on it, you agree to these terms.
        </p>
      </section>

      <section>
        <h2>What Neo offers</h2>
        <p>
          Neo offers free and paid online lessons in programming, AI, machine learning, DSA and SQL, and software tools such as
          apps and browser extensions, some with paid premium features. All paid products are digital.
        </p>
      </section>

      <section>
        <h2>Your account</h2>
        <ul>
          <li>Give correct details when you sign up, and keep your sign-in safe.</li>
          <li>A purchase belongs to the account that made it. Accounts are personal and must not be shared or resold.</li>
          <li>You must be 18, or have a parent or guardian&apos;s permission, to buy.</li>
        </ul>
      </section>

      <section>
        <h2>Prices and payment</h2>
        <ul>
          <li>
            Prices are shown on the <Link href="/pricing">Pricing</Link> page in Indian Rupees (INR), including any taxes that
            apply. Customers outside India are charged the INR amount; their bank converts it to their currency and may add its
            own fee.
          </li>
          <li>Payments are processed securely by Razorpay. We never see or store card or bank details.</li>
          <li>We may change prices at any time. A change never affects a purchase already made.</li>
          <li>
            A one-year plan gives access for one year from the payment date. A lifetime plan gives access for as long as Neo
            runs the product.
          </li>
        </ul>
      </section>

      <section>
        <h2>Refunds and delivery</h2>
        <p>
          Access is delivered online as described in the <Link href="/shipping">Shipping &amp; Delivery Policy</Link>. Refunds
          follow the <Link href="/refund">Refund &amp; Cancellation Policy</Link>: as digital products, purchases are refunded
          only for a double payment or when access could not be given.
        </p>
      </section>

      <section>
        <h2>Acceptable use</h2>
        <p>You agree not to:</p>
        <ul>
          <li>copy, resell, share or publish paid lessons, projects or premium features;</li>
          <li>try to get around payment or access checks, or attack or overload the service;</li>
          <li>post content that is illegal, abusive, hateful, spam, or that infringes someone else&apos;s rights.</li>
        </ul>
        <p>We may remove such content and suspend or close accounts that break these rules, without refund.</p>
      </section>

      <section>
        <h2>Intellectual property</h2>
        <p>
          The lessons, code, text, design and software on Neo belong to {legal.legalName}. Buying gives you a personal,
          non-transferable licence to use them for your own learning and work. Code you write yourself while learning is yours.
        </p>
      </section>

      <section>
        <h2>Disclaimer and liability</h2>
        <p>
          Neo is provided &quot;as is&quot;. We work to keep it accurate and available but do not promise it will be error-free or
          always online, or that it will lead to a job or result. To the extent the law allows, our total liability for any
          claim is limited to the amount you paid us in the 12 months before the claim.
        </p>
      </section>

      <section>
        <h2>Changes to these terms</h2>
        <p>We may update these terms. The date at the top shows the latest version. Using Neo after a change means you accept it.</p>
      </section>

      <section>
        <h2>Governing law</h2>
        <p>
          These terms are governed by the laws of India. Any dispute is subject to the courts of {legal.jurisdiction}.
        </p>
      </section>

      <section>
        <h2>Contact</h2>
        <LegalContact />
      </section>
    </LegalPage>
  );
}
