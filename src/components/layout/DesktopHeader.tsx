import { useLocation, useNavigate } from "react-router-dom";
import { useUser } from "@clerk/clerk-react";
import { Bell, Menu, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import GlobalTimer from "../GlobalTimer";
import { TrialBadge } from "../TrialBadge";
import { AccountMenu } from "../AccountMenu";
import { AIAgentButton } from "@/features/ai/AIAgentButton";

interface DesktopHeaderProps {
  onToggleSidebar?: () => void;
  sidebarCollapsed?: boolean;
}

const PAGE_TITLES: Record<string, string> = {
  "/": "Dashboard",
  "/matters": "Cases",
  "/clients": "Clients",
  "/calendar": "Calendar",
  "/intake": "Intake & CRM",
  "/billing": "Billing",
  "/documents": "Documents",
  "/reports": "Reports",
  "/settings": "Settings",
  "/portal": "Client Portal",
  "/ai": "AI Command Center",
  "/esignatures": "E-Signatures",
  "/trust-accounting": "Trust Accounting",
  "/sms": "SMS Messaging",
  "/search": "Search",
};

function getPageTitle(pathname: string): string {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname];
  const base = "/" + pathname.split("/").filter(Boolean)[0];
  return PAGE_TITLES[base] ?? "LegalSuite";
}

export const DesktopHeader = ({ onToggleSidebar, sidebarCollapsed }: DesktopHeaderProps) => {
  const { pathname } = useLocation();
  const { user } = useUser();
  const navigate = useNavigate();
  const title = getPageTitle(pathname);
  const displayName = user?.fullName ?? user?.firstName ?? "Account";
  const role = (user?.publicMetadata?.role as string | undefined) ?? "Managing Partner";

  return (
    <header className="legal-topnav sticky top-0 z-10 flex items-center justify-between gap-2 px-4">
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 -ml-1 shrink-0"
          onClick={onToggleSidebar}
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <Menu className="h-4 w-4" />
        </Button>
        <h1 className="legal-page-title shrink-0 hidden md:block">{title}</h1>
      </div>

      <button
        type="button"
        onClick={() => {
          document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true }));
        }}
        className="legal-search-pill flex-1 mx-4 max-w-xl"
        aria-label="Open search"
      >
        <Search className="h-4 w-4 shrink-0" />
        <span>Search anything...</span>
        <span className="ml-auto flex items-center gap-0.5 text-[10px] font-mono opacity-60">
          <span>⌘</span>
          <span>K</span>
        </span>
      </button>

      <div className="flex items-center gap-2 shrink-0">
        <AIAgentButton variant="icon" />
        <GlobalTimer />
        <TrialBadge />
        <button
          type="button"
          className="relative p-2 rounded-full hover:bg-[var(--color-bg)] transition-colors"
          aria-label="Notifications"
          onClick={() => navigate("/settings/notifications")}
        >
          <Bell className="h-5 w-5" style={{ color: "var(--color-text-secondary)" }} />
        </button>
        <div className="h-8 w-px bg-[var(--color-border)]" />
        <div className="flex items-center gap-2">
          <AccountMenu avatarClassName="h-9 w-9 ring-2 ring-[var(--color-border)]" />
          <div className="hidden lg:block min-w-0 max-w-[140px]">
            <p className="text-sm font-medium truncate" style={{ color: "var(--color-text-primary)" }}>
              {displayName}
            </p>
            <p className="text-xs truncate" style={{ color: "var(--color-text-secondary)" }}>
              {role}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
};
