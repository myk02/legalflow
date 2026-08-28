import { useState } from "react";
import type { ReactNode } from "react";
import { SignInButton, SignedOut, SignedIn } from "@clerk/clerk-react";
import { Link, useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Helmet } from "react-helmet-async";
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  Clock,
  Mail,
  Phone,
  Scale,
  ShieldCheck,
} from "lucide-react";

/* ---------------------------------- data --------------------------------- */

const DEMO_EMAIL = "wrootmike@gmail.com";

const agenda = [
  {
    title: "Walkthrough of your practice areas",
    detail: "We tailor the session to the conveyancing, litigation, or commercial work your firm actually handles.",
  },
  {
    title: "Setup & migration planning",
    detail: "How your existing clients, matters, and documents move across — and how long it takes.",
  },
  {
    title: "Pricing & team onboarding",
    detail: "Straight answers on cost, seats, billing cycles, and rollout for your team.",
  },
  {
    title: "Open Q&A",
    detail: "Ask anything. No scripts, no pressure — just the product.",
  },
];

const trustPoints = ["Free & no obligation", "30 minutes", "Tailored to your firm"];

const interests = [
  "Full walkthrough",
  "Matter management",
  "Billing & invoicing",
  "Client portal",
  "Documents & e-sign",
];

const inputClass =
  "w-full border border-input bg-background px-3 py-2.5 text-sm text-foreground transition-colors placeholder:text-muted-foreground/60 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:opacity-50";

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
      initial={reduce ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: [0.21, 0.47, 0.32, 0.98] }}
    >
      {children}
    </motion.div>
  );
}

function Field({
  id,
  label,
  required,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
        {required && <span className="ml-0.5 text-destructive">*</span>}
      </label>
      {children}
    </div>
  );
}

/* ---------------------------------- page --------------------------------- */

