import type { ComponentType } from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";
import { Menu, X, ChevronRight } from "lucide-react";

type MobileNavItem = {
  path: string;
  label: string;
  icon: ComponentType<{ className?: string; style?: React.CSSProperties }>;
  color?: string;
  isPrimary?: boolean; // Mark primary actions for bottom bar
};

interface MobileNavProps {
  items: MobileNavItem[];
  allItems?: MobileNavItem[]; // All navigation items including secondary
}

const getColorValue = (colorClass?: string) => {
  const colorMap: Record<string, string> = {
    'text-blue-500': '#3b82f6',
    'text-purple-500': '#a855f7',
    'text-amber-500': '#f59e0b',
    'text-green-500': '#22c55e',
    'text-cyan-500': '#06b6d4',
    'text-emerald-500': '#10b981',
    'text-orange-500': '#f97316',
    'text-indigo-500': '#6366f1',
    'text-slate-400': '#94a3b8',
  };
  return colorMap[colorClass || ''] || '#94a3b8';
};

const MobileNav = ({ items, allItems = [] }: MobileNavProps) => {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const moreButtonRef = useRef<HTMLButtonElement>(null);

  // Close the drawer on Escape and restore focus to the trigger.
  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        moreButtonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    drawerRef.current?.focus();
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  // Check if current path matches nav item (including sub-routes)
  const isActiveRoute = (path: string) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname.startsWith(path);
  };

  // Filter primary items (first 4) and secondary items (rest)
  const primaryItems = items.slice(0, 4);
  const secondaryItems = allItems.length > 0 ? allItems.slice(4) : items.slice(4);
  const hasSecondaryItems = secondaryItems.length > 0;

  return (
    <>
      {/* Overlay */}
      {menuOpen && (
        <div 
          className="lg:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-40 animate-in fade-in duration-200"
          onClick={() => setMenuOpen(false)}
        />
      )}

      {/* Side Menu for Secondary Items */}
      <div 
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="More options"
        tabIndex={-1}
        className={cn(
          "lg:hidden fixed top-0 right-0 bottom-0 w-72 bg-background border-l border-border shadow-2xl z-50 transition-transform duration-300 focus:outline-none",
          menuOpen ? "translate-x-0" : "translate-x-full"
        )}
      >
        {/* Menu Header */}
        <div className="h-14 flex items-center justify-between px-4 border-b border-border">
          <span className="text-sm font-semibold">More Options</span>
          <button
            type="button"
            aria-label="Close menu"
            className="h-8 w-8 flex items-center justify-center rounded-md hover:bg-accent"
            onClick={() => {
              setMenuOpen(false);
              moreButtonRef.current?.focus();
            }}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Secondary Navigation Items */}
        <div className="py-2 px-2">
          {secondaryItems.map((item) => {
            const Icon = item.icon;
            const isActive = isActiveRoute(item.path);
            const color = getColorValue(item.color);

            return (
              <Link
                key={item.path}
                to={item.path}
                aria-current={isActive ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
                className={cn(
                  "flex items-center gap-2 px-4 py-3 rounded-lg transition-all duration-200 group",
                  "min-h-[44px]",
                  isActive 
                    ? "bg-accent text-foreground" 
                    : "text-muted-foreground hover:bg-accent/50 hover:text-foreground active:scale-98"
                )}
                style={{ fontFamily: "inherit" }}
              >
                <Icon 
                  className="h-5 w-5 transition-all duration-200 flex-shrink-0" 
                  style={{
                    color: color,
                    opacity: isActive ? 1 : 0.7
                  }}
                />
                <span className="flex-1 text-sm font-medium">{item.label}</span>
                {isActive && <ChevronRight className="h-4 w-4 text-muted-foreground" />}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-lg border-t border-border shadow-lg z-50">
        <div 
          className="grid h-14 px-1"
          style={{ 
            gridTemplateColumns: hasSecondaryItems 
              ? `repeat(${primaryItems.length}, minmax(0, 1fr)) 56px`
              : `repeat(${primaryItems.length}, minmax(0, 1fr))`,
            paddingBottom: 'env(safe-area-inset-bottom, 0px)'
          }}
        >
          {/* Primary Navigation Items */}
          {primaryItems.map((item) => {
            const Icon = item.icon;
            const isActive = isActiveRoute(item.path);
            const color = getColorValue(item.color);
            
            return (
              <Link
                key={item.path}
                to={item.path}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 transition-all duration-200 touch-manipulation relative group rounded-lg",
                  "min-h-[44px]",
                  isActive 
                    ? "text-foreground" 
                    : "text-muted-foreground active:scale-95"
                )}
              >
                {/* Active indicator bar */}
                {isActive && (
                  <div 
                    className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-b-full"
                    style={{ backgroundColor: color }}
                  />
                )}
                
                {/* Icon */}
                <div className={cn(
                  "relative transition-transform duration-200",
                  isActive && "scale-105"
                )}>
                  <Icon 
                    className="h-5 w-5 transition-all duration-200" 
                    style={{
                      color: color,
                      opacity: isActive ? 1 : 0.65
                    }}
                  />
                </div>
                
                {/* Label */}
                <span className={cn(
                  "text-[9px] transition-all duration-200 tracking-wide",
                  isActive ? "font-semibold opacity-100" : "font-medium opacity-60"
                )}>
                  {item.label}
                </span>
              </Link>
            );
          })}

          {/* Menu Button for Secondary Items */}
          {hasSecondaryItems && (
            <button
              ref={moreButtonRef}
              aria-expanded={menuOpen}
              aria-haspopup="dialog"
              aria-label="More navigation options"
              onClick={() => setMenuOpen(!menuOpen)}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 transition-all duration-200 touch-manipulation relative group rounded-lg",
                "min-h-[44px]",
                menuOpen ? "text-foreground bg-accent" : "text-muted-foreground active:scale-95"
              )}
            >
              <div className={cn(
                "relative transition-transform duration-200",
                menuOpen && "scale-105"
              )}>
                <Menu className="h-5 w-5 transition-all duration-200" />
              </div>
              <span className={cn(
                "text-[9px] transition-all duration-200 tracking-wide",
                menuOpen ? "font-semibold opacity-100" : "font-medium opacity-60"
              )}>
                More
              </span>
            </button>
          )}
        </div>
      </nav>
    </>
  );
};

export default MobileNav;
