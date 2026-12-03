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

const navItems: { label: string; id: string }[] = [
  { label: "Features", id: "features" },
  { label: "Why LegalFlow", id: "why" },
  { label: "How it works", id: "workflow" },
  { label: "Pricing", id: "pricing" },
  { label: "FAQ", id: "faq" },
];

const features = [
  { icon: Users, title: "Intake & CRM", desc: "Leads, conflicts, follow-ups. No spreadsheets." },
  { icon: Gavel, title: "Matters", desc: "Parties, tasks, deadlines, files. One place." },
  { icon: Clock, title: "Time & billing", desc: "Log time. Invoice in KES. Collect via M-Pesa or card." },
  { icon: FileText, title: "Documents & e-sign", desc: "Templates to signed drafts. Versioned, audited." },
  { icon: MessageSquare, title: "Client portal", desc: "Clients track progress and sign. Fewer calls." },
  { icon: BarChart3, title: "Reports", desc: "Work, collections, realisation. Clear numbers." },
];

const comparison = [
  { before: "Client details lost in chats and notebooks", after: "Every client and matter, searchable" },
  { before: "Court dates on memory and sticky notes", after: "One calendar with reminders" },
  { before: "Invoices by hand, chased by phone", after: "KES invoices, tracked to payment" },
  { before: "Files scattered across email", after: "Templated, versioned, e-signed" },
];

const workflowSteps = [
  { n: "01", title: "Set up", desc: "Profile, areas, users. Minutes." },
  { n: "02", title: "Open matters", desc: "Client, matter, context. Done." },
  { n: "03", title: "Run calendar", desc: "Deadlines and hearings, reminded." },
  { n: "04", title: "Bill & collect", desc: "Invoice. Paid via M-Pesa or card." },
];

const securityItems = [
  { icon: Lock, title: "Role-based access", desc: "See only what you need." },
  { icon: ShieldCheck, title: "Encrypted & audited", desc: "Encrypted. Every action logged." },
  { icon: Scale, title: "Built for Kenya", desc: "KES-native. KRA-friendly." },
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
  { q: "Who is it for?", a: "Solo and small to mid-sized Kenyan firms. One system for intake, matters, billing, and clients." },
  { q: "Can we try first?", a: "Yes. 14-day trial, full access. No card." },
  { q: "Does it replace spreadsheets?", a: "Yes. Records, tasks, deadlines, documents, and billing in one workspace." },
  { q: "One workspace for the team?", a: "Yes. Invite colleagues, assign work, control access by role." },
  { q: "How do we pay?", a: "Paystack in KES — M-Pesa, Visa, Mastercard. VAT-inclusive." },
];

/* ------------------------------- primitives ------------------------------ */

function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function Kicker({ children }: { children: ReactNode }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <span className="h-px w-8 bg-accent/50" aria-hidden />
      <span className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">{children}</span>
    </div>
  );
}