const Demo = () => {
  const navigate = useNavigate();
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const subject = encodeURIComponent("Demo Request — LegalFlow");
    const body = encodeURIComponent(
      [
        `Name: ${data.get("name")}`,
        `Email: ${data.get("email")}`,
        `Firm: ${data.get("firm")}`,
        `Phone: ${data.get("phone")}`,
        `Interested in: ${data.get("interest")}`,
        `Message: ${data.get("message")}`,
      ].join("\n"),
    );
    window.location.href = `mailto:${DEMO_EMAIL}?subject=${subject}&body=${body}`;
    setSubmitted(true);
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Helmet>
        <title>Schedule a Demo — LegalFlow</title>
        <meta
          name="description"
          content="See LegalFlow in action. Schedule a personalized walkthrough of our legal practice management platform for Kenyan law firms."
        />
        <meta property="og:title" content="Schedule a Demo — LegalFlow" />
        <meta
          property="og:description"
          content="Book a free, personalized walkthrough of LegalFlow. Intake, matters, billing, and client communication for Kenyan law firms."
        />
      </Helmet>

      {/* ------------------------------ header ----------------------------- */}
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link to="/" className="flex items-center gap-2.5" aria-label="LegalFlow home">
            <span className="flex h-8 w-8 items-center justify-center bg-foreground text-background">
              <Scale className="h-4 w-4" aria-hidden />
            </span>
            <span className="text-[15px] font-semibold tracking-tight">LegalFlow</span>
          </Link>

          <nav className="flex items-center gap-2">
            <SignedOut>
              <SignInButton mode="modal">
                <button
                  type="button"
                  className="h-9 px-3 text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  Sign in
                </button>
              </SignInButton>
              <SignInButton mode="modal">
                <button
                  type="button"
                  className="inline-flex h-9 items-center bg-foreground px-4 text-xs font-medium text-background transition-colors hover:bg-foreground/90"
                >
                  Start free trial
                </button>
              </SignInButton>
            </SignedOut>
            <SignedIn>
              <button
                type="button"
                onClick={() => navigate("/")}
                className="h-9 px-3 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                Dashboard
              </button>
            </SignedIn>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* ------------------------------- hero ------------------------------ */}
        <section className="border-b border-border bg-muted/30">
          <div className="mx-auto max-w-6xl px-6 py-16 md:py-20">
            <Reveal>
              <p className="mb-3 text-sm font-medium text-accent">Schedule a demo</p>
              <h1 className="max-w-2xl font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-balance sm:text-5xl">
                See LegalFlow <em className="italic text-accent">in action.</em>
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
                Book a free walkthrough tailored to your practice. We&rsquo;ll show you intake,
                matters, billing, and client communication working together — at your pace.
              </p>
            </Reveal>

            <Reveal delay={0.12}>
              <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
                {trustPoints.map((point) => (
                  <li key={point} className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-accent" aria-hidden /> {point}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </section>

        {/* --------------------------- main content -------------------------- */}
        <section className="py-16 md:py-20">
          <div className="mx-auto grid max-w-6xl gap-14 px-6 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
            {/* left: what to expect */}
            <Reveal delay={0.08}>
              <h2 className="font-serif text-2xl font-semibold tracking-tight">
                What to expect
              </h2>
              <ol className="mt-8">
                {agenda.map((item, index) => (
                  <li key={item.title} className="flex gap-5 border-t border-border py-6 first:border-t-0 first:pt-0 lg:first:pt-6">
                    <span
                      className="mt-0.5 w-7 shrink-0 font-mono text-sm font-semibold tabular-nums text-accent"
                      aria-hidden
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <h3 className="text-base font-semibold leading-snug">{item.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        {item.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="mt-10 border border-border bg-muted/40 p-6">
                <h3 className="text-sm font-semibold">Prefer to talk first?</h3>
                <div className="mt-4 space-y-3 text-sm">
                  <a
                    href="tel:0792618156"
                    className="flex items-center gap-2.5 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <Phone className="h-4 w-4 shrink-0 text-accent" aria-hidden />
                    0792 618 156
                  </a>
                  <a
                    href={`mailto:${DEMO_EMAIL}`}
                    className="flex break-all items-center gap-2.5 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <Mail className="h-4 w-4 shrink-0 text-accent" aria-hidden />
                    {DEMO_EMAIL}
                  </a>
                  <p className="flex items-center gap-2.5 pt-1 text-xs text-muted-foreground">
                    <Clock className="h-4 w-4 shrink-0 text-accent" aria-hidden />
                    We usually reply within one business day.
                  </p>
                </div>
              </div>
            </Reveal>

            {/* right: request form */}
            <Reveal delay={0.16}>
              <div className="border border-border bg-card shadow-sm">
                <div className="border-b border-border px-6 py-5 md:px-8">
                  <h2 className="text-lg font-semibold">Request a demo</h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    Tell us a little about your firm and we&rsquo;ll set things up.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5 px-6 py-6 md:px-8">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field id="name" label="Full name" required>
                      <input
                        id="name"
                        name="name"
                        autoComplete="name"
                        required
                        className={inputClass}
                        placeholder="Jane Doe"
                      />
                    </Field>
                    <Field id="email" label="Work email" required>
                      <input
                        id="email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        className={inputClass}
                        placeholder="jane@lawfirm.co.ke"
                      />
                    </Field>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field id="firm" label="Firm name" required>
                      <input
                        id="firm"
                        name="firm"
                        autoComplete="organization"
                        required
                        className={inputClass}
                        placeholder="Doe & Associates"
                      />
                    </Field>
                    <Field id="phone" label="Phone number">
                      <input
                        id="phone"
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        className={inputClass}
                        placeholder="+254 712 345 678"
                      />
                    </Field>
                  </div>

                  <Field id="interest" label="What should we focus on?">
                    <div className="relative">
                      <select id="interest" name="interest" defaultValue={interests[0]} className={`${inputClass} appearance-none pr-9`}>
                        {interests.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                        aria-hidden
                      />
                    </div>
                  </Field>

                  <Field id="message" label="Anything specific you'd like to see?">
                    <textarea
                      id="message"
                      name="message"
                      rows={4}
                      className={`${inputClass} resize-none`}
                      placeholder="e.g. We run mostly conveyancing files and bill on milestones."
                    />
                  </Field>

                  <div className="pt-1">
                    <button
                      type="submit"
                      className="group inline-flex h-11 w-full items-center justify-center gap-2 bg-foreground px-5 text-sm font-medium text-background transition-colors hover:bg-foreground/90"
                    >
                      Send request
                      <ArrowRight
                        className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                        aria-hidden
                      />
                    </button>
                    <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
                      <ShieldCheck className="mt-px h-3.5 w-3.5 shrink-0 text-accent" aria-hidden />
                      This opens your email client with the details pre-filled. We only use your
                      information to respond to this request.
                    </p>
                    {submitted && (
                      <p role="status" className="mt-3 border border-border bg-muted/40 px-3 py-2 text-xs text-foreground">
                        Your email client should have opened. If nothing happened, write to us
                        directly at{" "}
                        <a href={`mailto:${DEMO_EMAIL}`} className="font-medium underline underline-offset-2">
                          {DEMO_EMAIL}
                        </a>
                        .
                      </p>
                    )}
                  </div>
                </form>
              </div>

              <div className="mt-6 flex items-center justify-between gap-4 border border-border px-6 py-4">
                <p className="text-sm text-muted-foreground">Already have an account?</p>
                <SignedOut>
                  <SignInButton mode="modal">
                    <button
                      type="button"
                      className="text-sm font-medium text-accent transition-colors hover:text-accent-light"
                    >
                      Sign in
                    </button>
                  </SignInButton>
                </SignedOut>
                <SignedIn>
                  <button
                    type="button"
                    onClick={() => navigate("/")}
                    className="text-sm font-medium text-accent transition-colors hover:text-accent-light"
                  >
                    Go to dashboard
                  </button>
                </SignedIn>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      {/* ------------------------------ footer ----------------------------- */}
      <footer className="border-t border-border py-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} LegalFlow</p>
          <nav className="flex gap-5" aria-label="Legal">
            <Link to="/privacy" className="transition-colors hover:text-foreground">
              Privacy policy
            </Link>
            <Link to="/terms" className="transition-colors hover:text-foreground">
              Terms of service
            </Link>
            <Link to="/accessibility" className="transition-colors hover:text-foreground">
              Accessibility
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
};

export default Demo;
