import { SignInButton, SignedOut, SignedIn } from "@clerk/clerk-react";
import { Link, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Check, Scale, HelpCircle, Shield, RefreshCw, Lock, Zap, Star, ArrowRight, Mail, Phone } from "lucide-react";
import { useState } from "react";

const PLANS = [
  {
    name: "LegalFlow Pro",
    monthly: { price: "KES 1,500", period: "/month" },
    annual: { price: "KES 12,000", period: "/year (KES 1,000/mo)" },
    description: "Everything a Kenyan law firm needs to run efficiently.",
    popular: true,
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
  },
];

const FAQ_ITEMS = [
  { q: "Can I cancel anytime?", a: "Yes. There are no long-term contracts. You can cancel your subscription at any time from your account settings." },
  { q: "What happens when my trial ends?", a: "If you don't subscribe, your account will be limited to read-only access. Your data is always preserved." },
  { q: "How do I pay?", a: "Payments are handled securely by Paystack. We accept Visa/Mastercard and M-Pesa in Kenyan Shillings." },
  { q: "Do you offer refunds?", a: "We offer a 7-day money-back guarantee after your first payment. Contact support if you're not satisfied." },
  { q: "Can I add team members?", a: "Yes. LegalFlow Pro includes team collaboration. Additional team members can be invited from your settings." },
  { q: "Is there a discount for annual billing?", a: "Yes — annual billing is KES 12,000/year, which works out to KES 1,000/month instead of KES 1,500. That's a saving of KES 6,000 (33%)." },
];

