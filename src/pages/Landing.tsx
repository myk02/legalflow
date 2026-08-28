import { SignInButton, SignedIn, SignedOut } from "@clerk/clerk-react";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Helmet } from "react-helmet-async";
import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  Clock,
  FileSignature,
  FileText,
  Gavel,
  Lock,
  Menu,
  MessageSquare,
  Minus,
  Moon,
  Phone,
  Scale,
  ShieldCheck,
  Sun,
  Users,
  X,
  Zap,
  Calendar,
  CheckCircle,
} from "lucide-react";
import * as Accordion from "@radix-ui/react-accordion";
import { useTheme } from "@/components/theme-provider";
import { cn } from "@/lib/utils";
import { CardBrandLogos, MpesaLogo } from "@/components/ui/paymentLogos";

/* ---------------------------------- data --------------------------------- */

const navItems = [
  { label: "Features", id: "features" },
  { label: "Why LegalFlow", id: "why" },
  { label: "How it works", id: "workflow" },
  { label: "Pricing", id: "pricing" },
  { label: "FAQ", id: "faq" },
];

const features = [
  { icon: Users, title: "Intake & CRM", desc: "Capture leads from web, phone or referral. Track pipeline, conflicts, and follow-ups without a spreadsheet." },
  { icon: Gavel, title: "Matters", desc: "One workspace per matter. Parties, tasks, deadlines and files stay connected and searchable." },
  { icon: Clock, title: "Time & billing", desc: "Log time on desktop or mobile. Generate KES invoices, send via link, collect by M-Pesa or card." },
  { icon: FileText, title: "Documents & e-sign", desc: "Templates to final drafts. Version history, sharing controls, and audited e-signatures." },
  { icon: MessageSquare, title: "Client portal", desc: "Clients see progress, download documents and sign — no more status-update calls." },
  { icon: BarChart3, title: "Reports", desc: "Work in progress, collections and realisation. Clear answers for partners." },
];

const comparison = [
  { before: "Client details buried in WhatsApp threads and notebooks", after: "Every client and matter in one searchable workspace" },
  { before: "Court dates tracked by memory and sticky notes", after: "Deadlines and hearings on one calendar, with reminders" },
  { before: "Invoices drafted by hand, chased by phone", after: "Invoices in KES from templates, tracked to payment" },
  { before: "Files scattered across downloads and email attachments", after: "Documents templated, versioned, and e-signed in place" },
];

const workflowSteps = [
  { n: "01", title: "Configure your firm", desc: "Profile, practice areas and users. Takes minutes." },
  { n: "02", title: "Open matters", desc: "Add the client, create the matter, bring the context." },
  { n: "03", title: "Run the calendar", desc: "Deadlines and hearings in one view, with reminders." },
  { n: "04", title: "Bill & collect", desc: "Send the invoice. Get paid by M-Pesa or card." },
];

const securityItems = [
  { icon: Lock, title: "Role-based access", desc: "People see only what they need to see." },
  { icon: ShieldCheck, title: "Encrypted & audited", desc: "Encrypted in transit. Every action recorded." },
  { icon: Scale, title: "Built for Kenya", desc: "KES-native, KRA-friendly, local workflows." },
];

const pricingPlan = {
  name: "LegalFlow Pro",
  monthly: { price: "KES 1,500", period: "/ month" },
  annual: { price: "KES 12,000", period: "/ year" },
  save: "Save KES 6,000 — KES 1,000 / mo billed annually",
  features: [
    "Unlimited matters & clients",
    "Time tracking & invoicing",
    "Document management & templates",
    "Client portal & e-signatures",
    "Team collaboration",
    "Conflict checks at intake",
    "Priority support",
    "Data export anytime",
  ],
};

const faqs = [
  { q: "Who is LegalFlow for?", a: "Solo advocates and small to mid-sized firms in Kenya that want one system for intake, matters, documents, billing and client communication." },
  { q: "Can we try before subscribing?", a: "Yes. Start a 14-day trial with full access. No card required." },
  { q: "Will it replace spreadsheets and email threads?", a: "That is the aim. Client records, tasks, deadlines, documents and billing move out of disconnected tools into one workspace." },
  { q: "Does the whole team share one workspace?", a: "Yes. Invite colleagues, assign work, and control visibility by role." },
  { q: "How do we pay?", a: "Via Paystack in KES — M-Pesa, Visa and Mastercard. Invoices are VAT-inclusive." },
];

