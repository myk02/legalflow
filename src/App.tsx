import { lazy, Suspense, useEffect } from "react";
import {
  ClerkLoaded,
  ClerkLoading,
  ClerkProvider,
  RedirectToSignIn,
  SignedIn,
  SignedOut,
  useAuth,
  useUser,
} from "@clerk/clerk-react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { createClerkAppearance } from "./lib/clerkAppearance";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import ErrorBoundary from "./components/ErrorBoundary";
import * as Sentry from "@sentry/react";
import { identifyUser } from "./lib/sentry";
import LoadingSpinner from "./components/LoadingSpinner";
import EnhancedLayout from "./components/EnhancedLayout";
import { clerkPublishableKey, hasValidConfig } from "./lib/config";

if (import.meta.env.MODE === 'production') {
  if (!hasValidConfig) {
    console.error("Missing or invalid required env vars:", {
      VITE_CLERK_PUBLISHABLE_KEY: Boolean(clerkPublishableKey),
      VITE_CONVEX_URL: Boolean(import.meta.env.VITE_CONVEX_URL),
    });
  }
}
import { getConvexClient } from "./lib/convexClient";
import ConfigError from "./components/ConfigError";
import { HelmetProvider } from "react-helmet-async";
import { ThemeProvider, useTheme } from "./components/theme-provider";
import CommandPalette from "./components/CommandPalette";
import KeyboardShortcuts from "./components/KeyboardShortcuts";
import { PWAInstallPrompt } from "./components/PWAInstallPrompt";
import { PWAUpdateNotification } from "./components/PWAUpdateNotification";
import { OfflineIndicator } from "./components/OfflineIndicator";
import { SkipLink } from "./components/SkipLink";
import CookieConsent from "./components/CookieConsent";

import Dashboard from "./features/dashboard/Dashboard";
import Landing from "./pages/Landing";
import OnboardingFlow from "./features/onboarding/OnboardingFlow";

import { TrialGuard } from "./components/TrialGuard";

const Subscribe = lazy(() => import("./pages/Subscribe"));
const NotFound = lazy(() => import("./pages/NotFound"));
const GoogleOAuthCallback = lazy(() => import("./pages/GoogleOAuthCallback"));
const InviteAcceptPage = lazy(() => import("./pages/InviteAccept"));
const InvoicePayPage = lazy(() => import("./pages/InvoicePayPage"));

const IntakeCRM = lazy(() => import("./features/crm/EnhancedIntakeCRM"));
const MatterList = lazy(() => import("./features/matters/EnhancedMatterList"));
const Matters = lazy(() => import("./features/matters/Matters"));
const MatterDetail = lazy(() => import("./features/matters/MatterDetail"));
const ClientList = lazy(() => import("./features/clients/EnhancedClientList"));
const Clients = lazy(() => import("./features/clients/Clients"));
const ClientDetail = lazy(() => import("./features/clients/ClientDetail"));
const Calendar = lazy(() => import("./features/calendar/CalendarPage"));
const Billing = lazy(() => import("./features/billing/BillingPage"));
const PaymentReminders = lazy(() => import("./features/billing/PaymentRemindersPage"));
const PaymentReceipts = lazy(() => import("./features/billing/PaymentReceiptsPage"));
const Documents = lazy(() => import("./features/documents/Documents"));
const Settings = lazy(() => import("./features/settings/Settings"));

const SigningPage = lazy(() => import("./features/signing/SigningPage"));
const SignPage = lazy(() => import("./pages/signing/SignPage"));
const TrustPage = lazy(() => import("./features/trust/TrustPage"));
// SMS page hidden until a real gateway is integrated (see AUDIT_AND_PLAN.md Phase 7).
// const SMSMessagingPage = lazy(() => import("./features/messaging/SMSMessagingPage"));

const Reports = lazy(() => import("./features/reports/Reports"));
const ReportBuilder = lazy(() => import("./features/reports/ReportBuilder"));
const ReportLibrary = lazy(() => import("./features/reports/ReportLibrary"));
const ReportViewer = lazy(() => import("./features/reports/ReportViewer"));
const ReportScheduler = lazy(() => import("./features/reports/ReportScheduler"));
const ClientPortal = lazy(() => import("./features/portal/EnhancedClientPortal"));
const Intake = lazy(() => import("./features/crm/Intake"));
const SearchPage = lazy(() => import("./features/search/AdvancedSearch").then(m => ({ default: m.AdvancedSearch })));
const TaskTemplateManager = lazy(() =>
  import("./features/tasks/TaskTemplateManager").then(m => ({ default: m.TaskTemplateManager }))
);

