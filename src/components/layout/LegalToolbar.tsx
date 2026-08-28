import type { ReactNode } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";

interface LegalToolbarProps {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  children?: ReactNode;
}

const Row = "div" as keyof JSX.IntrinsicElements;

export function LegalToolbar({
  search,
  onSearchChange,
  searchPlaceholder = "Search…",
  children,
}: LegalToolbarProps) {
  const Wrapper = Row;
  const Inner = Row;
  const Filters = Row;

  return (
    <section className="legal-panel legal-panel--static legal-toolbar">
      <Wrapper className="legal-panel-body pt-4 pb-4">
        <Inner className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {onSearchChange !== undefined && (
            <Wrapper className="relative flex-1 min-w-[200px]">
              <Search
                className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                style={{ color: "var(--color-text-secondary)" }}
              />
              <Input
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="pl-9 border-[var(--color-border)] bg-[var(--color-bg)]"
              />
            </Wrapper>
          )}
          {children && (
            <Filters className="flex flex-wrap items-center gap-2 sm:justify-end">{children}</Filters>
          )}
        </Inner>
      </Wrapper>
    </section>
  );
}
