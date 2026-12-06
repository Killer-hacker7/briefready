export interface SamplePreset {
  id: string;
  label: string;
  text: string;
}

/**
 * Built-in sample client inquiries for one-click demos in BriefReady.
 * Together they exercise Confirmed, Unclear, and Missing triage outcomes.
 */
export const SAMPLE_PRESETS: readonly SamplePreset[] = [
  {
    id: "vague-website",
    label: "Vague Website Request",
    text: "Hi! Looking for someone to build a modern, clean landing page for our neighborhood bakery with a contact form and an Instagram link. We want it to feel nice and launch quickly if possible. Let us know what you need from us to get started!",
  },
  {
    id: "rushed-redesign",
    label: "Rushed Redesign",
    text: "Our B2B SaaS marketing site looks dated and we need a cutting-edge redesign ASAP, ideally live by March 15 for a conference. We need 5 pages (Home, Product, Pricing, About, and Book a Demo with Calendly) and will reuse our existing copy. We haven't decided whether to stay on Webflow or move hosting to Vercel.",
  },
  {
    id: "login-portal",
    label: "Login Portal",
    text: "We are a local fitness club looking for a member login portal with email/password sign-in, password reset, and a profile page where members can update their contact info. We already have our logo and brand colors ready, and our domain is on Cloudflare. We're hoping for a simple experience launched soon, though we haven't chosen a database or hosting setup yet.",
  },
  {
    id: "payment-integration",
    label: "Payment Integration",
    text: "We already have a Next.js website hosted on Vercel and want to add Stripe Checkout for two workshop tickets ($75 and $150) plus a confirmation page. We already have an active Stripe account and all event copy ready to go. We need this live by April 10 so we can start selling seats.",
  },
];
