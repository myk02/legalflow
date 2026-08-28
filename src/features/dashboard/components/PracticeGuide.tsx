import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { navSections } from "@/components/layout/navData";
import type { LucideIcon } from "lucide-react";

interface GuideArea {
  path: string;
  label: string;
  description: string;
  icon: LucideIcon;
}

const GUIDE_GROUPS: { title: string; subtitle: string; paths: string[] }[] = [
  {
    title: "Case work",
    subtitle: "Clients, matters, and schedule",
    paths: ["/matters", "/clients", "/calendar"],
  },
  {
    title: "Operations",
    subtitle: "Intake, billing, and files",
    paths: ["/intake", "/billing", "/documents"],
  },
  {
    title: "Insights",
    subtitle: "Reports and performance",
    paths: ["/reports", "/analytics"],
  },
  {
    title: "Firm",
    subtitle: "Preferences and account",
    paths: ["/settings"],
  },
];

function collectAreas(): GuideArea[] {
  const all = [
    ...navSections.main,
    ...navSections.secondary,
    ...navSections.settings,
  ];
  const byPath = new Map(all.map((item) => [item.path, item]));
  const ordered: GuideArea[] = [];

  for (const group of GUIDE_GROUPS) {
    for (const path of group.paths) {
      const item = byPath.get(path);
      if (item) {
        ordered.push({
          path: item.path,
          label: item.label,
          description: item.description ?? "",
          icon: item.icon,
        });
      }
    }
  }
  return ordered;
}

const AREAS = collectAreas();

export function PracticeGuide() {
  return (
    <section className="legal-panel legal-panel--static h-full flex flex-col">
      <header className="legal-panel-header flex-col items-start gap-1 sm:flex-row sm:items-center">
        <div>
          <h2 className="legal-panel-title">Explore your practice</h2>
          <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>
            Jump to any area of LegalSuite — same sections as the sidebar
          </p>
        </div>
      </header>

      <div className="legal-panel-body pt-0 flex-1">
        <div className="practice-guide-grid">
          {GUIDE_GROUPS.map((group) => {
            const items = AREAS.filter((a) => group.paths.includes(a.path));
            if (items.length === 0) return null;

            return (
              <div key={group.title} className="practice-guide-group">
                <p className="practice-guide-group-title">{group.title}</p>
                <p className="practice-guide-group-sub">{group.subtitle}</p>
                <ul className="practice-guide-list">
                  {items.map((area) => {
                    const Icon = area.icon;
                    return (
                      <li key={area.path}>
                        <Link to={area.path} className="practice-guide-link">
                          <span className="practice-guide-icon" aria-hidden>
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="practice-guide-text">
                            <span className="practice-guide-label">{area.label}</span>
                            <span className="practice-guide-desc">{area.description}</span>
                          </span>
                          <ArrowRight className="h-4 w-4 practice-guide-arrow shrink-0" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
