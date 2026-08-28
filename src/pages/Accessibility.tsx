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

          <h1 className="text-3xl md:text-4xl font-bold mb-2 tracking-tight">Accessibility Statement</h1>
          <p className="text-sm text-muted-foreground mb-10">Last updated: June 2026</p>

          <div className="space-y-8 text-sm leading-relaxed text-muted-foreground">
            <section>
              <h2 className="text-lg font-semibold text-foreground mb-3">Our Commitment</h2>
              <p>
                LegalFlow is committed to ensuring digital accessibility for all users, including people with disabilities. We are continually improving the user experience for everyone and applying the relevant accessibility standards.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-3">Standards</h2>
              <p>
                We aim to conform to the Web Content Accessibility Guidelines (WCAG) 2.1 Level AA, published by the World Wide Web Consortium (W3C). These guidelines define how to make web content more accessible to people with disabilities.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-3">What We're Doing</h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>Ensuring sufficient color contrast across all UI elements</li>
                <li>Providing keyboard navigation for all interactive components</li>
                <li>Using semantic HTML and ARIA labels for screen reader compatibility</li>
                <li>Supporting browser zoom up to 200% without loss of functionality</li>
                <li>Offering both light and dark mode to reduce visual strain</li>
                <li>Testing with assistive technologies including screen readers</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-3">Ongoing Efforts</h2>
              <p>
                Accessibility is not a one-time project. We conduct regular audits using automated tools and manual testing. Our development team receives ongoing training on accessible design and development practices.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-3">Feedback</h2>
              <p>
                We welcome your feedback on the accessibility of LegalFlow. If you encounter any barriers or have suggestions for improvement, please contact us:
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