function SectionHead({ kicker, title, desc, align = "left" }: { kicker?: string; title: string; desc?: string; align?: "left" | "center" }) {
  return (
    <Reveal className={cn("max-w-2xl", align === "center" && "mx-auto text-center")}>
      {kicker && <div className={cn(align === "center" && "flex justify-center")}><Kicker>{kicker}</Kicker></div>}
      <h2 className="font-display text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">{title}</h2>
      {desc && <p className="mt-3 text-base leading-relaxed text-muted-foreground">{desc}</p>}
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
            "inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-accent-foreground shadow-gold transition-all duration-200 hover:bg-accent-light hover:shadow-gold-hover",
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
          "inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-soft transition-all duration-200 hover:bg-primary/90",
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
    <div className="landing-scope min-h-screen bg-background text-foreground antialiased">
      <Helmet>
        <title>LegalFlow — Practice Management for Kenyan Law Firms</title>
        <meta name="description" content="Intake, matters, billing, documents and clients in one calm workspace. Built for Kenyan law firms. M-Pesa & Paystack in KES." />
      </Helmet>

      {/* header */}
      <header
        className={cn(
          "sticky top-0 z-50 border-b backdrop-blur-xl transition-colors duration-300",
          scrolled
            ? "border-border bg-background/80 shadow-soft"
            : "border-transparent bg-background/40"
        )}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-6">
          <button onClick={() => scrollTo("top")} className="flex items-center gap-2.5" aria-label="Home">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-[#b8872a] shadow-gold">
              <Scale className="h-4 w-4 text-white" aria-hidden />
            </span>
            <span className="text-[15px] font-semibold tracking-tight">LegalFlow</span>
            <span className="hidden rounded-full border border-border px-2 py-0.5 text-[10px] font-semibold tracking-widest text-muted-foreground sm:inline">KENYA</span>
          </button>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollTo(item.id)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <div className="hidden items-center gap-2 sm:flex">
              <SignedOut>
                <SignInButton mode="modal">
                  <button type="button" className="h-9 rounded-xl px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">Sign in</button>
                </SignInButton>
              </SignedOut>
              <PrimaryCta />
              <DashboardCta />
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-foreground md:hidden"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              aria-controls="landing-mobile-menu"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              id="landing-mobile-menu"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="border-t border-border bg-background px-5 py-4 md:hidden"
            >
              <nav className="flex flex-col gap-1">
                {navItems.map((item) => (
                  <button key={item.id} type="button" onClick={() => scrollTo(item.id)} className="rounded-lg px-3 py-2 text-left text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground">{item.label}</button>
                ))}
              </nav>
              <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
                <SignedOut>
                  <SignInButton mode="modal">
                    <button type="button" className="h-10 w-full rounded-xl border border-border text-sm font-medium">Sign in</button>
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
        <section className="relative overflow-hidden border-b border-border">
          <div className="pointer-events-none absolute inset-0 bg-grid-fade [background-size:40px_40px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" aria-hidden />
          <div className="pointer-events-none absolute -right-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-accent/10 blur-3xl" aria-hidden />
          <div className="relative mx-auto grid max-w-6xl gap-12 px-5 pb-14 pt-14 sm:px-6 md:pb-20 md:pt-20 lg:grid-cols-2 lg:items-center lg:gap-14">
            <div className="flex flex-col justify-center">
              <Kicker>Practice management for Kenyan law firms</Kicker>
              <h1 className="font-display text-4xl font-semibold leading-[1.04] tracking-tight text-foreground sm:text-5xl lg:text-[3.6rem]">
                Less admin.
                <br />
                <span className="bg-gradient-to-r from-accent to-[#e3c477] bg-clip-text italic text-transparent">More law.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground">
                Intake to receipt in one calm workspace. No spreadsheet spiral, no missed court dates, no chasing invoices by phone.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <PrimaryCta />
                <DashboardCta />
                <Link to="/pricing" className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-semibold text-foreground transition-colors hover:bg-muted">
                  See pricing <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>

              <p className="mt-3 text-xs text-muted-foreground">14-day trial • No card required • Cancel anytime</p>

              <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-border/70 pt-6 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-accent" aria-hidden /> Kenya DPA 2019 aware</span>
                <span className="h-3 w-px bg-border" aria-hidden />
                <span>Encrypted</span>
                <span className="h-3 w-px bg-border" aria-hidden />
                <span>Audit trail</span>
              </div>
            </div>

            <div className="relative">
              <div className="pointer-events-none absolute -inset-4 rounded-[2rem] bg-gradient-to-tr from-accent/20 via-transparent to-accent/10 blur-2xl" aria-hidden />
              <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-elevated">
                <div className="flex items-center gap-1.5 border-b border-border/60 bg-muted/40 px-4 py-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-danger/60" aria-hidden />
                  <span className="h-2.5 w-2.5 rounded-full bg-warning/60" aria-hidden />
                  <span className="h-2.5 w-2.5 rounded-full bg-success/60" aria-hidden />
                  <span className="ml-2 rounded-md bg-background/70 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">legalflow.app/dashboard</span>
                </div>
                <img
                  src="/hero.png"
                  alt="LegalFlow workspace on laptop and phone — matters, billing and documents in one view"
                  className="h-auto w-full object-cover"
                  loading="eager"
                />
              </div>
              <div className="absolute -left-3 bottom-6 hidden items-center gap-2.5 rounded-xl border border-border bg-card/95 px-3.5 py-2.5 shadow-card-hover backdrop-blur sm:flex">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-success/12 text-success"><BarChart3 className="h-4 w-4" /></span>
                <span>
                  <span className="block text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Collections</span>
                  <span className="block text-sm font-semibold text-foreground">+18% this month</span>
                </span>
              </div>
              <div className="absolute -right-2 top-8 hidden items-center gap-2.5 rounded-xl border border-border bg-card/95 px-3.5 py-2.5 shadow-card-hover backdrop-blur sm:flex">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/12 text-accent"><Gavel className="h-4 w-4" /></span>
                <span>
                  <span className="block text-[10px] font-medium uppercase tracking-wide text-muted-foreground">This week</span>
                  <span className="block text-sm font-semibold text-foreground">3 hearings</span>
                </span>
              </div>
            </div>
          </div>

          {/* integrations strip */}
          <div className="relative border-t border-border bg-card/50">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-5 sm:px-6 md:flex-row">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Payments & signatures</p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-foreground"><MpesaLogo size="sm" /> M-Pesa</span>
                <span className="h-4 w-px bg-border" aria-hidden />
                <span className="text-xs font-medium text-foreground">Paystack</span>
                <span className="h-4 w-px bg-border" aria-hidden />
                <CardBrandLogos size="sm" />
                <span className="h-4 w-px bg-border" aria-hidden />
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground"><FileSignature className="h-3.5 w-3.5" /> E-sign</span>
              </div>
              <p className="text-xs text-muted-foreground">KES • Secure checkout • KRA-friendly</p>
            </div>
          </div>
        </section>

        {/* features */}
        <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16 sm:px-6 lg:py-20">
          <SectionHead kicker="Platform" title="Run the firm without leaving it" desc="Six workspaces. One shared record. No double entry." />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f, i) => (
              <Reveal key={f.title} delay={i * 0.04}>
                <div className="group h-full rounded-2xl border border-border bg-card p-6 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-accent/25 hover:shadow-card-hover">
                  <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-accent/15 bg-accent/10 text-accent transition-transform duration-300 group-hover:scale-105">
                    <f.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <h3 className="text-[15px] font-semibold text-foreground">{f.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* why */}
        <section id="why" className="scroll-mt-20 border-y border-border bg-card/40 py-16 lg:py-20">
          <div className="mx-auto max-w-6xl px-5 sm:px-6">
            <SectionHead kicker="Why LegalFlow" title="Two ways to run the same day" desc="Same effort. Fewer gaps." />
            <div className="mt-10 grid gap-6 lg:grid-cols-2">
              <Reveal>
                <div className="h-full rounded-2xl border border-border bg-background p-6">
                  <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Without LegalFlow</p>
                  <ul className="mt-4 space-y-3">
                    {comparison.map((r) => (
                      <li key={r.before} className="flex gap-3 rounded-xl border border-border bg-card px-3.5 py-3 text-sm leading-relaxed">
                        <Minus className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/60" aria-hidden />
                        <span className="text-muted-foreground">{r.before}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
              <Reveal delay={0.08}>
                <div className="h-full rounded-2xl border border-accent/25 bg-accent/[0.06] p-6">
                  <p className="text-xs font-semibold uppercase tracking-widest text-accent">With LegalFlow</p>
                  <ul className="mt-4 space-y-3">
                    {comparison.map((r) => (
                      <li key={r.after} className="flex gap-3 rounded-xl border border-border bg-card px-3.5 py-3 text-sm leading-relaxed shadow-soft">
                        <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
                        <span className="font-medium text-foreground">{r.after}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* workflow */}
        <section id="workflow" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16 sm:px-6 lg:py-20">
          <SectionHead kicker="How it works" title="From intake to payment" desc="Start with one matter." />
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {workflowSteps.map((s, i) => (
              <Reveal key={s.n} delay={i * 0.05}>
                <li className="relative h-full rounded-2xl border border-border bg-card p-5 shadow-card">
                  <span className="font-display text-sm font-bold tracking-widest text-accent">{s.n}</span>
                  <h3 className="mt-2 text-[15px] font-semibold text-foreground">{s.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </section>

        {/* security */}
        <section className="border-y border-border bg-card/40 py-14">
          <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 sm:px-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-md">
              <h3 className="font-display text-xl font-semibold text-foreground">Client data, guarded</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Practice-grade care, in software.</p>
            </div>
            <div className="grid flex-1 gap-3 sm:grid-cols-3 lg:max-w-2xl">
              {securityItems.map((it) => (
                <div key={it.title} className="rounded-2xl border border-border bg-card p-4 shadow-soft">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10 text-accent"><it.icon className="h-4 w-4" aria-hidden /></span>
                  <p className="mt-2.5 text-sm font-semibold text-foreground">{it.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{it.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* pricing */}
        <section id="pricing" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16 sm:px-6 lg:py-20">
          <SectionHead kicker="Pricing" title="One plan. Everything included." desc="14-day trial. Then decide." align="center" />
          <div className="mx-auto mt-10 max-w-md">
            <Reveal>
              <div className="relative overflow-hidden rounded-2xl border border-accent/30 bg-card p-6 shadow-elevated">
                <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-accent/10 blur-2xl" aria-hidden />
                <div className="relative flex items-start justify-between gap-4">
                  <div className="flex gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-[#b8872a] text-white shadow-gold">
                      <Zap className="h-4 w-4" aria-hidden />
                    </span>
                    <div>
                      <h3 className="text-[15px] font-semibold text-foreground">{pricingPlan.name}</h3>
                      <p className="text-xs text-muted-foreground">For firms of 1–20 people</p>
                    </div>
                  </div>
                  <span className="rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 text-[11px] font-semibold text-accent">14-day trial</span>
                </div>

                <div role="group" aria-label="Billing frequency" className="relative mt-6 flex gap-1 rounded-xl border border-border bg-muted p-1">
                  <button
                    type="button"
                    aria-pressed={!annual}
                    onClick={() => setAnnual(false)}
                    className={cn("flex-1 rounded-lg py-1.5 text-sm font-medium transition-all", !annual ? "bg-card text-foreground shadow-soft" : "text-muted-foreground hover:text-foreground")}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    aria-pressed={annual}
                    onClick={() => setAnnual(true)}
                    className={cn("flex-1 rounded-lg py-1.5 text-sm font-medium transition-all", annual ? "bg-card text-foreground shadow-soft" : "text-muted-foreground hover:text-foreground")}
                  >
                    Annual
                  </button>
                </div>

                <div className="relative mt-6">
                  <span className="font-display text-4xl font-semibold tracking-tight text-foreground">{annual ? pricingPlan.annual.price : pricingPlan.monthly.price}</span>
                  <span className="ml-2 text-sm text-muted-foreground">{annual ? pricingPlan.annual.period : pricingPlan.monthly.period}</span>
                  {annual && <p className="mt-1 text-xs font-semibold text-success">{pricingPlan.save}</p>}
                  <p className="mt-1 text-xs text-muted-foreground">VAT inclusive • M-Pesa or card via Paystack • Cancel anytime</p>
                </div>

                <ul className="relative mt-6 space-y-2.5 border-t border-border/60 pt-6">
                  {pricingPlan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm text-foreground">
                      <Check className="h-4 w-4 shrink-0 text-success" aria-hidden />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>

                <div className="relative mt-6">
                  <PrimaryCta className="w-full" />
                  <DashboardCta className="w-full" />
                  <p className="mt-2 text-center text-xs text-muted-foreground">No card required for trial.</p>
                </div>
              </div>
            </Reveal>

            <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1"><CheckCircle className="h-3 w-3 text-success" /> Secure Paystack</span>
              <span>•</span>
              <span>7-day money-back</span>
              <span>•</span>
              <span>Cancel anytime</span>
            </div>
          </div>
        </section>

        {/* final CTA */}
        <section className="relative overflow-hidden border-y border-border bg-[#11151d] py-14 text-white">
          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-accent/25 blur-3xl" aria-hidden />
          <div className="pointer-events-none absolute -left-20 bottom-0 h-64 w-64 rounded-full bg-accent/10 blur-3xl" aria-hidden />
          <div className="relative mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-5 sm:px-6 md:flex-row md:items-center">
            <div>
              <h2 className="font-display text-2xl font-semibold sm:text-3xl">Ready when you are</h2>
              <p className="mt-1.5 text-sm text-zinc-400">Start free. Bring one matter.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <PrimaryCta />
              <DashboardCta className="bg-white !text-zinc-900 hover:!bg-zinc-100" />
              <Link to="/demo" className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/20 px-5 text-sm font-medium text-white transition-colors hover:bg-white/10">
                <Calendar className="h-4 w-4" aria-hidden /> Schedule demo
              </Link>
              <a href="tel:0792618156" className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/20 px-5 text-sm font-medium text-white transition-colors hover:bg-white/10">
                <Phone className="h-4 w-4" aria-hidden /> 0792 618 156
              </a>
            </div>
          </div>
        </section>

        {/* faq */}
        <section id="faq" className="mx-auto max-w-2xl scroll-mt-20 px-5 py-16 sm:px-6 lg:py-20">
          <SectionHead kicker="FAQ" title="Answers, plainly" align="center" />
          <Accordion.Root type="single" collapsible className="mt-8 space-y-2">
            {faqs.map((f, i) => (
              <Accordion.Item key={f.q} value={`faq-${i}`} className="overflow-hidden rounded-xl border border-border bg-card">
                <Accordion.Header>
                  <Accordion.Trigger className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left text-sm font-medium text-foreground transition-colors hover:bg-muted/50 [&[data-state=open]>svg]:rotate-180">
                    {f.q}
                    <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform" aria-hidden />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className="px-4 pb-3 pt-0 text-sm leading-relaxed text-muted-foreground data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
                  <div className="border-t border-border/60 pt-3">{f.a}</div>
                </Accordion.Content>
              </Accordion.Item>
            ))}
          </Accordion.Root>
        </section>
      </main>

      <footer className="border-t border-border bg-card/40 py-12">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-[#b8872a] shadow-gold">
                <Scale className="h-4 w-4 text-white" aria-hidden />
              </span>
              <span className="text-[15px] font-semibold text-foreground">LegalFlow</span>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Matters, documents, billing, clients. One workspace.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">Product</p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {navItems.map((item) => (
                <li key={item.id}>
                  <button type="button" onClick={() => scrollTo(item.id)} className="transition-colors hover:text-foreground">{item.label}</button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">Contact</p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li><a href="tel:0792618156" className="transition-colors hover:text-foreground">0792 618 156</a></li>
              <li><a href="mailto:wrootmike@gmail.com" className="break-all transition-colors hover:text-foreground">wrootmike@gmail.com</a></li>
              <li><Link to="/privacy" className="transition-colors hover:text-foreground">Privacy</Link> • <Link to="/terms" className="transition-colors hover:text-foreground">Terms</Link></li>
              <li><Link to="/accessibility" className="transition-colors hover:text-foreground">Accessibility</Link></li>
            </ul>
          </div>
        </div>
        <div className="mx-auto mt-8 flex max-w-6xl flex-col gap-2 border-t border-border px-5 pt-6 text-xs text-muted-foreground sm:flex-row sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} LegalFlow</p>
          <p>KES billing • M-Pesa & cards via Paystack • E-signatures</p>
        </div>
      </footer>

      <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-border bg-background/95 p-3 backdrop-blur md:hidden">
        <a href="tel:0792618156" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border" aria-label="Call">
          <Phone className="h-4 w-4" aria-hidden />
        </a>
        <PrimaryCta className="flex-1" />
        <DashboardCta className="flex-1" />
      </div>
      <div className="h-16 md:hidden" aria-hidden />
    </div>
  );
}
