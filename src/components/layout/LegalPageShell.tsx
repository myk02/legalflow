import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface LegalPageShellProps {
  title: string;
  description?: ReactNode;
  icon?: LucideIcon;
  action?: { label: string; href: string };
  back?: { label: string; href: string };
  headerActions?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Consistent page chrome matching the dashboard legal theme. */
export function LegalPageShell({
  title,
  description,
  icon: Icon,
  action,
  back,
  headerActions,
  children,
  className,
}: LegalPageShellProps) {
  return (
    <div className={`legal-page space-y-5 pb-10${className ? ` ${className}` : ""}`}>
      {back && (
        <Button
          variant="ghost"
          size="sm"
          className="-mb-3 h-8 px-0 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          asChild
        >
          <Link to={back.href}>
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            {back.label}
          </Link>
        </Button>
      )}
      <header className="legal-page-header">
        <div className="min-w-0">
          <h1 className="legal-page-title flex items-center gap-2">
            {Icon && (
              <span className="legal-page-icon" aria-hidden>
                <Icon className="h-5 w-5" />
              </span>
            )}
            {title}
          </h1>
          {description && <div className="legal-page-desc">{description}</div>}
        </div>
        {(headerActions || action) && (
          <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
            {headerActions}
            {action && (
              <Button className="legal-btn-primary border-0 shrink-0" asChild>
                <Link to={action.href}>{action.label}</Link>
              </Button>
            )}
          </div>
        )}
      </header>
      {children}
    </div>
  );
}
