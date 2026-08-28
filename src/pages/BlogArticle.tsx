import { useParams, Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Calendar, User } from "lucide-react";

const articles: Record<string, { title: string; content: string[]; author: string; date: string; category: string; readTime: string }> = {
  "legal-practice-management-kenya-2026": {
    title: "The State of Legal Practice Management in Kenya (2026)",
    author: "LegalFlow Team",
    date: "2026-06-15",
    category: "Industry Insights",
    readTime: "5 min read",
    content: [
      "The legal industry in Kenya is undergoing a significant transformation. With a fast-growing roster of advocates and an increasing number of law firms embracing technology, 2026 marks a pivotal year for legal practice management in the country.",
      "Traditionally, Kenyan law firms have relied on manual processes — paper files, physical billing, and in-person consultations. However, the post-pandemic landscape has accelerated digital adoption across the profession.",
      "Cloud-based practice management solutions are now the norm rather than the exception. Firms that adopted legal software early are reporting meaningful gains in billable hours and significantly reduced administrative overhead.",
      "Key trends driving this shift include: the demand for remote consultation capabilities, secure client portals for document sharing, automated billing and invoicing with KES support, and AI-powered document drafting and review.",
      "The Law Society of Kenya has also updated its guidelines to encourage technology adoption, making it easier for firms to transition to digital workflows while maintaining compliance with professional standards.",
      "For Kenyan law firms, the message is clear: technology is no longer optional. Firms that invest in modern practice management tools are better positioned to serve clients efficiently, reduce costs, and scale their practices.",
    ],
  },
  "why-kenyan-law-firms-need-cloud-based-practice-management": {
    title: "Why Kenyan Law Firms Are Moving to Cloud-Based Practice Management",
    author: "LegalFlow Team",
    date: "2026-06-10",
    category: "Technology",
    readTime: "6 min read",
    content: [
      "Cloud-based practice management software has become the backbone of modern legal operations in Kenya. From solo practitioners to large corporate firms, the benefits of moving to the cloud are compelling.",
      "One of the primary advantages is accessibility. Attorneys can access client files, case notes, and billing information from anywhere — whether in court, at a client meeting, or working remotely. This flexibility has become essential in 2026.",
      "Security is another critical factor. Reputable cloud providers offer enterprise-grade encryption, regular backups, and compliance with data protection regulations, including Kenya's Data Protection Act. This often exceeds what most firms can achieve with on-premises solutions.",
      "Cost efficiency is also a major driver. Cloud software eliminates the need for expensive on-site servers, IT maintenance, and software upgrades. Firms pay a predictable monthly subscription, often significantly less than maintaining traditional infrastructure.",
      "Automatic updates ensure that firms always have access to the latest features and security patches without IT intervention. This is particularly valuable for smaller firms without dedicated technical staff.",
      "Integration capabilities set cloud solutions apart. Modern platforms connect billing, document management, calendar, and client communication into a single unified system, eliminating data silos and reducing duplicate data entry.",
    ],
  },
  "guide-to-law-firm-billing-kenya": {
    title: "A Complete Guide to Law Firm Billing in Kenya",
    author: "LegalFlow Team",
    date: "2026-06-05",
    category: "Billing",
    readTime: "8 min read",
    content: [
      "Effective billing is the lifeblood of any law firm. For Kenyan legal practices, getting billing right means understanding local regulations, managing multiple payment methods, and maintaining transparent client relationships.",
      "Time tracking is the foundation of accurate billing. Modern practice management tools allow attorneys to log time in real-time, categorize entries by matter and activity type, and generate detailed reports. This reduces the risk of under-billing and provides clients with transparent invoices.",
      "When it comes to invoicing, Kenyan law firms should consider several key factors: clear itemization of services rendered, correct handling of VAT where it applies to your services, inclusion of disbursements and expenses, and professional presentation that reflects the firm's brand.",
      "Payment collection has evolved significantly. Beyond traditional bank transfers and cheques, Kenyan law firms now offer mobile money (M-Pesa), credit card payments, and automated recurring billing for retainer arrangements. Offering multiple payment options reduces the time between invoicing and payment receipt.",
      "Managing outstanding invoices is a common challenge. Automated payment reminders, late payment penalties clearly stated in engagement letters, and regular accounts receivable reviews can significantly improve collection rates.",
      "For firms using KES-based billing, it is important to ensure that practice management software supports the Kenyan Shilling symbol, proper decimal formatting, and accurate VAT calculations. Localized software eliminates the manual workarounds that generic international tools require.",
    ],
  },
  "client-portal-best-practices": {
    title: "Client Portal Best Practices for Small to Mid-Size Law Firms",
    author: "LegalFlow Team",
    date: "2026-05-28",
    category: "Client Experience",
    readTime: "4 min read",
    content: [
      "Client portals have moved from a nice-to-have to an essential feature for Kenyan law firms. They provide a secure, convenient way for clients to access case information, communicate with their legal team, and manage documents.",
      "The key benefits of client portals include reduced administrative burden on staff, improved client satisfaction through 24/7 access to case updates, enhanced security compared to email communication, and faster document collection through self-service uploads.",
      "For successful implementation, firms should ensure the portal is mobile-friendly, since many Kenyan clients primarily access the internet via smartphone. Clear onboarding instructions and responsive support help clients adopt the portal quickly.",
      "Encouraging portal adoption requires proactive communication. When sending documents or updates, include a direct link to the portal. Highlight the convenience and security benefits during the initial client intake process.",
      "Security best practices include strong password requirements, two-factor authentication, automatic session timeouts, and regular security audits. Clients should understand that the portal is more secure than email for sharing sensitive information.",
    ],
  },
};

export default function BlogArticle() {
  const { slug } = useParams<{ slug: string }>();
  const article = slug ? articles[slug] : undefined;

  if (!article) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16 text-center">
        <h1 className="mb-4 text-2xl font-bold">Article not found</h1>
        <Button asChild variant="link"><Link to="/blog">Back to blog</Link></Button>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>{article.title} — LegalFlow Blog</title>
        <meta name="description" content={article.content[0]?.slice(0, 160)} />
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: article.title,
            author: { "@type": "Person", name: article.author },
            datePublished: article.date,
            publisher: { "@type": "Organization", name: "LegalFlow" },
          })}
        </script>
      </Helmet>

      <article className="mx-auto max-w-3xl px-6 py-16">
        <Link to="/blog" className="mb-8 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to blog
        </Link>

        <span className="mb-3 inline-block rounded bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
          {article.category}
        </span>
        <h1 className="mb-4 text-3xl font-bold tracking-tight">{article.title}</h1>

        <div className="mb-8 flex items-center gap-2 text-sm text-muted-foreground">
          <span className="flex items-center gap-1"><Calendar className="h-4 w-4" /> {article.date}</span>
          <span className="flex items-center gap-1"><User className="h-4 w-4" /> {article.author}</span>
          <span>{article.readTime}</span>
        </div>

        <div className="prose prose-gray max-w-none">
          {article.content.map((p, i) => (
            <p key={i} className="mb-4 leading-relaxed text-foreground/80">{p}</p>
          ))}
        </div>

        <div className="mt-12 border-t border-border pt-6">
          <Button asChild variant="outline"><Link to="/blog">← More articles</Link></Button>
        </div>
      </article>
    </>
  );
}
