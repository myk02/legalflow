import { Link } from "react-router-dom";
import { ArrowLeft, Scale } from "lucide-react";
import { Helmet } from "react-helmet-async";

const Accessibility = () => {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Helmet>
        <title>Accessibility — LegalFlow</title>
        <meta name="description" content="LegalFlow is committed to making our platform accessible to all users. Learn about our accessibility standards and features." />
      </Helmet>

      <div className="max-w-4xl mx-auto px-6 py-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>

        <div className="rounded-xl border border-border bg-card p-8 md:p-10">
          <div className="flex items-center gap-2 mb-6">
            <div className="h-8 w-8 rounded bg-foreground flex items-center justify-center text-background">
              <Scale className="h-4 w-4" />
            </div>
            <span className="text-sm text-muted-foreground">LegalFlow</span>
          </div>

          <h1 className="text-3xl md:text-4xl font-bold mb-2 tracking-tight">Accessibility</h1>
          <p className="text-sm text-muted-foreground mb-6">Last updated: June 2026</p>

          <div className="mb-8 rounded-lg border border-border bg-muted/50 p-4">
            <p className="text-sm font-semibold mb-1">In short</p>
            <p className="text-sm text-muted-foreground">WCAG 2.1 AA target. Keyboard + screen-reader friendly. Issues? wrootmike@gmail.com</p>
          </div>

          <div className="space-y-8 text-sm leading-relaxed text-muted-foreground">
            <section>
              <h2 className="text-lg font-semibold text-foreground mb-3">Our Commitment</h2>
              <p>
                Accessible to all, including people with disabilities. We keep improving.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-3">Standards</h2>
              <p>
                We target WCAG 2.1 Level AA.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-3">What We're Doing</h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>Good contrast, keyboard access, screen-reader labels</li>
                <li>200% zoom support, light + dark mode</li>
                <li>Tested with assistive tech</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-3">Ongoing Efforts</h2>
              <p>
                Regular audits and team training. Accessibility is continuous.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-3">Feedback</h2>
              <p>
                Found a barrier? Tell us:
              </p>
              <ul className="list-disc pl-5 mt-2 space-y-1">
                <li>Email: <a href="mailto:wrootmike@gmail.com" className="text-accent hover:underline">wrootmike@gmail.com</a></li>
                <li>Phone: <a href="tel:0792618156" className="text-accent hover:underline">0792 618 156</a></li>
              </ul>
              <p className="mt-4">
                We aim to respond to accessibility feedback within 5 business days.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Accessibility;
