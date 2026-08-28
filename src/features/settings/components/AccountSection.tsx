/**
 * Account & security
 */

import { useClerk, useUser } from "@clerk/clerk-react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ExternalLink, Key, Monitor, Shield, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { SettingsSectionLayout } from "./SettingsSectionLayout";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export const AccountSection = () => {
  const { user } = useUser();
  const { openUserProfile } = useClerk();
  const { toast } = useToast();
  const sessions = useQuery(api.security.listSessions);
  const revokeAllSessions = useMutation(api.security.revokeAllSessions);

  const initials = user?.firstName?.[0] || user?.primaryEmailAddress?.emailAddress?.[0]?.toUpperCase() || "U";

  const handleRevokeRecordedSessions = async () => {
    try {
      const result = await revokeAllSessions();
      toast({
        title: "Sessions signed out",
        description: result.revokedCount > 0 ? `${result.revokedCount} session(s) were signed out.` : "No active recorded sessions were found.",
      });
    } catch (error) {
      console.error("Failed to sign out sessions:", error);
      toast({ title: "Could not sign out sessions", description: "Please try again.", variant: "destructive" });
    }
  };

  const TableRow = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <tr className="border-b border-[var(--color-border)] last:border-b-0">
      <td className="py-3 px-4 w-1/3 align-top">
        <label className="text-sm font-medium" style={{ color: "var(--color-text-primary)" }}>{label}</label>
      </td>
      <td className="py-3 px-4">{children}</td>
    </tr>
  );

  return (
    <SettingsSectionLayout
      title="Account & security"
      description="Manage your sign-in credentials through Clerk. Password and two-factor authentication are handled in your account portal."
    >
      <div className="legal-panel legal-panel--static overflow-hidden">
        <div className="legal-panel-header">
          <div>
            <h3 className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>Your account</h3>
            <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>Profile information from your sign-in provider</p>
          </div>
        </div>
        <div className="legal-panel-body pt-0">
          <table className="w-full">
            <tbody>
              <TableRow label="Profile">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={user?.imageUrl} alt={user?.fullName ?? "Account"} />
                    <AvatarFallback>{initials}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="font-medium truncate" style={{ color: "var(--color-text-primary)" }}>{user?.fullName ?? "User"}</p>
                    <p className="text-sm truncate" style={{ color: "var(--color-text-secondary)" }}>{user?.primaryEmailAddress?.emailAddress}</p>
                  </div>
                  <Button type="button" onClick={() => openUserProfile()} className="ml-auto shrink-0">
                    <User className="h-4 w-4 mr-2" />
                    Open account portal
                    <ExternalLink className="h-3.5 w-3.5 ml-2 opacity-60" />
                  </Button>
                </div>
              </TableRow>
              <TableRow label="Password & 2FA">
                <div className="space-y-3">
                  <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>Change your password or enable 2FA in the Clerk account portal.</p>
                  <Button variant="outline" type="button" onClick={() => openUserProfile()}>
                    <Key className="h-4 w-4 mr-2" />
                    Manage password & 2FA
                  </Button>
                </div>
              </TableRow>
            </tbody>
          </table>
        </div>
      </div>

      <div className="legal-panel legal-panel--static overflow-hidden">
        <div className="legal-panel-header">
          <div>
            <h3 className="text-sm font-semibold flex items-center gap-3" style={{ color: "var(--color-text-primary)" }}>
              <Monitor className="h-4 w-4" style={{ color: "var(--color-text-secondary)" }} />
              Active sessions
            </h3>
            <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>Devices where you are currently signed in to LegalFlow.</p>
          </div>
        </div>
        <div className="legal-panel-body pt-0">
          {sessions === undefined ? (
            <p className="text-sm py-2" style={{ color: "var(--color-text-secondary)" }}>Loading sessions...</p>
          ) : sessions.length === 0 ? (
            <p className="text-sm py-2" style={{ color: "var(--color-text-secondary)" }}>No session data available.</p>
          ) : (
            <table className="w-full">
              <tbody>
                {sessions.map((session) => (
                  <tr key={session._id} className="border-b border-[var(--color-border)] last:border-b-0">
                    <td className="py-3 px-4">
                      <p className="text-sm font-medium truncate" style={{ color: "var(--color-text-primary)" }}>{session.device}</p>
                      <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>{session.isCurrent ? "This device" : session.location || "Other device"}</p>
                    </td>
                    <td className="py-3 px-4 w-24 text-right">
                      {session.isCurrent && <Badge variant="secondary">Current</Badge>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div className="flex justify-end mt-4">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm" disabled={!sessions?.length}>Sign out recorded sessions</Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Sign out recorded sessions?</AlertDialogTitle>
                  <AlertDialogDescription>This will revoke active sessions recorded for your account. You may need to sign in again on affected devices.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleRevokeRecordedSessions}>Sign out sessions</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </div>

      <Alert>
        <Shield className="h-4 w-4" />
        <AlertTitle>Security tip</AlertTitle>
        <AlertDescription>Use a strong, unique password and enable two-factor authentication in your account portal. Sign out of shared devices when you finish work.</AlertDescription>
      </Alert>
    </SettingsSectionLayout>
  );
};
