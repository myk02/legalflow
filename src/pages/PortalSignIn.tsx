import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { SignInButton } from "@clerk/clerk-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Scale, MessageSquare, FileText, CalendarClock, ArrowLeft } from "lucide-react";

export default function PortalSignIn() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <Helmet>
        <title>Client Portal Sign In — LegalFlow</title>
        <meta
          name="description"
          content="Sign in to the LegalFlow client portal to track your case, message your legal team, and share documents."
        />
      </Helmet>

      <Card className="w-full max-w-md legal-panel legal-panel--static border shadow-sm">
        <CardContent className="p-8 text-center space-y-6">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-accent)]/10">
            <Scale className="h-7 w-7" style={{ color: "var(--color-accent)" }} />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight">Client Portal</h1>
            <p className="text-sm text-muted-foreground">
              Track your case progress, message your legal team, share documents,
              and book meetings — all in one place.
            </p>
          </div>

          <ul className="text-left text-sm space-y-2.5 mx-auto max-w-xs">
            <li className="flex items-center gap-2.5">
              <MessageSquare className="h-4 w-4 shrink-0" style={{ color: "var(--color-accent)" }} />
              Secure messaging with your attorney
            </li>
            <li className="flex items-center gap-2.5">
              <FileText className="h-4 w-4 shrink-0" style={{ color: "var(--color-accent)" }} />
              Live case updates and shared documents
            </li>
            <li className="flex items-center gap-2.5">
              <CalendarClock className="h-4 w-4 shrink-0" style={{ color: "var(--color-accent)" }} />
              Self-schedule meetings and calls
            </li>
          </ul>

          <SignInButton mode="modal">
            <Button size="lg" className="w-full legal-btn-primary border-0 h-11">
              Sign in to the portal
            </Button>
          </SignInButton>

          <p className="text-xs text-muted-foreground">
            Use the email address your law firm has on file. No portal access yet?
            Ask your attorney to send an invite.
          </p>

          <Button variant="ghost" size="sm" asChild className="text-muted-foreground">
            <Link to="/">
              <ArrowLeft className="mr-1 h-3.5 w-3.5" /> Back to home
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
