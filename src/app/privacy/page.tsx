import type { Metadata } from "next";
import Link from "next/link";
import { LegalContact, LegalPage } from "@/components/layout/legal-page";
import { legal } from "@/config/legal";
import { pageSeo } from "@/config/seo";

export const metadata: Metadata = pageSeo({
  title: "Privacy Policy",
  description: "What information Neo collects, why, and how you can have it deleted.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <section>
        <p>
          This policy explains how {legal.legalName} (&quot;we&quot;), who runs Neo at {legal.website}, collects and uses your
          information when you use the website and its apps and browser extensions. By using Neo you agree to this policy.
        </p>
      </section>

      <section>
        <h2>What we collect</h2>
        <ul>
          <li>
            <strong>Account details:</strong> your name, email address and profile picture when you sign up, directly or with a
            Google or other sign-in.
          </li>
          <li>
            <strong>Learning data:</strong> the lessons you finish, your progress and the code you run in lessons.
          </li>
          <li>
            <strong>What you post:</strong> messages, suggestions and bug reports in the Community.
          </li>
          <li>
            <strong>Payment details:</strong> the plan you bought, the amount, the date and the payment ID. Card, UPI and bank
            details are entered on Razorpay&apos;s checkout and are never seen or stored by us.
          </li>
          <li>
            <strong>Usage data:</strong> pages visited, device and browser type, and approximate country, collected without
            cookies that track you across other sites.
          </li>
          <li>
            <strong>Emails you give us:</strong> for example to be told when a feature launches.
          </li>
        </ul>
      </section>

      <section>
        <h2>Why we use it</h2>
        <ul>
          <li>To create your account, sign you in and keep your progress.</li>
          <li>To process payments and give you access to what you bought.</li>
          <li>To answer your messages and support requests.</li>
          <li>To fix bugs, prevent misuse and improve Neo.</li>
          <li>To send emails about your account, your purchases, or launches you asked to hear about.</li>
        </ul>
        <p>We do not sell or rent your personal information to anyone.</p>
      </section>

      <section>
        <h2>Services that handle your data</h2>
        <p>We use trusted services to run Neo. Each receives only what it needs:</p>
        <ul>
          <li>Clerk: sign-in and account management.</li>
          <li>Supabase: database storing your account, progress and posts.</li>
          <li>Razorpay: payment processing.</li>
          <li>Vercel: website hosting and privacy-friendly usage analytics.</li>
          <li>Google: sign-in with Google, when you choose it.</li>
        </ul>
      </section>

      <section>
        <h2>Step Stack extension</h2>
        <p>
          The Step Stack browser extension keeps your data in your browser and sends nothing to Neo unless you log in. What it
          stores, what it sends and why it needs each permission is explained in the{" "}
          <Link href="/policy/stepstack">Step Stack Privacy Policy</Link>.
        </p>
      </section>

      <section>
        <h2>Cookies</h2>
        <p>
          Neo uses only the cookies needed to keep you signed in and to remember settings such as the theme. We do not use
          advertising cookies.
        </p>
      </section>

      <section>
        <h2>How long we keep it, and your rights</h2>
        <p>
          We keep your information while your account is open. Payment records are kept as long as Indian tax law requires. You
          can ask us at any time to see, correct or delete your information, or to close your account, by emailing{" "}
          <a href={`mailto:${legal.email}`}>{legal.email}</a>. We act on it within 30 days.
        </p>
      </section>

      <section>
        <h2>Security</h2>
        <p>
          Data is sent over encrypted connections (HTTPS) and stored with providers that follow industry security standards. No
          system is completely secure, but we take reasonable steps to protect your information.
        </p>
      </section>

      <section>
        <h2>Children</h2>
        <p>
          Neo is not meant for children under 13. If you are under 18, use Neo and make purchases with a parent or guardian&apos;s
          permission.
        </p>
      </section>

      <section>
        <h2>Changes</h2>
        <p>
          We may update this policy. The date at the top shows the latest version; important changes are announced on the site.
        </p>
      </section>

      <section>
        <h2>Grievance officer and contact</h2>
        <p>Questions or complaints about your data go to:</p>
        <LegalContact />
      </section>
    </LegalPage>
  );
}
