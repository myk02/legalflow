import { Link, useNavigate } from "react-router-dom";
import { AccountMenu } from "@/components/AccountMenu";
import { Menu, Scale, Search } from "lucide-react";
import GlobalTimer from "../GlobalTimer";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import ThemeToggle from "../ThemeToggle";

interface NavItem {
  path: string;
  label: string;
  icon: LucideIcon;
  description?: string;
  color: string;
}

interface NavSections {
  main: NavItem[];
  secondary: NavItem[];
  settings: NavItem[];
}

export interface MobileHeaderProps {
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  navSections: NavSections;
  pathname: string;
  isActiveRoute: (path: string) => boolean;
}

const sectionLabel: Record<string, string> = {
  main: "Main",
  secondary: "More",
  settings: "Settings",
};

export const MobileHeader = ({
  mobileMenuOpen,
  setMobileMenuOpen,
  navSections,
  pathname,
  isActiveRoute,
}: MobileHeaderProps) => {
  const navigate = useNavigate();

  const renderLink = (item: NavItem) => {
    const Icon = item.icon;
    const isActive = isActiveRoute(item.path);

    return (
      <Link
        key={item.path}
        to={item.path}
        aria-current={isActive ? "page" : undefined}
        onClick={() => setMobileMenuOpen(false)}
        className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition-all ${
          isActive
            ? "bg-accent/15 text-foreground font-semibold"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        }`}
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span>{item.label}</span>
      </Link>
    );
  };

  return (
    <header className="sticky top-0 z-50 flex h-14 items-center justify-between border-b border-border bg-background/85 px-4 backdrop-blur-xl">
      <div className="flex items-center gap-2">
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="h-9 w-9 -ml-2" aria-label="Open navigation menu">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-0 bg-background border-r border-border">
            <div className="flex h-16 items-center gap-2.5 border-b border-border px-5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-accent to-[#b8872a] shadow-gold">
                <Scale className="h-4 w-4 text-white" />
              </div>
              <span className="logo-text text-base font-semibold">LegalFlow</span>
            </div>
            <ScrollArea className="flex-1 h-[calc(100%-3.5rem-4rem)]">
              <div className="p-2 space-y-2">
                {(["main", "secondary", "settings"] as const).map((section) => {
                  const items = navSections[section];
                  if (items.length === 0) return null;

                  return (
                    <div key={section}>
                      {section !== "main" && <Separator className="mb-3" />}
                      <div className="space-y-0.5">
                        <h3 className="px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          {sectionLabel[section]}
                        </h3>
                        {items.map(renderLink)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
            <div className="absolute bottom-0 left-0 right-0 p-2 border-t border-border bg-card">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground leading-snug">
                  Account & sign out — tap your avatar in the top bar
                </p>
                <ThemeToggle />
              </div>
            </div>
          </SheetContent>
        </Sheet>
        
        <span className="text-base logo-text font-semibold">LegalFlow</span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <GlobalTimer compact />
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => navigate("/search")} aria-label="Search">
          <Search className="h-4 w-4" />
        </Button>
        <AccountMenu avatarClassName="h-7 w-7" buttonClassName="h-8 w-8" />
      </div>
    </header>
  );
};
