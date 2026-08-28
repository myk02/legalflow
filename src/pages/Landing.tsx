import { SignInButton, SignedIn, SignedOut } from "@clerk/clerk-react";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Helmet } from "react-helmet-async";
import {
  ArrowRight,
  Banknote,
  BarChart3,
  Briefcase,
  Building2,
  CalendarDays,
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
  Star,
  Sun,
  UserPlus,
  Users,
  X,
  Zap,
  Calendar,
  CheckCircle,
} from "lucide-react";
import * as Accordion from "@radix-ui/react-accordion";
import { useTheme } from "@/components/theme-provider";
import { cn } from "@/lib/utils";

/* ---------------------------------- data --------------------------------- */

const navItems = [
  { label: "Features", id: "features" },
  { label: "Why LegalFlow", id: "why" },
  { label: "How it works", id: "workflow" },
  { label: "Pricing", id: "pricing" },
  { label: "Blog", id: "blog", href: "/blog" },
  { label: "FAQ", id: "faq" },
];

const integrations = ["M-Pesa", "Paystack", "E-signatures"];

const comparison = [
  {
    before: "Client details buried in WhatsApp threads and notebooks",
    after: "Every client and matter in one searchable workspace",
  },
  {
    before: "Court dates tracked by memory and sticky notes",
    after: "Deadlines and hearings on one calendar, with reminders",
  },
  {
    before: "Invoices drafted by hand, chased by phone",
    after: "Invoices in KES from templates, tracked to payment",
  },
  {
    before: "Files scattered across downloads and email attachments",
    after: "Documents templated, versioned, and e-signed in place",
  },
];

const features = [
  { icon: Users, title: "Intake & CRM", line: "Leads become clients, tracked." },
  { icon: Gavel, title: "Matters", line: "Every case, one workspace." },
  { icon: Clock, title: "Time & billing", line: "Log hours. Invoice in KES." },
  { icon: FileText, title: "Documents & e-sign", line: "Templates to signatures." },
  { icon: MessageSquare, title: "Client portal", line: "Clients see progress live." },
  { icon: BarChart3, title: "Reports", line: "Know your numbers." },
];

const workflowSteps = [
  { icon: Building2, title: "Configure your firm", line: "Profile, users, practice areas." },
  { icon: Briefcase, title: "Open matters", line: "Clients, tasks, files, context." },
  { icon: CalendarDays, title: "Run the calendar", line: "Deadlines and hearings, reminded." },
  { icon: Banknote, title: "Bill & collect", line: "Invoices out. Payments in." },
];

const securityItems = [
  { icon: Lock, title: "Role-based access", line: "Data only for those who need it." },
  { icon: ShieldCheck, title: "Secure by default", line: "Encrypted transport. Audit trail." },
  { icon: Scale, title: "Built for Kenya", line: "KES billing. Local workflows." },
];

const pricingPlan = {
  name: "LegalFlow Pro",
  description: "Everything a Kenyan law firm needs to run efficiently.",
  monthly: { price: "KES 1,500", period: "/month" },
  annual: { price: "KES 12,000", period: "/year (KES 1,000/mo)" },
  features: [
    "Unlimited matters & clients",
    "Time tracking & invoicing",
    "Document management & templates",
    "Client portal access",
    "Team collaboration tools",
    "AI-powered email drafting",
    "Automatic conflict checks at intake",
    "Priority support",
    "Easy data export",
    "14-day free trial included",
  ],
};

const faqs = [
  {
    question: "Who is LegalFlow for?",
    answer:
      "Solo lawyers and small to mid-sized firms in Kenya that want intake, matters, documents, billing, payments, and client communication in one system.",
  },
  {
    question: "Can we try it before subscribing?",
    answer: "Yes. Start a trial, explore the workspace, and decide whether it fits how your firm operates.",
  },
  {
    question: "Will it replace our spreadsheets and email threads?",
    answer:
      "That's the idea. Client records, matter status, tasks, deadlines, documents, and billing stop living in disconnected tools.",
  },
  {
    question: "Does the whole team use one workspace?",
    answer: "Yes. Multiple users collaborate with assigned work, shared matter visibility, and firm-level settings.",
  },
  {
    question: "How do we get help with setup?",
    answer: "Email or call using the contact details in the footer for onboarding, migration, or billing questions.",
  },
];