const Pricing = () => {
  const navigate = useNavigate();
  const [annual, setAnnual] = useState(false);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Helmet>
        <title>Pricing — LegalFlow | KES 1,500/month for Kenyan Law Firms</title>
        <meta name="description" content="LegalFlow Pro at KES 1,500/month or KES 12,000/year. Unlimited matters, time tracking, invoicing, document management, client portal, and team tools for Kenyan law firms." />
        <meta property="og:title" content="Pricing — LegalFlow Practice Management" />
        <meta property="og:description" content="Simple, transparent pricing for Kenyan law firms. Pay via M-Pesa or card with Paystack. Start your free trial today." />
      </Helmet>

      <header className="border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-foreground text-background">
              <Scale className="h-4 w-4" />
            </span>
            <span className="text-[15px] font-semibold tracking-tight">LegalFlow</span>
          </Link>
          <nav className="flex items-center gap-2">
            <SignedOut>
              <SignInButton mode="modal">
                <button type="button" className="h-9 rounded-md px-3 text-sm text-muted-foreground hover:text-foreground">
                  Sign in
                </button>
              </SignInButton>
              <SignInButton mode="modal">
                <button type="button" className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-foreground px-4 text-xs font-medium text-background hover:bg-foreground/90">
                  Start free trial
                </button>
              </SignInButton>
            </SignedOut>
            <SignedIn>
              <button type="button" onClick={() => navigate("/")} className="h-9 rounded-md px-3 text-sm text-muted-foreground hover:text-foreground">
                Dashboard
              </button>
              <button type="button" onClick={() => navigate("/subscribe")} className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-foreground px-4 text-xs font-medium text-background hover:bg-foreground/90">
                Manage subscription
              </button>
            </SignedIn>
          </nav>
        </div>
      </header>

      <main>
        <section className="py-16 md:py-24">
          <div className="mx-auto max-w-6xl px-6">
            <div className="mb-12 text-center">
              <p className="mb-3 text-sm font-medium text-accent">Simple pricing</p>
              <h1 className="mb-4 text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
                One plan. Everything included.
              </h1>
              <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
                No tiers, no hidden fees, no surprises. Just one complete plan for your firm.
              </p>
            </div>

            <div className="mx-auto max-w-lg">
              <div className="relative rounded-xl border-2 border-accent/30 bg-card shadow-lg">
                {PLANS[0].popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
                      <Star className="h-3 w-3" />
                      Most popular
                    </span>
                  </div>
                )}
                <div className="border-b border-border bg-accent/5 px-6 py-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10">
                        <Zap className="h-5 w-5 text-accent" />
                      </div>
                      <div>
                        <h2 className="text-lg font-semibold">{PLANS[0].name}</h2>
                        <p className="text-sm text-muted-foreground">{PLANS[0].description}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-2">
                  <div className="mb-4 grid grid-cols-2 gap-2 rounded-lg border border-border bg-muted/40 p-1">
                    <button
                      type="button"
                      onClick={() => setAnnual(false)}
                      className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                        !annual ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Monthly
                    </button>
                    <button
                      type="button"
                      onClick={() => setAnnual(true)}
                      className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                        annual ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Annual
                      <span className="ml-1.5 rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-600">
                        Save 33%
                      </span>
                    </button>
                  </div>
                  <div className="mb-4 flex items-end gap-2">
                    <span className="text-4xl font-bold">{annual ? PLANS[0].annual.price : PLANS[0].monthly.price}</span>
                    <span className="mb-1 text-muted-foreground">{annual ? PLANS[0].annual.period : PLANS[0].monthly.period}</span>
                  </div>
                  <p className="mb-6 text-sm text-muted-foreground">
                    VAT inclusive &bull; Pay via M-Pesa or card &bull; Cancel anytime
                  </p>

                  <div className="mb-6 space-y-2">
                    {PLANS[0].features.map((feature) => (
                      <div key={feature} className="flex items-start gap-2.5 text-sm">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>

                  <SignedOut>
                    <SignInButton mode="modal">
                      <button type="button" className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-foreground px-5 text-sm font-medium text-background transition-colors hover:bg-foreground/90">
                        Start your free trial
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </SignInButton>
                  </SignedOut>
                  <SignedIn>
                    <button type="button" onClick={() => navigate("/subscribe")} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-foreground px-5 text-sm font-medium text-background transition-colors hover:bg-foreground/90">
                      Subscribe now
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </SignedIn>

                  <p className="mt-3 text-center text-xs text-muted-foreground">
                    No credit card required. Start your 14-day free trial.
                  </p>
                </div>
              </div>
            </div>

            <div className="mx-auto mt-8 flex max-w-lg items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground flex-wrap">
              <div className="flex items-center gap-1.5">
                <Shield className="h-4 w-4 text-accent" />
                <span>Secure payments</span>
              </div>
              <div className="flex items-center gap-1.5">
                <RefreshCw className="h-4 w-4 text-accent" />
                <span>Cancel anytime</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-accent" />
                <span>256-bit encryption</span>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-border bg-muted/30 py-16">
          <div className="mx-auto max-w-2xl px-6">
            <h2 className="mb-8 text-center text-2xl font-semibold tracking-tight">
              <HelpCircle className="mr-2 inline h-5 w-5 text-accent" />
              Frequently asked questions
            </h2>
            <div className="space-y-2">
              {FAQ_ITEMS.map((item) => (
                <details key={item.q} className="group rounded-lg border border-border bg-card">
                  <summary className="flex cursor-pointer items-center justify-between px-5 py-4 text-sm font-medium">
                    {item.q}
                    <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="border-t border-border px-5 py-4 text-sm text-muted-foreground">
                    {item.a}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="py-16">
          <div className="mx-auto max-w-2xl px-6 text-center">
            <h2 className="mb-4 text-2xl font-semibold tracking-tight">Still have questions?</h2>
            <p className="mb-8 text-muted-foreground">
              Reach out and we'll help you decide if LegalFlow is right for your firm.
            </p>
            <div className="flex flex-col items-center gap-2 sm:flex-row sm:justify-center">
              <a
                href="tel:0792618156"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-border px-5 text-sm font-medium hover:bg-muted"
              >
                <Phone className="h-4 w-4" />
                0792 618 156
              </a>
              <a
                href="mailto:wrootmike@gmail.com"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-border px-5 text-sm font-medium hover:bg-muted"
              >
                <Mail className="h-4 w-4" />
                wrootmike@gmail.com
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-4">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-6 text-sm text-muted-foreground sm:flex-row">
          <p>&copy; {new Date().getFullYear()} LegalFlow</p>
          <div className="flex gap-2">
            <Link to="/privacy" className="hover:text-foreground">Privacy</Link>
            <Link to="/terms" className="hover:text-foreground">Terms</Link>
            <Link to="/accessibility" className="hover:text-foreground">Accessibility</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

function ChevronDown({ className }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

export default Pricing;
