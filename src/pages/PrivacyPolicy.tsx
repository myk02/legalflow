import { Link } from "react-router-dom";
import { ArrowLeft, Scale } from "lucide-react";

const PrivacyPolicy = () => {
  return (
    <div className="min-h-screen bg-background text-foreground">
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

          <h1 className="text-3xl md:text-4xl font-bold mb-2 tracking-tight">Privacy Policy</h1>
          <p className="text-sm text-muted-foreground mb-6">
            Last updated: May 26, 2026
          </p>

          <div className="mb-10 rounded-lg border border-border bg-muted/50 p-4">
            <p className="text-sm font-semibold mb-2">In short</p>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>· Your data stays yours. We only use it to run the service.</li>
              <li>· Encrypted, access-controlled, never sold.</li>
              <li>· Export or delete anytime. Contact: wrootmike@gmail.com</li>
            </ul>
          </div>

          <div className="space-y-10">
            <section>
              <h2 className="text-lg font-semibold mb-3 text-foreground">1. Introduction</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                This policy covers how LegalFlow collects, uses, and protects your information.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3 text-foreground">2. Information We Collect</h2>
              <h3 className="text-sm font-medium mb-2 text-muted-foreground">2.1 Personal Information</h3>
              <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                We may collect personal information that you voluntarily provide when using our services, including:
              </p>
              <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1.5 ml-2">
                <li>Name and contact information (email address, phone number)</li>
                <li>Professional information (law firm name, bar number)</li>
                <li>Account credentials</li>
                <li>Billing and payment information</li>
              </ul>

              <h3 className="text-sm font-medium mb-2 mt-5 text-muted-foreground">2.2 Client Data</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                As a legal practice management tool, you may input client information, case details, documents, and other sensitive data. We treat all such data as confidential and process it solely to provide our services.
              </p>

              <h3 className="text-sm font-medium mb-2 mt-5 text-muted-foreground">2.3 Automatically Collected Information</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                We automatically collect certain information when you use our platform, including device information, IP address, browser type, and usage patterns to improve our services.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3 text-foreground">3. How We Use Your Information</h2>
              <p className="text-sm text-muted-foreground leading-relaxed mb-3">We use the collected information to:</p>
              <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1.5 ml-2">
                <li>Provide, maintain, and improve our services</li>
                <li>Process transactions and send related information</li>
                <li>Send administrative information and updates</li>
                <li>Respond to inquiries and provide customer support</li>
                <li>Monitor and analyze usage patterns and trends</li>
                <li>Protect against unauthorized access and legal liability</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3 text-foreground">4. Data Security</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                We implement appropriate technical and organizational security measures to protect your information against unauthorized access, alteration, disclosure, or destruction. This includes encryption, secure servers, and regular security assessments. However, no method of transmission over the Internet is 100% secure.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3 text-foreground">5. Data Retention</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                We retain your information for as long as your account is active or as needed to provide services. We will retain and use your information as necessary to comply with legal obligations, resolve disputes, and enforce our agreements.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3 text-foreground">6. Third-Party Services</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                We may use third-party services for authentication (Clerk), database hosting (Convex), and analytics. These providers have their own privacy policies governing the use of your information. We ensure our partners maintain appropriate security standards.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3 text-foreground">7. Your Rights</h2>
              <p className="text-sm text-muted-foreground leading-relaxed mb-3">You have the right to:</p>
              <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1.5 ml-2">
                <li>Access and receive a copy of your personal data</li>
                <li>Rectify inaccurate personal data</li>
                <li>Request deletion of your personal data</li>
                <li>Object to or restrict processing of your data</li>
                <li>Data portability</li>
                <li>Withdraw consent at any time</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3 text-foreground">8. Cookies</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                We use cookies and similar tracking technologies to enhance your experience. You can control cookie preferences through your browser settings. Essential cookies required for platform functionality cannot be disabled.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3 text-foreground">9. Children's Privacy</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Our services are not intended for individuals under 18 years of age. We do not knowingly collect personal information from children.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3 text-foreground">10. Changes to This Policy</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new policy on this page and updating the "Last updated" date.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3 text-foreground">11. Contact Us</h2>
              <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                If you have questions about this Privacy Policy or our data practices, please contact us at:
              </p>
              <div className="p-2 rounded-lg border border-border bg-muted">
                <p className="text-sm font-medium text-foreground">LegalFlow</p>
                <p className="text-sm text-muted-foreground mt-1">wrootmike@gmail.com</p>
                <p className="text-sm text-muted-foreground">Nairobi, Kenya</p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