/* ------------------------------- primitives ------------------------------ */

function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, delay, ease: [0.21, 0.47, 0.32, 0.98] }}
    >
      {children}
    </motion.div>
  );
}

function HeroStagger({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay, ease: [0.21, 0.47, 0.32, 0.98] }}
    >
      {children}
    </motion.div>
  );
}

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent/10 px-3 py-1 text-xs font-medium text-accent">
      <span className="relative flex h-1.5 w-1.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
      </span>
      {children}
    </span>
  );
}

function SectionHead({
  eyebrow,
  title,
  sub,
  align = "center",
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  sub?: string;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <Reveal className={cn("mb-12 max-w-2xl", align === "center" && "mx-auto text-center", className)}>
      {eyebrow && (
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-accent">{eyebrow}</p>
      )}
      <h2 className="text-balance font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
        {title}
      </h2>
      {sub && <p className="mt-3 leading-relaxed text-muted-foreground">{sub}</p>}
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
            "group inline-flex h-11 items-center justify-center gap-2 rounded-md bg-foreground px-5 text-sm font-medium text-background shadow-sm transition-all hover:bg-foreground/90 hover:shadow-md",
            className,
          )}
        >
          Start free trial
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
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
          "group inline-flex h-11 items-center justify-center gap-2 rounded-md bg-foreground px-5 text-sm font-medium text-background shadow-sm transition-all hover:bg-foreground/90 hover:shadow-md",
          className,
        )}
      >
        Open dashboard
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </button>
    </SignedIn>
  );
}

/* ------------------------------ illustration ----------------------------- */

const BARS = [42, 68, 50, 80, 58, 92, 74];

function MockupRow({
  tone,
  name,
  meta,
}: {
  tone: string;
  name: string;
  meta: string;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border/70 bg-background/60 px-3 py-2">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="h-6 w-6 shrink-0 rounded-md bg-muted" aria-hidden />
        <div className="min-w-0">
          <p className="truncate text-[11px] font-semibold leading-tight">{name}</p>
          <p className="text-[9px] leading-tight text-muted-foreground">{meta}</p>
        </div>
      </div>
      <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[8px] font-bold uppercase tracking-wide", tone)}>
        {meta.split(" · ")[1]}
      </span>
    </div>
  );
}

