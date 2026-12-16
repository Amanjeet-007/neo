import type { Metadata } from "next";
import Link from "next/link";
import { LegalContact, LegalPage } from "@/components/layout/legal-page";
import { legal } from "@/config/legal";
import { pageSeo } from "@/config/seo";

export const metadata: Metadata = pageSeo({
  title: "Step Stack Privacy Policy",
  description:
    "What the Step Stack browser extension stores on your device, what it sends to Neo when you log in, and why it needs each permission.",
  path: "/policy/stepstack",
});

export default function StepStackPrivacyPage() {
  return (
    <LegalPage title="Step Stack Privacy Policy" updated="16 December 2026">
      <section>
        <p>
          Step Stack is a Chrome extension for learning roadmaps, study streaks, reminders and web notes. It is made by{" "}
          {legal.legalName} (&quot;we&quot;), who runs Neo at {legal.website}. This page explains what the extension does with your
          information. It adds to the main{" "}
          <Link href="/privacy">Neo Privacy Policy</Link>, which covers your Neo account and payments.
        </p>
        <p>
          <strong>In short:</strong> Step Stack works fully without an account and keeps your data in your browser. Nothing leaves
          your device unless you log in with Neo. We do not sell your data, show ads, or track which sites you visit.
        </p>
      </section>

      <section>
        <h2>What stays on your device</h2>
        <p>
          Everything you create is saved in your browser&apos;s own extension storage (<code>chrome.storage.local</code> and
          IndexedDB). We cannot see it unless you log in and turn on sync.
        </p>
        <ul>
          <li>Your roadmaps, phases, steps, due dates and progress.</li>
          <li>
            Your notes: the text you write, and for notes saved from a web page, the selected text, the page address, the page
            title and the video time.
          </li>
          <li>Tasks, flashcards, your focus-session history, your study streak and your goals and settings.</li>
          <li>Images you add to notes. These stay on this device and are never synced.</li>
          <li>The recycle bin, so you can restore deleted items.</li>
        </ul>
        <p>
          Removing the extension deletes this local data from your browser. Use the backup and export options inside Step Stack
          first if you want to keep a copy.
        </p>
      </section>

      <section>
        <h2>What is sent to Neo, and only if you log in</h2>
        <p>
          Logging in with Neo is optional. It is used for Step Stack Premium and for syncing between your browsers. If you never
          log in, none of this applies.
        </p>
        <ul>
          <li>
            <strong>Login:</strong> the extension opens a Neo sign-in window (using Chrome&apos;s identity API with a one-time code
            and PKCE). Neo gives this browser a private token. We store only a hash of the token, a label such as &quot;Chrome on
            Windows&quot; so you can tell your browsers apart, and when it was created and last used. The extension keeps the token,
            your Neo name, email and Neo user ID locally.
          </li>
          <li>
            <strong>Weekly Premium check:</strong> about once a week the extension asks Neo whether your account has Premium. It
            also sends the extension version and a few counts: how many roadmaps, steps, finished steps, notes, tasks and
            flashcards you have, and your total focus minutes. It does not send titles, note text or any content. If you are
            offline, a Premium check stays valid for up to 30 days.
          </li>
          <li>
            <strong>Neo settings, about once a day:</strong> the extension reads Neo&apos;s public Step Stack settings (whether free
            limits are on, and current prices). This request carries no account or personal information.
          </li>
          <li>
            <strong>Sync, if your account has it:</strong> your roadmaps, notes (including the page address and title saved with
            them), tasks, flashcards, focus history, streak, goals and recycle bin are copied to Neo and merged between your
            browsers. Note images are not synced. This data is stored in our database provider, Supabase, and used only to give
            you sync.
          </li>
        </ul>
        <p>
          You are always in control: <em>Sign out of Neo</em> in the extension stops the token from working, and{" "}
          <em>Delete my synced data from Neo</em> removes the copy we hold and signs this browser out. Your browser keeps its own
          copy.
        </p>
      </section>

      <section>
        <h2>Why each permission is needed</h2>
        <ul>
          <li>
            <strong>Side panel:</strong> shows Step Stack beside the page you are on.
          </li>
          <li>
            <strong>Storage and unlimited storage:</strong> save your roadmaps, notes and images on your device. Unlimited storage
            lets large note collections fit.
          </li>
          <li>
            <strong>Alarms and notifications:</strong> daily reminders, due-date alerts and the end of a focus session, even when
            the side panel is closed.
          </li>
          <li>
            <strong>Context menu:</strong> the right-click items &quot;Add to Step Stack notes&quot; and &quot;Quick note
            here&quot;.
          </li>
          <li>
            <strong>Active tab and scripting:</strong> when you press the quick-note shortcut (Alt+Shift+N) or use the right-click
            menu, the extension shows a small note box in the current tab. It reads only the text you selected, the page address and
            title, and, if a video is playing, its current time (it briefly pauses the video while you type, then resumes it).
            Nothing is read until you ask, and nothing is sent anywhere.
          </li>
          <li>
            <strong>Identity:</strong> only for the &quot;Login with Neo&quot; window. It is not used to read your Google or Chrome
            account.
          </li>
          <li>
            <strong>YouTube access (optional):</strong> asked for only when you choose to turn a YouTube playlist into a roadmap.
            The extension reads the video titles and lengths from the playlist page you have open, then builds the roadmap on your
            device. It does not use the YouTube API and does not read other YouTube pages. You can remove this access at any time
            in Chrome&apos;s extension settings.
          </li>
        </ul>
        <p>
          Step Stack does not read your browsing history, does not run on pages in the background, and does not load code from
          outside the extension.
        </p>
      </section>

      <section>
        <h2>What we never do</h2>
        <ul>
          <li>We do not sell, rent or share your data with advertisers or data brokers.</li>
          <li>We do not use your data for ads, profiling, or anything unrelated to making Step Stack work.</li>
          <li>We do not read your notes or roadmaps, except if you ask us for support and share them with us.</li>
          <li>We do not collect payment details in the extension. Premium is bought on the Neo website through Razorpay.</li>
        </ul>
        <p>
          Our use of information stays within the{" "}
          <a href="https://developer.chrome.com/docs/webstore/program-policies/user-data-faq" target="_blank" rel="noreferrer">
            Chrome Web Store User Data Policy
          </a>
          , including its Limited Use requirements.
        </p>
      </section>

      <section>
        <h2>Services that handle your data</h2>
        <ul>
          <li>Neo (Clerk for sign-in, Vercel for hosting): login and the Premium check.</li>
          <li>Supabase: stores synced data and your Step Stack account record.</li>
          <li>Razorpay: Premium payments on the Neo website, never inside the extension.</li>
          <li>
            When you remove Step Stack, an optional feedback page on the Neo website may open. It stores only the reason you
            choose, anything you write and the extension version, and only if you press send. It is not linked to your account.
          </li>
        </ul>
      </section>

      <section>
        <h2>Keeping and deleting your data</h2>
        <p>
          Local data stays until you delete it or remove the extension. Synced data stays until you use{" "}
          <em>Delete my synced data from Neo</em> or ask us to delete your account. To see, correct or delete anything we hold,
          email <a href={`mailto:${legal.email}`}>{legal.email}</a>. We act on it within 30 days. Payment records are kept as long as
          Indian tax law requires.
        </p>
      </section>

      <section>
        <h2>Security</h2>
        <p>
          Everything sent to Neo uses HTTPS. Browser tokens are stored only as hashes on our side and can be revoked by signing out.
          No system is completely secure, but we take reasonable steps to protect your information.
        </p>
      </section>

      <section>
        <h2>Children</h2>
        <p>
          Step Stack is not meant for children under 13. If you are under 18, use Premium with a parent or guardian&apos;s
          permission.
        </p>
      </section>

      <section>
        <h2>Changes</h2>
        <p>
          If the extension starts to collect or send something new, we will update this page first. The date at the top shows the
          latest version.
        </p>
      </section>

      <section>
        <h2>Contact</h2>
        <p>Questions about Step Stack and your data go to:</p>
        <LegalContact />
      </section>
    </LegalPage>
  );
}
