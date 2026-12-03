import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { navSections } from "@/components/layout/navData";
import type { LucideIcon } from "lucide-react";

interface GuideArea {
  path: string;
  label: string;
  icon: LucideIcon;
}

const GUIDE_GROUPS: { title: string; paths: string[] }[] = [
  { title: "Case work", paths: ["/matters", "/clients", "/calendar"] },
  { title: "Work", paths: ["/intake", "/billing", "/documents", "/esignatures"] },
  { title: "Insights", paths: ["/reports", "/ai", "/trust-accounting"] },
  { title: "Firm", paths: ["/settings"] },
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
        ordered.push({ path: item.path, label: item.label, icon: item.icon });
      }
    }
  }
  return ordered;
}

const AREAS = collectAreas();

export function PracticeGuide() {
  return (
    <section className="legal-panel legal-panel--static h-full flex flex-col">
      <header className="legal-panel-header">
        <h2 className="legal-panel-title">Explore</h2>
      </header>

      <div className="legal-panel-body pt-0 flex-1">
        <div className="practice-guide-grid">
          {GUIDE_GROUPS.map((group) => {
            const items = AREAS.filter((a) => group.paths.includes(a.path));
            if (items.length === 0) return null;

            return (
              <div key={group.title} className="practice-guide-group">
                <p className="practice-guide-group-title">{group.title}</p>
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
