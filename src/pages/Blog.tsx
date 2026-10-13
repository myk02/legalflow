import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { ArrowLeft, Calendar, User } from "lucide-react";

const articles = [
  {
    slug: "legal-practice-management-kenya-2026",
    title: "Legal Practice Management in Kenya (2026)",
    excerpt: "How firms use tech to cut admin and serve clients faster.",
    author: "LegalFlow Team",
    date: "2026-06-15",
    category: "Insights",
    readTime: "3 min",
  },
  {
    slug: "why-kenyan-law-firms-need-cloud-based-practice-management",
    title: "Why Firms Move to the Cloud",
    excerpt: "Access anywhere. Better security. Lower cost.",
    author: "LegalFlow Team",
    date: "2026-06-10",
    category: "Technology",
    readTime: "3 min",
  },
  {
    slug: "guide-to-law-firm-billing-kenya",
    title: "Law Firm Billing in Kenya",
    excerpt: "Track time, invoice in KES, get paid faster.",
    author: "LegalFlow Team",
    date: "2026-06-05",
    category: "Billing",
    readTime: "4 min",
  },
  {
    slug: "client-portal-best-practices",
    title: "Client Portals That Work",
    excerpt: "Fewer calls. Happier clients. Secure sharing.",
    author: "LegalFlow Team",
    date: "2026-05-28",
    category: "Clients",
    readTime: "2 min",
  },
];

export default function Blog() {
  return (
    <>
      <Helmet>
        <title>Blog — LegalFlow | Legal Practice Management for Kenyan Firms</title>
        <meta name="description" content="Articles, guides, and insights on legal practice management, law firm technology, and best practices for Kenyan law firms." />
      </Helmet>

      <div className="mx-auto max-w-4xl px-6 py-16">
        <Link to="/" className="mb-8 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to home
        </Link>

        <h1 className="mb-2 text-3xl font-bold tracking-tight">Blog</h1>
        <p className="mb-10 text-muted-foreground">Short reads for busy lawyers.</p>

        <div className="space-y-8">
          {articles.map((a) => (
            <article key={a.slug} className="group border-b border-border pb-8 last:border-0">
              <Link to={`/blog/${a.slug}`} className="block">
                <span className="mb-2 inline-block rounded bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  {a.category}
                </span>
                <h2 className="mb-2 text-xl font-semibold group-hover:text-accent">{a.title}</h2>
                <p className="mb-3 text-sm text-muted-foreground">{a.excerpt}</p>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {a.date}</span>
                  <span className="flex items-center gap-1"><User className="h-3 w-3" /> {a.author}</span>
                  <span>{a.readTime}</span>
                </div>
              </Link>
            </article>
          ))}
        </div>
      </div>
    </>
  );
}