/* ------------------------------- primitives ------------------------------ */

function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function Kicker({ children }: { children: ReactNode }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <span className="h-px w-8 bg-amber-600/40" aria-hidden />
      <span className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-700 dark:text-amber-400">{children}</span>
    </div>
  );
}

function SectionHead({ kicker, title, desc, align = "left" }: { kicker?: string; title: string; desc?: string; align?: "left" | "center" }) {
  return (
    <Reveal className={cn("max-w-2xl", align === "center" && "mx-auto text-center")}>
      {kicker && <Kicker>{kicker}</Kicker>}
      <h2 className="font-serif text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{title}</h2>
      {desc && <p className="mt-3 text-base leading-relaxed text-zinc-600 dark:text-zinc-400">{desc}</p>}
    </Reveal>
  );
}

function PrimaryCta({ className }: { className?: string }) {
  return (
    <SignedOut>
      <SignInButton mode="modal">
        <button
          type="button"
          className={cn(
            "inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-zinc-900 px-5 text-sm font-medium text-white hover:bg-black dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100",
            className
          )}
        >
          Start free trial <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
      </SignInButton>
    </SignedOut>
  );
}

function DashboardCta({ className }: { className?: string }) {
  const navigate = useNavigate();
  return (
    <SignedIn>
      <button
        type="button"
        onClick={() => navigate("/")}
        className={cn(
          "inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-zinc-900 px-5 text-sm font-medium text-white hover:bg-black dark:bg-white dark:text-zinc-900",
          className
        )}
      >
        Open dashboard <ArrowRight className="h-4 w-4" aria-hidden />
      </button>
    </SignedIn>
  );
}

/* --------------------------------- page ---------------------------------- */

