import { Link } from "react-router-dom";
import { ArrowLeft, Scale } from "lucide-react";

const TermsOfService = () => {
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

          <h1 className="text-3xl md:text-4xl font-bold mb-2 tracking-tight">Terms of Service</h1>
          <p className="text-sm text-muted-foreground mb-6">
            Last updated: May 26, 2026
          </p>

          <div className="mb-10 rounded-lg border border-border bg-muted/50 p-4">
            <p className="text-sm font-semibold mb-2">In short</p>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>· 14-day trial, then KES 1,500/mo or KES 12,000/yr. Cancel anytime.</li>
              <li>· Your data stays yours. Export anytime.</li>
              <li>· 7-day money-back on first payment. Governed by Kenyan law.</li>
            </ul>
          </div>

          <div className="space-y-10">
            <section>
              <h2 className="text-lg font-semibold mb-3 text-foreground">1. Acceptance of Terms</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                By using LegalFlow you agree to these Terms.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3 text-foreground">2. Description of Service</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Practice management for matters, clients, documents, billing, and calendar.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3 text-foreground">3. User Accounts</h2>
              <h3 className="text-sm font-medium mb-2 text-muted-foreground">3.1 Registration</h3>
              <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                To use the Service, you must create an account. You agree to provide accurate, current, and complete information during registration and keep your account information updated.
              </p>

              <h3 className="text-sm font-medium mb-2 text-muted-foreground">3.2 Account Security</h3>
              <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account. You must notify us immediately of any unauthorized use.
              </p>

              <h3 className="text-sm font-medium mb-2 text-muted-foreground">3.3 Account Termination</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                We reserve the right to suspend or terminate your account if you violate these Terms or engage in fraudulent or illegal activities.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3 text-foreground">4. Subscription and Payment</h2>
              <h3 className="text-sm font-medium mb-2 text-muted-foreground">4.1 Pricing</h3>
              <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                Access to certain features requires a paid subscription. Current pricing is available on our website. We reserve the right to modify pricing with 30 days' notice.
              </p>

              <h3 className="text-sm font-medium mb-2 text-muted-foreground">4.2 Billing and Refunds</h3>
              <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                Subscriptions are billed in advance on a monthly or annual basis. All fees are non-refundable except as required by law or as explicitly stated in these Terms.
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                7-Day Money-Back Guarantee: if you are not satisfied within seven (7) days of your initial subscription payment, you may contact us at wrootmike@gmail.com to request a full refund of that first payment. This guarantee applies once per customer, to the first payment only; renewals and subsequent payments are non-refundable.
              </p>

              <h3 className="text-sm font-medium mb-2 text-muted-foreground">4.3 Free Trial</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                We may offer a 14-day free trial period. At the end of the trial, you will be required to select a paid subscription to continue using the Service.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3 text-foreground">5. Acceptable Use</h2>
              <p className="text-sm text-muted-foreground leading-relaxed mb-3">You agree not to:</p>
              <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1.5 ml-2">
                <li>Use the Service for any unlawful purpose</li>
                <li>Violate any applicable laws or regulations</li>
                <li>Infringe upon the rights of others</li>
                <li>Attempt to gain unauthorized access to the Service</li>
                <li>Interfere with or disrupt the Service</li>
                <li>Upload malicious code or content</li>
                <li>Use the Service to store or transmit illegal content</li>
                <li>Resell or redistribute the Service without authorization</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3 text-foreground">6. Data Ownership and Confidentiality</h2>
              <h3 className="text-sm font-medium mb-2 text-muted-foreground">6.1 Your Data</h3>
              <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                You retain all ownership rights to the data you input into the Service. We do not claim ownership of your client data, documents, or other content.
              </p>

              <h3 className="text-sm font-medium mb-2 text-muted-foreground">6.2 Confidentiality</h3>
              <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                We understand the sensitive nature of legal data and maintain strict confidentiality. We will not access, use, or disclose your data except as necessary to provide the Service or as required by law.
              </p>

              <h3 className="text-sm font-medium mb-2 text-muted-foreground">6.3 Data Export</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                You may export your data at any time during your subscription. Upon account termination, we will provide a reasonable period to export your data.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3 text-foreground">7. Intellectual Property</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                The Service, including its design, features, and content (excluding user data), is owned by LegalFlow and protected by intellectual property laws. You are granted a limited, non-exclusive license to use the Service for its intended purpose.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3 text-foreground">8. Disclaimer of Warranties</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                THE SERVICE IS PROVIDED "AS IS" WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED. WE DO NOT WARRANT THAT THE SERVICE WILL BE UNINTERRUPTED, ERROR-FREE, OR SECURE. THE SERVICE IS NOT A SUBSTITUTE FOR PROFESSIONAL LEGAL JUDGMENT.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3 text-foreground">9. Limitation of Liability</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                TO THE MAXIMUM EXTENT PERMITTED BY LAW, LEGALFLOW SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY LOSS OF PROFITS OR REVENUES, WHETHER INCURRED DIRECTLY OR INDIRECTLY. OUR TOTAL LIABILITY SHALL NOT EXCEED THE AMOUNT PAID BY YOU IN THE TWELVE (12) MONTHS PRECEDING THE CLAIM.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3 text-foreground">10. Indemnification</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                You agree to indemnify and hold harmless LegalFlow and its officers, directors, employees, and agents from any claims, damages, losses, or expenses arising from your use of the Service or violation of these Terms.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3 text-foreground">11. Modifications to Terms</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                We may modify these Terms at any time. We will provide notice of material changes via email or through the Service. Your continued use of the Service after such modifications constitutes acceptance of the updated Terms.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3 text-foreground">12. Governing Law</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                These Terms shall be governed by and construed in accordance with the laws of Kenya, without regard to its conflict of law provisions. Any disputes arising under these Terms shall be subject to the exclusive jurisdiction of the courts of Kenya.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3 text-foreground">13. Severability</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                If any provision of these Terms is found to be unenforceable, the remaining provisions will continue in full force and effect.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold mb-3 text-foreground">14. Contact Information</h2>
              <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                For questions about these Terms of Service, please contact us at:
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

export default TermsOfService;
