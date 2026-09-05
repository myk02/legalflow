import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SettingsSectionLayoutProps {
  title: string;
  description: string;
  children: ReactNode;
  className?: string;
  footer?: ReactNode;
}

export function SettingsSectionLayout({
  title,
  description,
  children,
  className,
  footer,
}: SettingsSectionLayoutProps) {
  return (
    <div className={cn("space-y-3", className)}>
      <header className="border-b border-[var(--color-border)] pb-4">
        <h2 className="text-2xl font-semibold text-text-primary">{title}</h2>
        <p className="text-sm mt-1 text-text-secondary">{description}</p>
      </header>
      <div className="space-y-3">{children}</div>
      {footer}
    </div>
  );
}