function AppMockup() {
  const reduce = useReducedMotion();
  const float = reduce ? {} : { y: [0, -6, 0] };

  return (
    <div className="relative">
      {/* glow */}
      <div
        className="absolute -inset-8 -z-10 rounded-full bg-accent/10 blur-3xl"
        aria-hidden
      />

      {/* window */}
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 24, rotateX: 4 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 0.7, ease: [0.21, 0.47, 0.32, 0.98] }}
        className="overflow-hidden rounded-xl border border-border bg-card shadow-2xl ring-1 ring-black/[0.03]"
      >
        {/* title bar */}
        <div className="flex items-center gap-2 border-b border-border bg-muted/50 px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" aria-hidden />
          <span className="h-2.5 w-2.5 rounded-full bg-yellow-400/80" aria-hidden />
          <span className="h-2.5 w-2.5 rounded-full bg-green-400/80" aria-hidden />
          <span className="mx-auto rounded-md bg-background px-3 py-0.5 text-[9px] font-medium text-muted-foreground">
            legalflow.app
          </span>
          <span className="w-10" aria-hidden />
        </div>

        <div className="flex">
          {/* sidebar rail */}
          <div className="flex w-11 flex-col items-center gap-1.5 border-r border-border py-3">
            {[Briefcase, Users, CalendarDays, FileText, BarChart3].map((Icon, i) => (
              <span
                key={i}
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-md",
                  i === 0 ? "bg-accent text-white" : "text-muted-foreground",
                )}
                aria-hidden
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
            ))}
          </div>

          {/* main panel */}
          <div className="min-w-0 flex-1 space-y-3 p-4">
            <div className="flex items-center justify-between">
              <p className="font-serif text-sm font-semibold">Good morning, Wanjiku</p>
              <span className="h-6 w-6 rounded-full bg-accent/20 ring-1 ring-accent/40" aria-hidden />
            </div>

            {/* stat chips */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { l: "Active matters", v: "24" },
                { l: "Unpaid", v: "KES 182k" },
                { l: "Hearings", v: "3 this week" },
              ].map((s) => (
                <div key={s.l} className="rounded-lg border border-border/70 bg-background/60 px-2.5 py-2">
                  <p className="truncate text-[8px] font-bold uppercase tracking-wider text-muted-foreground">{s.l}</p>
                  <p className="mt-0.5 truncate text-[13px] font-bold tabular-nums">{s.v}</p>
                </div>
              ))}
            </div>

            {/* chart */}
            <div className="rounded-lg border border-border/70 bg-background/60 p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Collections</p>
                <span className="rounded-full bg-accent/15 px-1.5 py-0.5 text-[8px] font-bold text-accent">+18%</span>
              </div>
              <div className="flex h-20 items-end gap-1.5">
                {BARS.map((h, i) => (
                  <motion.span
                    key={i}
                    className={cn(
                      "flex-1 rounded-sm",
                      i === BARS.length - 1 ? "bg-accent" : "bg-accent/35",
                    )}
                    initial={reduce ? false : { height: 0 }}
                    whileInView={{ height: `${h}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6, delay: 0.3 + i * 0.07, ease: "easeOut" }}
                    style={{ transformOrigin: "bottom" }}
                    aria-hidden
                  />
                ))}
              </div>
            </div>

            {/* matter rows */}
            <div className="space-y-1.5">
              <MockupRow name="Njoroge v. Apex Ltd" meta="Hearing · Fri · Hearing" tone="bg-amber-500/15 text-amber-600 dark:text-amber-400" />
              <MockupRow name="Invoice INV-0092" meta="Matter · Paid · Paid" tone="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" />
              <MockupRow name="Retainer Agreement" meta="Kamau · Sent · Sign" tone="bg-blue-500/15 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </div>
      </motion.div>

      {/* floating card: e-sign */}
      <motion.div
        animate={float}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -right-3 -top-5 hidden items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 py-2.5 shadow-xl sm:flex lg:-right-6"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-500" aria-hidden>
          <FileSignature className="h-3.5 w-3.5" />
        </span>
        <div>
          <p className="text-[10px] font-bold leading-tight">Engagement letter signed</p>
          <p className="text-[9px] leading-tight text-muted-foreground">Just now</p>
        </div>
        <CheckCircle className="h-3.5 w-3.5 text-emerald-500" aria-hidden />
      </motion.div>

      {/* floating card: new lead */}
      <motion.div
        animate={float}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1.2 }}
        className="absolute -bottom-5 -left-3 hidden items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 py-2.5 shadow-xl sm:flex lg:-left-6"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent/15 text-accent" aria-hidden>
          <UserPlus className="h-3.5 w-3.5" />
        </span>
        <div>
          <p className="text-[10px] font-bold leading-tight">New lead — Intake</p>
          <p className="text-[9px] leading-tight text-muted-foreground">Personal injury · Nairobi</p>
        </div>
        <span className="relative flex h-2 w-2" aria-hidden>
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
        </span>
      </motion.div>
    </div>
  );
}

/* --------------------------------- page ---------------------------------- */

const Landing = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [annual, setAnnual] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Helmet>
        <title>LegalFlow — Practice Management for Kenyan Law Firms</title>
        <meta name="description" content="Intake, matters, billing, documents, and clients in one calm workspace. Built for Kenyan law firms." />
        <meta property="og:title" content="LegalFlow — Practice Management for Kenyan Law Firms" />
        <meta property="og:description" content="Intake, matters, documents, billing, and clients in one place. Built for Kenyan law firms." />
      </Helmet>

      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 border-b transition-colors",
          scrolled
            ? "border-border bg-background/90 backdrop-blur-md"
            : "border-transparent bg-background",
        )}
      >
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6 xl:max-w-7xl 2xl:max-w-[90rem]">
          <button
            type="button"
            onClick={() => scrollTo("top")}
            className="flex items-center gap-2.5"
            aria-label="LegalFlow home"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-foreground text-background">
              <Scale className="h-4 w-4" aria-hidden />
            </span>
            <span className="text-[15px] font-semibold tracking-tight">LegalFlow</span>
          </button>

          <nav className="hidden items-center gap-7 md:flex" aria-label="Main">
            {navItems.map((item) =>
              item.href ? (
                <Link
                  key={item.id}
                  to={item.href}
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  {item.label}
                </Link>
              ) : (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollTo(item.id)}
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  {item.label}
                </button>
              ),
            )}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label={theme === "dark" ? "Light mode" : "Dark mode"}
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <div className="hidden items-center gap-2 sm:flex">
              <SignedOut>
                <SignInButton mode="modal">
                  <button
                    type="button"
                    className="h-9 rounded-md px-3 text-sm text-muted-foreground hover:text-foreground"
                  >
                    Sign in
                  </button>
                </SignInButton>
              </SignedOut>
              <PrimaryCta />
              <DashboardCta />
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted md:hidden"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              className="overflow-hidden border-t border-border bg-background px-6 py-4 md:hidden"
            >
              <nav className="flex flex-col gap-1">
                {navItems.map((item) =>
                  item.href ? (
                    <Link
                      key={item.id}
                      to={item.href}
                      className="rounded-md px-2 py-2.5 text-left text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => scrollTo(item.id)}
                      className="rounded-md px-2 py-2.5 text-left text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      {item.label}
                    </button>
                  ),
                )}
              </nav>
              <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
                <SignedOut>
                  <SignInButton mode="modal">
                    <button
                      type="button"
                      className="h-11 w-full rounded-md border border-border text-sm font-medium"
                    >
                      Sign in
                    </button>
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
        {/* ------------------------------- hero ------------------------------ */}
        <section className="relative overflow-hidden border-b border-border pb-20 pt-32 lg:pb-28 lg:pt-40">
          {/* ambient background */}
          <div
            className="pointer-events-none absolute inset-0 -z-10"
            aria-hidden
          >
            <div className="absolute left-1/2 top-[-12rem] h-[28rem] w-[42rem] -translate-x-1/2 rounded-full bg-accent/[0.07] blur-3xl" />
            <div className="absolute inset-0 bg-[linear-gradient(to_right,hsl(var(--border))_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border))_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_55%,transparent_100%)] opacity-40" />
          </div>

          <div className="mx-auto grid max-w-6xl items-center gap-14 px-6 lg:grid-cols-[1.02fr_1fr] lg:gap-12 xl:max-w-7xl 2xl:max-w-[90rem]">
            <div>
              <HeroStagger delay={0}>
                <Eyebrow>Practice management for Kenyan law firms</Eyebrow>
              </HeroStagger>

              <HeroStagger delay={0.08}>
                <h1 className="mb-5 mt-5 font-serif text-[2.6rem] font-semibold leading-[1.05] tracking-tight text-balance sm:text-6xl lg:text-[4rem]">
                  Less admin.
                  <br />
                  <em className="italic text-accent">More law.</em>
                </h1>
              </HeroStagger>

              <HeroStagger delay={0.16}>
                <p className="mb-8 max-w-md text-lg leading-relaxed text-muted-foreground">
                  Intake, matters, billing, documents, and clients — one calm workspace.
                </p>
              </HeroStagger>

              <HeroStagger delay={0.24}>
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <PrimaryCta />
                  <DashboardCta />
                  <button
                    type="button"
                    onClick={() => navigate("/demo")}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-border px-5 text-sm font-medium transition-colors hover:bg-muted"
                  >
                    <Calendar className="h-4 w-4" aria-hidden />
                    Schedule demo
                  </button>
                </div>
              </HeroStagger>

              <HeroStagger delay={0.32}>
                <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
                  {["Free trial", "No credit card", "Team-ready"].map((t) => (
                    <li key={t} className="flex items-center gap-1.5">
                      <CheckCircle className="h-3.5 w-3.5 text-accent" aria-hidden /> {t}
                    </li>
                  ))}
                </ul>
              </HeroStagger>
            </div>

            <AppMockup />
          </div>

          <Reveal delay={0.35}>
            <div className="mt-16 flex flex-col items-center gap-4 border-t border-border pt-8 lg:flex-row lg:justify-between">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Connects with the tools you already use
              </p>
              <ul className="flex flex-wrap items-center justify-center gap-x-7 gap-y-2">
                {integrations.map((name) => (
                  <li key={name} className="text-sm font-medium text-muted-foreground/80">
                    {name}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </section>

        {/* ----------------------------- features ---------------------------- */}
        <section id="features" className="py-20 lg:py-24">
          <div className="mx-auto max-w-6xl px-6 xl:max-w-7xl 2xl:max-w-[90rem]">
            <SectionHead
              align="left"
              eyebrow="Everything in one place"
              title="Run the whole firm without leaving it"
            />

            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature, i) => (
                <Reveal key={feature.title} delay={(i % 3) * 0.07}>
                  <li className="group relative h-full border border-border bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-lg hover:shadow-accent/5">
                    <span
                      className="absolute right-4 top-4 font-mono text-[11px] font-medium tabular-nums text-muted-foreground/50 transition-colors group-hover:text-accent"
                      aria-hidden
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="mb-4 flex h-10 w-10 items-center justify-center border border-accent/20 bg-accent/10 text-accent transition-colors group-hover:bg-accent group-hover:text-white">
                      <feature.icon className="h-5 w-5" aria-hidden />
                    </span>
                    <h3 className="mb-1 pr-8 text-base font-semibold">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground">{feature.line}</p>
                  </li>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>

        {/* ------------------------------- why ------------------------------- */}
        <section id="why" className="border-y border-border bg-muted/30 py-20 lg:py-24">
          <div className="mx-auto max-w-6xl px-6 xl:max-w-7xl 2xl:max-w-[90rem]">
            <SectionHead
              eyebrow="Why LegalFlow"
              title="Same practice. Two very different days."
              sub="Most firms don't lack effort — they lose it between tools. Here's the swap."
            />

            <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
              <Reveal className="h-full">
                <div className="h-full border border-border bg-card p-6 md:p-7">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Running on spreadsheets & threads
                  </p>
                  <ul className="mt-6 space-y-4">
                    {comparison.map((row) => (
                      <li key={row.before} className="flex items-start gap-3 text-sm leading-relaxed">
                        <Minus className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/50" aria-hidden />
                        <span className="text-muted-foreground">{row.before}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>

              <Reveal delay={0.08} className="h-full">
                <div className="relative h-full border-2 border-accent/40 bg-card p-6 shadow-lg shadow-accent/5 md:p-7">
                  <span className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
                    With LegalFlow
                  </span>
                  <ul className="mt-6 space-y-4 md:mt-8">
                    {comparison.map((row) => (
                      <li key={row.after} className="flex items-start gap-3 text-sm leading-relaxed">
                        <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
                        <span className="font-medium">{row.after}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ----------------------------- workflow ---------------------------- */}
        <section id="workflow" className="py-20 lg:py-24">
          <div className="mx-auto max-w-6xl px-6 xl:max-w-7xl 2xl:max-w-[90rem]">
            <SectionHead
              eyebrow="How it works"
              title="From intake to payment"
            />
            <ol className="grid gap-10 sm:grid-cols-2 md:grid-cols-4 md:gap-4">
              {workflowSteps.map((step, index) => (
                <Reveal key={step.title} delay={index * 0.08}>
                  <li className="relative">
                    {index < workflowSteps.length - 1 && (
                      <span
                        className="absolute left-5 top-5 hidden h-px w-[calc(100%-1rem)] bg-gradient-to-r from-accent/50 to-transparent md:block"
                        aria-hidden
                      />
                    )}
                    <span className="relative z-10 mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-accent font-serif text-sm font-bold text-white shadow-md shadow-accent/25">
                      {index + 1}
                    </span>
                    <h3 className="mb-1 text-base font-semibold">{step.title}</h3>
                    <p className="text-sm text-muted-foreground">{step.line}</p>
                  </li>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        {/* ----------------------------- pricing ----------------------------- */}
        <section id="pricing" className="border-y border-border bg-muted/30 py-16 lg:py-20">
          <div className="mx-auto max-w-6xl px-6 xl:max-w-7xl 2xl:max-w-[90rem]">
            <SectionHead
              eyebrow="Simple pricing"
              title="One plan. Everything included."
              sub="No tiers, no hidden fees, no surprises. Just one complete plan for your firm."
            />

            <Reveal delay={0.05} className="mx-auto max-w-lg">
              <div className="relative rounded-xl border-2 border-accent/30 bg-card shadow-lg">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
                    <Star className="h-3 w-3" aria-hidden />
                    Most popular
                  </span>
                </div>
                <div className="border-b border-border bg-accent/5 px-6 py-5">
                  <div className="flex items-center gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10">
                      <Zap className="h-5 w-5 text-accent" aria-hidden />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold">{pricingPlan.name}</h3>
                      <p className="text-sm text-muted-foreground">{pricingPlan.description}</p>
                    </div>
                  </div>
                </div>

                <div className="p-6">
                  <div className="mb-4 grid grid-cols-2 gap-2 rounded-lg border border-border bg-muted/40 p-1">
                    <button
                      type="button"
                      onClick={() => setAnnual(false)}
                      className={cn(
                        "rounded-md px-3 py-2 text-sm font-medium transition-colors",
                        !annual ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      Monthly
                    </button>
                    <button
                      type="button"
                      onClick={() => setAnnual(true)}
                      className={cn(
                        "rounded-md px-3 py-2 text-sm font-medium transition-colors",
                        annual ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      Annual
                      <span className="ml-1.5 rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-600">
                        Save 33%
                      </span>
                    </button>
                  </div>

                  <div className="mb-4 flex items-end gap-2">
                    <span className="text-4xl font-bold tracking-tight">
                      {annual ? pricingPlan.annual.price : pricingPlan.monthly.price}
                    </span>
                    <span className="mb-1 text-sm text-muted-foreground">
                      {annual ? pricingPlan.annual.period : pricingPlan.monthly.period}
                    </span>
                  </div>
                  <p className="mb-6 text-sm text-muted-foreground">
                    VAT inclusive &bull; Pay via M-Pesa or card &bull; Cancel anytime
                  </p>

                  <ul className="mb-6 space-y-2">
                    {pricingPlan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5 text-sm">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <SignedOut>
                    <SignInButton mode="modal">
                      <button
                        type="button"
                        className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-foreground px-5 text-sm font-medium text-background transition-colors hover:bg-foreground/90"
                      >
                        Start your free trial
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                      </button>
                    </SignInButton>
                  </SignedOut>
                  <SignedIn>
                    <button
                      type="button"
                      onClick={() => navigate("/subscribe")}
                      className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-foreground px-5 text-sm font-medium text-background transition-colors hover:bg-foreground/90"
                    >
                      Subscribe now
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </button>
                  </SignedIn>

                  <p className="mt-3 text-center text-xs text-muted-foreground">
                    No credit card required. Start your 14-day free trial.
                  </p>
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="mx-auto mt-8 flex max-w-lg flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <CheckCircle className="h-4 w-4 text-accent" aria-hidden />
                  Secure payments via Paystack
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle className="h-4 w-4 text-accent" aria-hidden />
                  7-day money-back guarantee
                </span>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ----------------------------- security ---------------------------- */}
        <section id="security" className="border-y border-border bg-muted/30 py-16 lg:py-20">
          <div className="mx-auto max-w-6xl px-6 xl:max-w-7xl 2xl:max-w-[90rem]">
            <SectionHead
              align="left"
              className="mb-10"
              eyebrow="Security"
              title="Client data, guarded"
              sub="The same care you apply in practice, applied in software."
            />
            <ul className="grid gap-4 sm:grid-cols-3">
              {securityItems.map((item, i) => (
                <Reveal key={item.title} delay={i * 0.07}>
                  <li className="flex h-full items-start gap-3.5 border border-border bg-card p-5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent" aria-hidden>
                      <item.icon className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold">{item.title}</h3>
                      <p className="mt-0.5 text-sm text-muted-foreground">{item.line}</p>
                    </div>
                  </li>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>

        {/* ------------------------------- CTA ------------------------------- */}
        <section className="relative overflow-hidden bg-foreground py-16 text-background lg:py-20">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                "radial-gradient(circle at 20% 50%, #fff 0%, transparent 45%), radial-gradient(circle at 80% 50%, #fff 0%, transparent 45%)",
            }}
            aria-hidden
          />
          <div className="relative mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-6 lg:flex-row lg:items-center xl:max-w-7xl 2xl:max-w-[90rem]">
            <Reveal>
              <h2 className="mb-2 font-serif text-2xl font-semibold tracking-tight sm:text-3xl">
                Ready when your firm is
              </h2>
              <p className="text-base text-background/70">Start free. No credit card required.</p>
            </Reveal>
            <Reveal delay={0.1}>
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                <SignedOut>
                  <SignInButton mode="modal">
                    <button
                      type="button"
                      className="group inline-flex h-11 items-center justify-center gap-2 rounded-md bg-background px-5 text-sm font-medium text-foreground hover:bg-background/90"
                    >
                      Start free trial
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </button>
                  </SignInButton>
                </SignedOut>
                <DashboardCta className="bg-background text-foreground hover:bg-background/90" />
                <button
                  type="button"
                  onClick={() => navigate("/demo")}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-background/25 px-5 text-sm font-medium hover:bg-background/10"
                >
                  <Calendar className="h-4 w-4" aria-hidden />
                  Schedule demo
                </button>
                <a
                  href="tel:0792618156"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-background/25 px-5 text-sm font-medium hover:bg-background/10"
                >
                  <Phone className="h-4 w-4" aria-hidden />
                  0792 618 156
                </a>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ------------------------------- faq ------------------------------- */}
        <section id="faq" className="py-20 lg:py-24">
          <div className="mx-auto max-w-2xl px-6">
            <SectionHead
              className="mb-10"
              eyebrow="Questions"
              title="Frequently asked questions"
            />
            <Reveal delay={0.05}>
              <Accordion.Root type="single" collapsible className="space-y-2.5">
                {faqs.map((faq, index) => (
                  <Accordion.Item
                    key={faq.question}
                    value={`faq-${index}`}
                    className="overflow-hidden border border-border bg-card transition-colors hover:border-accent/40"
                  >
                    <Accordion.Header>
                      <Accordion.Trigger className="flex w-full items-center justify-between gap-2 px-5 py-4 text-left text-sm font-medium transition-colors [&[data-state=open]>svg]:rotate-180 [&[data-state=open]]:text-accent">
                        {faq.question}
                        <ChevronDown
                          className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200"
                          aria-hidden
                        />
                      </Accordion.Trigger>
                    </Accordion.Header>
                    <Accordion.Content className="overflow-hidden px-5 pb-4 text-sm leading-relaxed text-muted-foreground data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
                      <div className="border-t border-border pt-4">{faq.answer}</div>
                    </Accordion.Content>
                  </Accordion.Item>
                ))}
              </Accordion.Root>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-12">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 sm:grid-cols-2 lg:grid-cols-4 xl:max-w-7xl 2xl:max-w-[90rem]">
          <div className="lg:col-span-2">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-foreground text-background">
                <Scale className="h-4 w-4" aria-hidden />
              </span>
              <span className="text-sm font-semibold">LegalFlow</span>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              Practice management for Kenyan law firms — matters, documents, billing, payments, and
              clients in one place.
            </p>
          </div>
          <div>
            <p className="mb-4 text-sm font-semibold">Product</p>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {navItems.map((item) => (
                <li key={item.id}>
                  {item.href ? (
                    <Link to={item.href} className="transition-colors hover:text-foreground">
                      {item.label}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => scrollTo(item.id)}
                      className="transition-colors hover:text-foreground"
                    >
                      {item.label}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-4 text-sm font-semibold">Contact</p>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <a href="tel:0792618156" className="transition-colors hover:text-foreground">
                  0792 618 156
                </a>
              </li>
              <li>
                <a href="mailto:wrootmike@gmail.com" className="break-all transition-colors hover:text-foreground">
                  wrootmike@gmail.com
                </a>
              </li>
              <li>
                <Link to="/privacy" className="transition-colors hover:text-foreground">
                  Privacy policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="transition-colors hover:text-foreground">
                  Terms of service
                </Link>
              </li>
              <li>
                <Link to="/accessibility" className="transition-colors hover:text-foreground">
                  Accessibility
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="mx-auto mt-10 flex max-w-6xl flex-col gap-2 border-t border-border px-6 pt-8 text-xs text-muted-foreground sm:flex-row sm:justify-between xl:max-w-7xl 2xl:max-w-[90rem]">
          <p>&copy; {new Date().getFullYear()} LegalFlow</p>
          <p>All rights reserved.</p>
        </div>
      </footer>

      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-2 border-t border-border bg-background/95 backdrop-blur-sm px-4 py-3 md:hidden safe-area-bottom">
        <a
          href="tel:0792618156"
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-md border border-border px-3 text-sm font-medium hover:bg-muted"
          aria-label="Call 0792 618 156"
        >
          <Phone className="h-4 w-4" aria-hidden />
        </a>
        <PrimaryCta className="flex-1" />
        <DashboardCta className="flex-1" />
      </div>
      <div className="h-[4.25rem] md:hidden" aria-hidden />
    </div>
  );
};

export default Landing;
