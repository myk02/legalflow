import { useParams, Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Calendar, User } from "lucide-react";

const articles: Record<string, { title: string; content: string[]; author: string; date: string; category: string; readTime: string }> = {
  "legal-practice-management-kenya-2026": {
    title: "Legal Practice Management in Kenya (2026)",
    author: "LegalFlow Team",
    date: "2026-06-15",
    category: "Insights",
    readTime: "3 min",
    content: [
      "Kenyan firms are moving off paper. Cloud tools now handle files, billing, and client updates.",
      "Early adopters bill more hours with less admin. Remote work and client portals drive the shift.",
      "Bottom line: modern tooling cuts cost and scales the practice.",
    ],
  },
  "why-kenyan-law-firms-need-cloud-based-practice-management": {
    title: "Why Firms Move to the Cloud",
    author: "LegalFlow Team",
    date: "2026-06-10",
    category: "Technology",
    readTime: "3 min",
    content: [
      "Access files from court, client meetings, or home. No server needed.",
      "Cloud security — encryption, backups, Data Protection Act compliance — beats most on-prem setups.",
      "One subscription. Auto-updates. Billing, docs, and calendar connected.",
    ],
  },
  "guide-to-law-firm-billing-kenya": {
    title: "Law Firm Billing in Kenya",
    author: "LegalFlow Team",
    date: "2026-06-05",
    category: "Billing",
    readTime: "4 min",
    content: [
      "Track time as you work. Categorise by matter. Stop under-billing.",
      "Invoice clearly: itemised services, VAT, disbursements. Offer M-Pesa and cards.",
      "Chase less: auto-reminders, clear terms, regular reviews.",
    ],
  },
  "client-portal-best-practices": {
    title: "Client Portals That Work",
    author: "LegalFlow Team",
    date: "2026-05-28",
    category: "Clients",
    readTime: "2 min",
    content: [
      "Portals cut admin and status calls. Clients get 24/7 updates and secure uploads.",
      "Keep it mobile-first with clear onboarding. Link to the portal in every update.",
      "Secure it: strong passwords, 2FA, timeouts. Safer than email.",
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
