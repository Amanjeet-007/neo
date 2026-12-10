/**
 * Business details shown on the policy pages, the contact page and the footer.
 * Razorpay checks these against the KYC: keep the legal name the same as there.
 */
export const legal = {
  legalName: "Amanjeet Kumar",
  website: "https://www.buildwithneo.online",
  email: "kumaramanjeet951@gmail.com",
  phone: "+91 93158 71027",
  phoneHref: "tel:+919315871027",
  address: "Noida, Uttar Pradesh, India",
  jurisdiction: "Gautam Buddh Nagar (Noida), Uttar Pradesh, India",
  /** Shown as "Last updated" on every policy page. */
  lastUpdated: "10 December 2026",
  /** Working days to send back the extra money of a double payment. */
  refundDays: "5–7 working days",
} as const;

/** The policy pages, in the order the footer lists them. */
export const legalLinks = [
  { label: "Pricing", href: "/pricing" },
  { label: "Contact", href: "/contact" },
  { label: "Terms", href: "/terms" },
  { label: "Privacy", href: "/privacy" },
  { label: "Refunds", href: "/refund" },
  { label: "Delivery", href: "/shipping" },
] as const;