export default function Landing() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [annual, setAnnual] = useState(false);
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 6);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    setMobileOpen(false);
  };

  return (
    <div className="landing-scope min-h-screen bg-[#FCFCF9] text-zinc-900 antialiased dark:bg-zinc-950 dark:text-zinc-100">
      <Helmet>
        <title>LegalFlow — Practice Management for Kenyan Law Firms</title>
        <meta name="description" content="Intake, matters, billing, documents and clients in one calm workspace. Built for Kenyan law firms. M-Pesa & Paystack in KES." />
      </Helmet>

      {/* header */}
      <header className={cn("sticky top-0 z-50 border-b bg-[#FCFCF9]/80 backdrop-blur supports-[backdrop-filter]:bg-[#FCFCF9]/70 dark:border-zinc-800 dark:bg-zinc-950/80", scrolled ? "border-zinc-200 dark:border-zinc-800" : "border-transparent")}>
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <button onClick={() => scrollTo("top")} className="flex items-center gap-2.5" aria-label="Home">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-900">
              <Scale className="h-4 w-4" aria-hidden />
            </span>
            <span className="text-sm font-semibold tracking-tight">LegalFlow</span>
            <span className="hidden text-xs font-medium tracking-widest text-zinc-500 sm:inline">KENYA</span>
          </button>

          <nav className="hidden items-center gap-6 md:flex" aria-label="Main">
            {navItems.map((item) =>
              item.href ? (
                <Link key={item.id} to={item.href} className="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100">
                  {item.label}
                </Link>
              ) : (
                <button key={item.id} type="button" onClick={() => scrollTo(item.id)} className="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100">
                  {item.label}
                </button>
              )
            )}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <div className="hidden items-center gap-2 sm:flex">
              <SignedOut>
                <SignInButton mode="modal">
                  <button type="button" className="h-8 rounded-lg px-3 text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400">Sign in</button>
                </SignInButton>
              </SignedOut>
              <PrimaryCta />
              <DashboardCta />
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 md:hidden"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="border-t border-zinc-200 bg-white px-6 py-4 dark:border-zinc-800 dark:bg-zinc-950 md:hidden"
            >
              <nav className="flex flex-col gap-1">
                {navItems.map((item) =>
                  item.href ? (
                    <Link key={item.id} to={item.href} className="py-2 text-sm text-zinc-600 dark:text-zinc-400">{item.label}</Link>
                  ) : (
                    <button key={item.id} type="button" onClick={() => scrollTo(item.id)} className="py-2 text-left text-sm text-zinc-600 dark:text-zinc-400">{item.label}</button>
                  )
                )}
              </nav>
              <div className="mt-4 flex flex-col gap-2 border-t border-zinc-200 pt-4 dark:border-zinc-800">
                <SignedOut>
                  <SignInButton mode="modal">
                    <button type="button" className="h-10 w-full rounded-lg border border-zinc-200 text-sm font-medium dark:border-zinc-800">Sign in</button>
                  </SignInButton>
                </SignedOut>
                <PrimaryCta className="w-full" />
                <DashboardCta className="w-full" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main id="top">
        {/* hero */}
        <section className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
          <div className="mx-auto grid max-w-6xl gap-10 px-6 py-12 md:py-16 lg:grid-cols-2 lg:gap-12 lg:py-20">
            <div className="flex flex-col justify-center">
              <Kicker>Practice management for Kenyan law firms</Kicker>
              <h1 className="font-serif text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-[3.4rem]">
                Less admin.
                <br />
                <span className="font-serif italic font-medium text-amber-700 dark:text-amber-400">More law.</span>
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
                Intake, matters, billing, documents and clients in one calm workspace. From first enquiry to final receipt — without the spreadsheet spiral.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <PrimaryCta />
                <DashboardCta />
                <Link to="/pricing" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-white px-5 text-sm font-medium hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900">
                  See pricing <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>

              <p className="mt-3 text-xs text-zinc-500">14-day trial • No card required • Cancel anytime</p>

              {/* subtle trust */}
              <div className="mt-8 flex items-center gap-3 border-t border-zinc-100 pt-6 text-xs text-zinc-500 dark:border-zinc-800">
                <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5" /> POPIA-aware</span>
                <span className="h-3 w-px bg-zinc-200 dark:bg-zinc-800" aria-hidden />
                <span>Encrypted</span>
                <span className="h-3 w-px bg-zinc-200 dark:bg-zinc-800" aria-hidden />
                <span>Audit trail</span>
              </div>
            </div>

            <div className="relative">
              <div className="overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900">
                <img
                  src="/hero.png"
                  alt="LegalFlow workspace on laptop and phone — matters, billing and documents in one view"
                  className="h-auto w-full object-cover"
                  loading="eager"
                />
              </div>
              <p className="mt-3 text-center text-xs text-zinc-500">Dashboard, matters and billing — one workspace. Image for illustration.</p>
            </div>
          </div>

          {/* integrations — minimal strip */}
          <div className="border-t border-zinc-200 bg-zinc-50/60 dark:border-zinc-800 dark:bg-zinc-900/40">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-5 md:flex-row">
              <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Payments & signatures</p>
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300"><MpesaLogo size="sm" /> M-Pesa</span>
                <span className="h-4 w-px bg-zinc-200 dark:bg-zinc-700" aria-hidden />
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Paystack</span>
                <span className="h-4 w-px bg-zinc-200 dark:bg-zinc-700" aria-hidden />
                <CardBrandLogos size="sm" />
                <span className="h-4 w-px bg-zinc-200 dark:bg-zinc-700" aria-hidden />
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300"><FileSignature className="h-3.5 w-3.5" /> E-sign</span>
              </div>
              <p className="text-xs text-zinc-500">KES • Secure checkout • KRA-friendly</p>
            </div>
          </div>
        </section>

        {/* features */}
        <section id="features" className="mx-auto max-w-6xl px-6 py-16 lg:py-20">
          <SectionHead kicker="Platform" title="Run the firm without leaving it" desc="Six workspaces that share the same client, matter and time records. No double entry." />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f, i) => (
              <Reveal key={f.title} delay={i * 0.04}>
                <div className="h-full rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
                  <span className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                    <f.icon className="h-4.5 w-4.5" aria-hidden />
                  </span>
                  <h3 className="text-sm font-semibold">{f.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{f.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* why */}
        <section id="why" className="border-y border-zinc-200 bg-white py-16 dark:border-zinc-800 dark:bg-zinc-900 lg:py-20">
          <div className="mx-auto max-w-6xl px-6">
            <SectionHead kicker="Why LegalFlow" title="Two ways to run the same day" desc="Most firms have the effort. LegalFlow removes the gaps between tools." />
            <div className="mt-10 grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-6 dark:border-zinc-800 dark:bg-zinc-950">
                <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Without LegalFlow</p>
                <ul className="mt-4 space-y-3">
                  {comparison.map((r) => (
                    <li key={r.before} className="flex gap-3 rounded-lg border border-zinc-200 bg-white px-3.5 py-3 text-sm leading-relaxed dark:border-zinc-800 dark:bg-zinc-900">
                      <Minus className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" aria-hidden />
                      <span className="text-zinc-600 dark:text-zinc-400">{r.before}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-amber-600/20 bg-amber-50/30 p-6 dark:border-amber-400/20 dark:bg-amber-950/10">
                <p className="text-xs font-semibold uppercase tracking-widest text-amber-700 dark:text-amber-400">With LegalFlow</p>
                <ul className="mt-4 space-y-3">
                  {comparison.map((r) => (
                    <li key={r.after} className="flex gap-3 rounded-lg border border-zinc-200 bg-white px-3.5 py-3 text-sm leading-relaxed dark:border-zinc-800 dark:bg-zinc-900">
                      <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">{r.after}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* workflow */}
        <section id="workflow" className="mx-auto max-w-6xl px-6 py-16 lg:py-20">
          <SectionHead kicker="How it works" title="From intake to payment" desc="Start with one matter. Let the workspace earn trust." />
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {workflowSteps.map((s) => (
              <li key={s.n} className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
                <span className="font-serif text-xs font-bold tracking-widest text-amber-700 dark:text-amber-400">{s.n}</span>
                <h3 className="mt-2 text-sm font-semibold">{s.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{s.desc}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* security */}
        <section className="border-y border-zinc-200 bg-zinc-50 py-12 dark:border-zinc-800 dark:bg-zinc-900/40">
          <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-md">
              <h3 className="font-serif text-lg font-semibold">Client data, guarded</h3>
              <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">The same care you apply in practice, applied in software.</p>
            </div>
            <div className="grid flex-1 gap-3 sm:grid-cols-3 lg:max-w-2xl">
              {securityItems.map((it) => (
                <div key={it.title} className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                  <it.icon className="h-4 w-4 text-zinc-700 dark:text-zinc-300" aria-hidden />
                  <p className="mt-2 text-sm font-semibold">{it.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">{it.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* pricing */}
        <section id="pricing" className="mx-auto max-w-6xl px-6 py-16 lg:py-20">
          <SectionHead kicker="Pricing" title="One plan. Everything included." desc="No tiers or hidden fees. Try free for 14 days, then decide." align="center" />
          <div className="mx-auto mt-10 max-w-md">
            <div className="rounded-xl border border-zinc-900 bg-white p-6 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
              <div className="flex items-start justify-between gap-4">
                <div className="flex gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-900">
                    <Zap className="h-4 w-4" aria-hidden />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold">{pricingPlan.name}</h3>
                    <p className="text-xs text-zinc-500">For firms of 1–20 people</p>
                  </div>
                </div>
                <span className="rounded-full border border-zinc-200 px-2 py-1 text-xs font-medium dark:border-zinc-700">14-day trial</span>
              </div>

              <div className="mt-6 flex gap-1 rounded-lg border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-800">
                <button
                  type="button"
                  onClick={() => setAnnual(false)}
                  className={cn("flex-1 rounded-md py-1.5 text-sm font-medium", !annual ? "bg-white shadow-sm dark:bg-zinc-700" : "text-zinc-500")}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setAnnual(true)}
                  className={cn("flex-1 rounded-md py-1.5 text-sm font-medium", annual ? "bg-white shadow-sm dark:bg-zinc-700" : "text-zinc-500")}
                >
                  Annual
                </button>
              </div>

              <div className="mt-6">
                <span className="font-serif text-3xl font-semibold">{annual ? pricingPlan.annual.price : pricingPlan.monthly.price}</span>
                <span className="ml-2 text-sm text-zinc-500">{annual ? pricingPlan.annual.period : pricingPlan.monthly.period}</span>
                {annual && <p className="mt-1 text-xs font-medium text-emerald-700">{pricingPlan.save}</p>}
                <p className="mt-1 text-xs text-zinc-500">VAT inclusive • M-Pesa or card via Paystack • Cancel anytime</p>
              </div>

              <ul className="mt-6 space-y-2.5 border-t border-zinc-100 pt-6 dark:border-zinc-800">
                {pricingPlan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm">
                    <Check className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6">
                <PrimaryCta className="w-full" />
                <DashboardCta className="w-full" />
                <p className="mt-2 text-center text-xs text-zinc-500">No card required for trial.</p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs text-zinc-500">
              <span className="inline-flex items-center gap-1"><CheckCircle className="h-3 w-3" /> Secure Paystack</span>
              <span>•</span>
              <span>7-day money-back</span>
              <span>•</span>
              <span>Cancel anytime</span>
            </div>
          </div>
        </section>

        {/* final CTA */}
        <section className="border-y border-zinc-200 bg-zinc-900 py-12 text-white dark:border-zinc-800">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-6 md:flex-row md:items-center">
            <div>
              <h2 className="font-serif text-2xl font-semibold">Ready when your firm is</h2>
              <p className="mt-1 text-sm text-zinc-400">Start free. Bring one matter and see the difference.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <PrimaryCta className="bg-white !text-zinc-900 hover:!bg-zinc-100 dark:bg-white" />
              <DashboardCta className="bg-white !text-zinc-900" />
              <Link to="/demo" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-white/20 px-5 text-sm font-medium hover:bg-white/10">
                <Calendar className="h-4 w-4" aria-hidden /> Schedule demo
              </Link>
              <a href="tel:0792618156" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-white/20 px-5 text-sm font-medium hover:bg-white/10">
                <Phone className="h-4 w-4" aria-hidden /> 0792 618 156
              </a>
            </div>
          </div>
        </section>

        {/* faq */}
        <section id="faq" className="mx-auto max-w-2xl px-6 py-16 lg:py-20">
          <SectionHead kicker="FAQ" title="Answers, plainly" align="center" />
          <Accordion.Root type="single" collapsible className="mt-8 space-y-2">
            {faqs.map((f, i) => (
              <Accordion.Item key={f.q} value={`faq-${i}`} className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
                <Accordion.Header>
                  <Accordion.Trigger className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left text-sm font-medium [&[data-state=open]>svg]:rotate-180">
                    {f.q}
                    <ChevronDown className="h-4 w-4 shrink-0 text-zinc-400 transition-transform" aria-hidden />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className="px-4 pb-3 pt-0 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
                  <div className="border-t border-zinc-100 pt-3 dark:border-zinc-800">{f.a}</div>
                </Accordion.Content>
              </Accordion.Item>
            ))}
          </Accordion.Root>
        </section>
      </main>

      <footer className="border-t border-zinc-200 bg-white py-10 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-900">
                <Scale className="h-4 w-4" aria-hidden />
              </span>
              <span className="text-sm font-semibold">LegalFlow</span>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              Practice management for Kenyan law firms — matters, documents, billing and clients in one calm workspace.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold">Product</p>
            <ul className="mt-3 space-y-2 text-sm text-zinc-600 dark:text-zinc-400">
              {navItems.map((item) => (
                <li key={item.id}>
                  {item.href ? (
                    <Link to={item.href} className="hover:text-zinc-900 dark:hover:text-zinc-100">{item.label}</Link>
                  ) : (
                    <button type="button" onClick={() => scrollTo(item.id)} className="hover:text-zinc-900 dark:hover:text-zinc-100">{item.label}</button>
                  )}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold">Contact</p>
            <ul className="mt-3 space-y-2 text-sm text-zinc-600 dark:text-zinc-400">
              <li><a href="tel:0792618156" className="hover:text-zinc-900 dark:hover:text-zinc-100">0792 618 156</a></li>
              <li><a href="mailto:wrootmike@gmail.com" className="break-all hover:text-zinc-900 dark:hover:text-zinc-100">wrootmike@gmail.com</a></li>
              <li><Link to="/privacy" className="hover:text-zinc-900 dark:hover:text-zinc-100">Privacy</Link> • <Link to="/terms" className="hover:text-zinc-900 dark:hover:text-zinc-100">Terms</Link></li>
              <li><Link to="/accessibility" className="hover:text-zinc-900 dark:hover:text-zinc-100">Accessibility</Link></li>
            </ul>
          </div>
        </div>
        <div className="mx-auto mt-8 flex max-w-6xl flex-col gap-2 border-t border-zinc-200 px-6 pt-6 text-xs text-zinc-500 dark:border-zinc-800 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} LegalFlow</p>
          <p>KES billing • M-Pesa & cards via Paystack • E-signatures</p>
        </div>
      </footer>

      <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-zinc-200 bg-white/95 p-3 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95 md:hidden">
        <a href="tel:0792618156" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800" aria-label="Call">
          <Phone className="h-4 w-4" aria-hidden />
        </a>
        <PrimaryCta className="flex-1" />
        <DashboardCta className="flex-1" />
      </div>
      <div className="h-14 md:hidden" aria-hidden />
    </div>
  );
}
