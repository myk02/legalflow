import { useState, useEffect } from "react";
import { useUser, useClerk } from "@clerk/clerk-react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Home,
  Briefcase,
  MessageSquare,
  FileText,
  DollarSign,
  Calendar,
  Settings,
  LogOut,
  Menu,
} from "lucide-react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { useIsMobile } from "@/hooks/use-mobile";
import PortalDashboard from "./PortalDashboard";
import PortalCases from "./PortalCases";
import SecureMessaging from "./SecureMessaging";
import DocumentSharing from "./DocumentSharing";
import PaymentPortal from "./PaymentPortal";
import AppointmentScheduler from "./AppointmentScheduler";
import PortalSettings from "./PortalSettings";

export default function EnhancedClientPortal() {
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();
  const isMobile = useIsMobile();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(
    () => typeof window === "undefined" || window.innerWidth >= 1024
  );

  const clientEmail = user?.primaryEmailAddress?.emailAddress || "";
  const clientName = user?.fullName || user?.firstName || "Client";
  const userImage = user?.imageUrl;

  const portalData = useQuery(api.portal.getClientPortalData);
  const portalDataEnhanced = useQuery(
    api.portalEnhanced.getEnhancedPortalData,
    portalData?.status === "ok" ? { clientId: portalData.client._id } : "skip"
  );
  const unreadMessages = portalDataEnhanced?.unreadMessages || 0;

  // Must define all hooks before any early returns
  // Online invoice payments via Paystack (M-PESA / card) now wired.
  const showPaymentsTab = true;

  useEffect(() => {
    if (!showPaymentsTab && activeTab === "payments") {
      setActiveTab("dashboard");
    }
  }, [activeTab, showPaymentsTab]);

  if (!isLoaded) return <LoadingSpinner />;
  if (!portalData) return <LoadingSpinner />;

  if (portalData.status === "unauthorized") {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-4">Access denied</h2>
          <p className="text-muted-foreground">
            You don't have access to the client portal. Please contact your attorney.
          </p>
        </div>
      </div>
    );
  }

  if (portalData.status === "missingEmail") {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-4">Email required</h2>
          <p className="text-muted-foreground">
            Please add an email address to your account to access the portal.
          </p>
        </div>
      </div>
    );
  }

  const client = portalData.client;
  const clientId = client._id;

  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: Home },
    { id: "cases", label: "My Cases", icon: Briefcase },
    { id: "messages", label: "Messages", icon: MessageSquare, badge: unreadMessages },
    { id: "documents", label: "Documents", icon: FileText },
    ...(showPaymentsTab ? [{ id: "payments", label: "Payments", icon: DollarSign }] : []),
    { id: "appointments", label: "Appointments", icon: Calendar },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="flex h-screen">
      {isMobile && sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30"
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside
        aria-label="Portal navigation"
        className={`bg-card border-r flex flex-col transition-all duration-300 overflow-hidden ${
          isMobile
            ? `fixed inset-y-0 left-0 z-40 w-64 ${
                sidebarOpen ? "translate-x-0" : "-translate-x-full"
              }`
            : sidebarOpen
              ? "w-64"
              : "w-0"
        }`}
      >
        <div className="p-2 flex-1">
          <div className="mb-8">
            <h1 className="text-xl font-bold">Client Portal</h1>
          </div>

          <div className="mb-8 pb-8 border-b">
            <div className="flex items-center gap-2 mb-2">
              <Avatar>
                <AvatarImage src={userImage} />
                <AvatarFallback>{clientName.charAt(0) || "?"}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{clientName}</p>
                <p className="text-xs text-muted-foreground truncate">{clientEmail}</p>
              </div>
            </div>
          </div>

          <nav className="space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    if (isMobile) setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-2 px-4 py-3 rounded-lg transition-colors ${
                    isActive
                      ? "bg-primary/10 text-primary font-medium"
                      : "hover:bg-muted"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="flex-1 text-left">{item.label}</span>
                  {item.badge ? (
                    <Badge variant={isActive ? "secondary" : "default"}>
                      {item.badge}
                    </Badge>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-2 border-t">
          <button
            className="w-full flex items-center gap-2 px-4 py-3 rounded-lg hover:bg-muted transition-colors text-red-600"
            onClick={() => signOut({ redirectUrl: "/" })}
          >
            <LogOut className="h-5 w-5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <header className="bg-card border-b px-6 py-4 sticky top-0 z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                aria-label={sidebarOpen ? "Close navigation" : "Open navigation"}
                aria-expanded={sidebarOpen}
                onClick={() => setSidebarOpen(!sidebarOpen)}
              >
                <Menu className="h-5 w-5" />
              </Button>
              <h2 className="text-xl font-semibold">
                {menuItems.find((item) => item.id === activeTab)?.label}
              </h2>
            </div>
          </div>
        </header>

        <div className="p-2">
          {activeTab === "dashboard" && (
            <PortalDashboard clientId={clientId} onNavigate={setActiveTab} />
          )}
          {activeTab === "cases" && <PortalCases clientId={clientId} />}
          {activeTab === "messages" && (
            <SecureMessaging clientId={clientId} isClient={true} />
          )}
          {activeTab === "documents" && <DocumentSharing clientId={clientId} />}
          {showPaymentsTab && activeTab === "payments" && (
            <PaymentPortal clientId={clientId} />
          )}
          {activeTab === "appointments" && <AppointmentScheduler clientId={clientId} />}
          {activeTab === "settings" && <PortalSettings clientId={clientId} />}
        </div>
      </main>
    </div>
  );
}
