import { useState, useEffect, Suspense, lazy } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import MobileNav from "./MobileNav";
import { Sidebar } from "./layout/Sidebar";
import { DesktopHeader } from "./layout/DesktopHeader";
import { MobileHeader } from "./layout/MobileHeader";
import {
  navSections,
  mobileNavItems,
  portalNavSections,
  portalMobileNavItems,
} from "./layout/navData";
import LoadingSpinner from "./LoadingSpinner";
import RouteErrorBoundary from "@/components/RouteErrorBoundary";
// 350-line voice assistant ships in its own chunk — only loaded with the shell.
const VoiceAssistant = lazy(() => import("@/components/ui/voice-assistant"));

const EnhancedLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isLoaded: clerkLoaded, isSignedIn } = useAuth();
  const sessionInfo = useQuery(api.session.getSessionInfo);
  const userPrefs = useQuery(api.userPreferences.get);
  const toggleSidebar = useMutation(api.userPreferences.toggleSidebar);
  const removeFavorite = useMutation(api.userPreferences.removeFavorite);
  const updateLastActive = useMutation(api.team.updateLastActive);

  // Heartbeat the team "Last Active" column at most once every 5 minutes.
  useEffect(() => {
    if (!clerkLoaded || !isSignedIn) return;
    const KEY = "lf_last_active_ping";
    const last = Number(localStorage.getItem(KEY) ?? 0);
    if (Date.now() - last < 5 * 60 * 1000) return;
    localStorage.setItem(KEY, String(Date.now()));
    updateLastActive().catch(() => {
      // Best-effort only.
    });
  }, [clerkLoaded, isSignedIn, updateLastActive]);

  const sessionReady = sessionInfo !== undefined;
  const isPortalUser = sessionInfo?.portalAccess === true;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(userPrefs?.sidebarCollapsed || false);
  // Tablets (md–lg): render the desktop rail icon-only unless the user saved a preference
  const [isTablet, setIsTablet] = useState(() =>
    typeof window !== "undefined" &&
    window.matchMedia("(min-width: 768px) and (max-width: 1023px)").matches
  );

  useEffect(() => {
    const mql = window.matchMedia("(min-width: 768px) and (max-width: 1023px)");
    const onChange = () => setIsTablet(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  const hasSavedSidebarPref = userPrefs?.sidebarCollapsed !== undefined;
  const effectiveSidebarCollapsed = isTablet && !hasSavedSidebarPref ? true : sidebarCollapsed;

  // Update local state when user prefs change
  useEffect(() => {
    if (userPrefs?.sidebarCollapsed !== undefined) {
      setSidebarCollapsed(userPrefs.sidebarCollapsed);
    }
  }, [userPrefs?.sidebarCollapsed]);

  // Portal users: client portal only. Staff cannot browse /portal.
  useEffect(() => {
    if (!sessionReady || !sessionInfo?.authenticated) return;

    if (isPortalUser) {
      if (location.pathname !== "/portal") {
        navigate("/portal", { replace: true });
      }
      return;
    }

    if (location.pathname === "/portal" || location.pathname.startsWith("/portal/")) {
      navigate("/", { replace: true });
    }
  }, [sessionReady, sessionInfo?.authenticated, isPortalUser, location.pathname, navigate]);

  const handleToggleSidebar = async () => {
    const newState = !sidebarCollapsed;
    setSidebarCollapsed(newState);
    try {
      await toggleSidebar({ collapsed: newState });
    } catch (error) {
      console.error("Failed to save sidebar state:", error);
    }
  };

  const handleRemoveFavorite = async (itemType: string, itemId: string) => {
    try {
      await removeFavorite({ itemType, itemId });
    } catch (error) {
      console.error("Failed to remove favorite:", error);
    }
  };

  if (!clerkLoaded || !isSignedIn) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="text-center space-y-2">
          <div className="h-6 w-6 mx-auto border-2 border-foreground/20 border-t-foreground rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  const sidebarContent = isPortalUser ? portalNavSections : navSections;
  const mobileSidebarContent = isPortalUser ? portalMobileNavItems : mobileNavItems;

  const isActiveRoute = (path: string) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen bg-background font-sans text-foreground antialiased selection:bg-accent/20">
      {/* Desktop / Tablet Layout (icon rail by default on tablets) */}
      <div className="hidden md:flex h-screen overflow-hidden">
        <Sidebar
          sidebarCollapsed={effectiveSidebarCollapsed}
          onToggleSidebar={handleToggleSidebar}
          navSections={sidebarContent}
          userPrefs={userPrefs}
          onRemoveFavorite={handleRemoveFavorite}
          isPortalUser={isPortalUser}
          pathname={location.pathname}
        />
        <div
          className="flex-1 flex flex-col min-w-0 legal-app-main transition-[margin] duration-300 ease-in-out"
          style={{ marginLeft: effectiveSidebarCollapsed ? 72 : 264 }}
        >
          <DesktopHeader
            onToggleSidebar={handleToggleSidebar}
            sidebarCollapsed={sidebarCollapsed}
          />
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-[1400px] mx-auto legal-main-content animate-fade-in">
              <RouteErrorBoundary>
                <Suspense
                  fallback={
                    <div className="flex items-center justify-center min-h-[60vh]">
                      <LoadingSpinner size="lg" text="Loading..." />
                    </div>
                  }
                >
                  <Outlet />
                </Suspense>
              </RouteErrorBoundary>
            </div>
          </main>
        </div>
      </div>

      {/* Mobile Layout */}
      <div className="md:hidden">
        <MobileHeader
          mobileMenuOpen={mobileMenuOpen}
          setMobileMenuOpen={setMobileMenuOpen}
          navSections={sidebarContent}
          pathname={location.pathname}
          isActiveRoute={isActiveRoute}
        />
        <main className="pb-24 pt-4">
          <div className="max-w-[1400px] mx-auto legal-main-content animate-fade-in px-4">
            <RouteErrorBoundary>
              <Suspense
                fallback={
                  <div className="flex items-center justify-center min-h-[60vh]">
                    <LoadingSpinner size="lg" text="Loading..." />
                  </div>
                }
              >
                <Outlet />
              </Suspense>
            </RouteErrorBoundary>
          </div>
        </main>
        <MobileNav items={mobileSidebarContent} allItems={mobileSidebarContent} />
      </div>

      <Suspense fallback={null}>
        <VoiceAssistant />
      </Suspense>
    </div>
  );
};

export default EnhancedLayout;