const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const TermsOfService = lazy(() => import("./pages/TermsOfService"));
const Demo = lazy(() => import("./pages/Demo"));
const Accessibility = lazy(() => import("./pages/Accessibility"));
const Pricing = lazy(() => import("./pages/Pricing"));
const AIDashboard = lazy(() => import("./pages/AIDashboard"));
const Blog = lazy(() => import("./pages/Blog"));
const BlogArticle = lazy(() => import("./pages/BlogArticle"));
const PortalSignInLazy = lazy(() => import("./pages/PortalSignIn"));

const SentryUserContext = () => {
  const { user } = useUser();
  useEffect(() => {
    identifyUser({
      id: user?.id ?? null,
      name: user?.fullName ?? null,
      email: user?.primaryEmailAddress?.emailAddress ?? null,
    });
  }, [user]);
  return null;
};

const AuthLoadingScreen = () => (
  <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
    <LoadingSpinner size="lg" text="Loading..." />
  </div>
);

const resolveTheme = (theme: "light" | "dark" | "system"): "light" | "dark" => {
  if (theme === "system") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return theme;
};

const AppWithClerk = () => {
  const { theme } = useTheme();
  const resolved = resolveTheme(theme);
  const appearance = createClerkAppearance(resolved);
  const convexClient = getConvexClient()!;

  return (
    <ClerkProvider
      publishableKey={clerkPublishableKey}
      appearance={appearance}
    >
      <SentryUserContext />
      <ConvexProviderWithClerk client={convexClient} useAuth={useAuth}>
        <TooltipProvider>
          <Toaster />
          <BrowserRouter
            future={{
              v7_startTransition: true,
              v7_relativeSplatPath: true,
            }}
          >
            <SkipLink />
            <CookieConsent />
            <KeyboardShortcuts />
            <PWAInstallPrompt />
            <PWAUpdateNotification />
            <OfflineIndicator />

            <ClerkLoading>
              <AuthLoadingScreen />
            </ClerkLoading>
            <ClerkLoaded>
              <HelmetProvider>
                <Routes>
                  <Route path="/sign/:token" element={
                    <Suspense fallback={<LoadingSpinner size="lg" />}>
                      <SignPage />
                    </Suspense>
                  } />
                  <Route path="/invite/:token" element={
                    <Suspense fallback={<LoadingSpinner size="lg" />}>
                      <InviteAcceptPage />
                    </Suspense>
                  } />
                  <Route path="/billing/invoice/:token/pay" element={
                    <Suspense fallback={<LoadingSpinner size="lg" />}>
                      <InvoicePayPage />
                    </Suspense>
                  } />

                  {/* Public content pages — reachable whether signed in or out */}
                  <Route path="/demo" element={
                    <Suspense fallback={<LoadingSpinner size="lg" />}>
                      <Demo />
                    </Suspense>
                  } />
                  <Route path="/pricing" element={
                    <Suspense fallback={<LoadingSpinner size="lg" />}>
                      <Pricing />
                    </Suspense>
                  } />
                  <Route path="/accessibility" element={
                    <Suspense fallback={<LoadingSpinner size="lg" />}>
                      <Accessibility />
                    </Suspense>
                  } />
                  <Route path="/blog" element={
                    <Suspense fallback={<LoadingSpinner size="lg" />}>
                      <Blog />
                    </Suspense>
                  } />
                  <Route path="/blog/:slug" element={
                    <Suspense fallback={<LoadingSpinner size="lg" />}>
                      <BlogArticle />
                    </Suspense>
                  } />
                  <Route path="/privacy" element={
                    <Suspense fallback={<LoadingSpinner size="lg" />}>
                      <PrivacyPolicy />
                    </Suspense>
                  } />
                  <Route path="/terms" element={
                    <Suspense fallback={<LoadingSpinner size="lg" />}>
                      <TermsOfService />
                    </Suspense>
                  } />
                  <Route path="*" element={
                    <>
                      <SignedIn>
                        <CommandPalette />
                        <Routes>
                          <Route path="/subscribe" element={
                            <Suspense fallback={<LoadingSpinner size="lg" />}>
                              <Subscribe />
                            </Suspense>
                          } />

                          <Route
                            path="/onboarding"
                            element={
                              <TrialGuard>
                                <OnboardingFlow />
                              </TrialGuard>
                            }
                          />

                          <Route path="/base" element={<Navigate to="/" replace />} />

                          <Route element={<TrialGuard><EnhancedLayout /></TrialGuard>}>
                            <Route index element={<Dashboard />} />
                            <Route path="intake" element={<IntakeCRM />} />
                            <Route path="matters" element={<MatterList />} />
                            <Route path="matters/new" element={<Matters />} />
                            <Route path="matters/:id" element={<MatterDetail />} />
                            <Route path="clients" element={<ClientList />} />
                            <Route path="clients/new" element={<Clients />} />
                            <Route path="clients/:id" element={<ClientDetail />} />
                            <Route path="calendar" element={<Calendar />} />
                            <Route path="billing" element={<Billing />} />
                            <Route path="billing/reminders" element={<PaymentReminders />} />
                            <Route path="billing/receipts" element={<PaymentReceipts />} />
                            <Route path="documents" element={<Documents />} />
                            <Route path="settings" element={<Settings />} />
                            <Route path="settings/:section" element={<Settings />} />

                            <Route path="reports" element={<Reports />} />
                            <Route path="reports/builder" element={<ReportBuilder />} />
                            <Route path="reports/library" element={<ReportLibrary />} />
                            <Route path="reports/view/:reportId" element={<ReportViewer />} />
                            <Route path="reports/schedule/:reportId" element={<ReportScheduler />} />
                            <Route path="analytics" element={<Navigate to="/reports" replace />} />
                            <Route path="esignatures" element={<SigningPage />} />
                            <Route path="trust-accounting" element={<TrustPage />} />
                            <Route path="payments" element={<Navigate to="/billing?tab=payments" replace />} />
                            <Route path="sms" element={<Navigate to="/clients" replace />} />
                            <Route path="ai" element={<AIDashboard />} />
                            <Route path="team" element={<Navigate to="/settings/team" replace />} />

                            <Route path="search" element={<SearchPage />} />
                            <Route path="portal" element={<ClientPortal />} />

                            <Route path="auth/google/callback" element={<GoogleOAuthCallback />} />

                            <Route path="leads" element={<Navigate to="/intake" replace />} />
                            <Route path="case-status" element={<Navigate to="/matters" replace />} />
                            <Route path="dashboard" element={<Navigate to="/" replace />} />
                            <Route path="matter-list" element={<Navigate to="/matters" replace />} />
                            <Route path="time-entry" element={<Navigate to="/billing" replace />} />
                            <Route path="tasks" element={<Navigate to="/matters?tab=tasks" replace />} />
                            <Route path="task-templates" element={<TaskTemplateManager />} />
                            <Route path="documents/automation" element={<Navigate to="/documents?tab=ai" replace />} />
                            <Route path="deadlines" element={<Navigate to="/calendar" replace />} />
                            <Route path="analytics/advanced" element={<Navigate to="/reports" replace />} />

                            <Route path="*" element={<NotFound />} />
                          </Route>
                        </Routes>
                      </SignedIn>
                      <SignedOut>
                        <Routes>
                          <Route path="/" element={<Landing />} />
                          <Route path="/base" element={<Landing />} />
                          <Route path="/portal" element={
                            <Suspense fallback={<LoadingSpinner size="lg" />}>
                              <PortalSignInLazy />
                            </Suspense>
                          } />
                          <Route path="/intake" element={
                            <Suspense fallback={<LoadingSpinner size="lg" />}>
                              <Intake />
                            </Suspense>
                          } />
                          <Route path="/auth/google/callback" element={
                            <Suspense fallback={<LoadingSpinner size="lg" />}>
                              <GoogleOAuthCallback />
                            </Suspense>
                          } />
                          <Route path="*" element={<RedirectToSignIn />} />
                        </Routes>
                      </SignedOut>
                    </>
                  } />
                </Routes>
              </HelmetProvider>
            </ClerkLoaded>
          </BrowserRouter>
        </TooltipProvider>
      </ConvexProviderWithClerk>
    </ClerkProvider>
  );
};

const App = () => {
  if (!hasValidConfig) {
    return (
      <ErrorBoundary>
        <ConfigError />
      </ErrorBoundary>
    );
  }

  return (
    <ThemeProvider>
      <Sentry.ErrorBoundary fallback={<div>Something went wrong</div>} showDialog>
        <ErrorBoundary>
          <AppWithClerk />
        </ErrorBoundary>
      </Sentry.ErrorBoundary>
    </ThemeProvider>
  );
};

export default App;
