/**
 * Team Section - Enhanced
 * Invite colleagues, manage roles, copy invite links, bulk invite, search members
 */

import { useState, useCallback } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  CalendarClock,
  Crown,
  Loader2,
  Mail,
  RefreshCcw,
  Send,
  Trash2,
  UserPlus,
  Users,
  Search,
  Copy,
  Link as LinkIcon,
  Clock,
  UserCog,
  Shield,
  Eye,
  FileText,
  DollarSign,
  Settings as SettingsIcon,
  ArrowRightLeft,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { SettingsSectionLayout } from "./SettingsSectionLayout";
import type { Id } from "@convex/_generated/dataModel";

type TeamMember = {
  _id: Id<"teamMembers"> | string;
  userId: string;
  name: string;
  email: string;
  role: string;
  status?: string;
  joinedAt?: number;
  lastActiveAt?: number;
  invitedBy?: string;
};

type PendingInvitation = {
  _id: Id<"teamInvitations">;
  email: string;
  role: string;
  invitedAt: number;
  expiresAt: number;
  status?: string;
  expired?: boolean;
  token?: string;
};

const ROLE_CONFIG: Record<string, { label: string; icon: React.ReactNode; color: string; permissions: string[] }> = {
  owner: {
    label: "Owner",
    icon: <Crown className="h-3 w-3" />,
    color: "text-amber-400",
    permissions: ["Full access to all data", "Manage billing & subscription", "Transfer ownership", "Manage team & roles"],
  },
  admin: {
    label: "Admin",
    icon: <Shield className="h-3 w-3" />,
    color: "text-blue-400",
    permissions: ["Manage clients & matters", "Manage billing", "Manage team members", "Access all settings"],
  },
  member: {
    label: "Member",
    icon: <Users className="h-3 w-3" />,
    color: "text-green-400",
    permissions: ["Day-to-day case work", "Client management", "Document handling", "Calendar & appointments"],
  },
  guest: {
    label: "Guest",
    icon: <Eye className="h-3 w-3" />,
    color: "text-gray-400",
    permissions: ["Read-only access", "View assigned matters", "Limited client info"],
  },
};

const formatRelative = (timestamp: number) => {
  const now = Date.now();
  const diff = now - timestamp;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(timestamp);
};

const formatDate = (timestamp: number) =>
  new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(timestamp);

export const TeamSection = () => {
  const { toast } = useToast();
  const members = useQuery(api.team.listMembers, {});
  const invitations = useQuery(api.team.listInvitations);
  const myMembership = useQuery(api.team.getMyMembership);

  const inviteMember = useMutation(api.team.inviteMember);
  const bulkInviteMutation = useMutation(api.team.bulkInvite);
  const removeMember = useMutation(api.team.removeMember);
  const updateMemberRole = useMutation(api.team.updateMemberRole);
  const cancelInvitation = useMutation(api.team.cancelInvitation);
  const resendInvitation = useMutation(api.team.resendInvitation);
  const transferOwnership = useMutation(api.team.transferOwnership);

  const [activeTab, setActiveTab] = useState("members");
  const [searchQuery, setSearchQuery] = useState("");
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [bulkInviteDialogOpen, setBulkInviteDialogOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState({ email: "", role: "member", message: "" });
  const [bulkInviteText, setBulkInviteText] = useState("");
  const [bulkInviteRole, setBulkInviteRole] = useState("member");
  const [isInviting, setIsInviting] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<TeamMember | null>(null);
  const [updatingMemberId, setUpdatingMemberId] = useState<string | null>(null);
  const [busyInvitationId, setBusyInvitationId] = useState<string | null>(null);
  const [transferDialogOpen, setTransferDialogOpen] = useState(false);
  const [transferTargetId, setTransferTargetId] = useState("");
  const [isTransferring, setIsTransferring] = useState(false);

  const isOwner = myMembership?.role === "owner";

  const handleInvite = async () => {
    const email = inviteForm.email.trim().toLowerCase();
    if (!email) {
      toast({ title: "Email is required", variant: "destructive" });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast({ title: "Invalid email address", description: "Enter a valid email before sending the invitation.", variant: "destructive" });
      return;
    }
    setIsInviting(true);
    try {
      await inviteMember({ email, role: inviteForm.role, message: inviteForm.message.trim() || undefined });
      toast({
        title: "Invitation created",
        description: `An invitation email is on its way to ${email}. You can also copy the invite link below as a backup.`,
      });
      setInviteDialogOpen(false);
      setInviteForm({ email: "", role: "member", message: "" });
    } catch (error) {
      toast({ title: "Could not send invitation", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
    } finally {
      setIsInviting(false);
    }
  };

  const handleBulkInvite = async () => {
    const lines = bulkInviteText.split("\n").filter((l) => l.trim());
    if (lines.length === 0) {
      toast({ title: "No emails entered", variant: "destructive" });
      return;
    }
    const invitations = lines.map((line) => {
      const parts = line.split(",").map((p) => p.trim());
      return { email: parts[0], role: parts[1] || bulkInviteRole, message: parts[2] || undefined };
    });

    setIsInviting(true);
    try {
      const result = await bulkInviteMutation({ invitations });
      toast({
        title: "Bulk invite complete",
        description: `${result.success} sent, ${result.skipped} skipped.`,
      });
      setBulkInviteDialogOpen(false);
      setBulkInviteText("");
    } catch (error) {
      toast({ title: "Bulk invite failed", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
    } finally {
      setIsInviting(false);
    }
  };

  const handleRoleChange = async (member: TeamMember, role: string) => {
    setUpdatingMemberId(member.userId);
    try {
      await updateMemberRole({ userId: member.userId, role });
      toast({ title: "Role updated", description: `${member.name}'s role is now ${ROLE_CONFIG[role]?.label || role}.` });
    } catch (error) {
      toast({ title: "Could not update role", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
    } finally {
      setUpdatingMemberId(null);
    }
  };

  const handleRemoveMember = async () => {
    if (!memberToRemove) return;
    setUpdatingMemberId(memberToRemove.userId);
    try {
      await removeMember({ userId: memberToRemove.userId });
      toast({ title: "Member removed", description: `${memberToRemove.name} was removed.` });
      setMemberToRemove(null);
    } catch (error) {
      toast({ title: "Could not remove member", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
    } finally {
      setUpdatingMemberId(null);
    }
  };

  const handleResendInvitation = async (invitation: PendingInvitation) => {
    setBusyInvitationId(invitation._id);
    try {
      await resendInvitation({ invitationId: invitation._id });
      toast({ title: "Invitation resent", description: `A fresh invitation email was sent to ${invitation.email}.` });
    } catch (error) {
      toast({ title: "Could not resend invitation", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
    } finally {
      setBusyInvitationId(null);
    }
  };

  const handleCancelInvitation = async (invitation: PendingInvitation) => {
    setBusyInvitationId(invitation._id);
    try {
      await cancelInvitation({ invitationId: invitation._id });
      toast({ title: "Invitation cancelled", description: `${invitation.email} can no longer use that invite.` });
    } catch (error) {
      toast({ title: "Could not cancel invitation", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
    } finally {
      setBusyInvitationId(null);
    }
  };

  const handleTransferOwnership = async () => {
    if (!transferTargetId) return;
    setIsTransferring(true);
    try {
      await transferOwnership({ newOwnerId: transferTargetId });
      toast({ title: "Ownership transferred", description: "The team ownership has been transferred successfully." });
      setTransferDialogOpen(false);
      setTransferTargetId("");
    } catch (error) {
      toast({ title: "Transfer failed", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
    } finally {
      setIsTransferring(false);
    }
  };

  const copyInviteLink = useCallback((invitation: PendingInvitation) => {
    const baseUrl = window.location.origin;
    const inviteUrl = `${baseUrl}/invite/${invitation.token}`;
    navigator.clipboard.writeText(inviteUrl).then(() => {
      toast({ title: "Link copied", description: "The invite link has been copied to your clipboard." });
    }).catch(() => {
      toast({ title: "Copy failed", description: "Could not copy the link to clipboard.", variant: "destructive" });
    });
  }, [toast]);

  const filteredMembers = (members as TeamMember[] | undefined)?.filter((m) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      (m.name ?? "").toLowerCase().includes(q) ||
      (m.email ?? "").toLowerCase().includes(q) ||
      (m.role ?? "").toLowerCase().includes(q)
    );
  }) ?? [];

  const pendingInvitations = (invitations as PendingInvitation[] | undefined)?.filter((i) => i.status === "pending") ?? [];
  const expiredInvitations = (invitations as PendingInvitation[] | undefined)?.filter((i) => i.status === "expired" || (i.status === "pending" && i.expired)) ?? [];

  return (
    <SettingsSectionLayout title="Team" description="Invite colleagues and manage who can access your firm's workspace.">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <TabsList>
            <TabsTrigger value="members" className="flex items-center gap-3">
              <Users className="h-4 w-4" />
              Members
              {members !== undefined && <Badge variant="secondary" className="ml-1 text-xs">{members.length}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="invitations" className="flex items-center gap-3">
              <CalendarClock className="h-4 w-4" />
              Invitations
              {pendingInvitations.length > 0 && <Badge variant="secondary" className="ml-1 text-xs">{pendingInvitations.length}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="roles" className="flex items-center gap-3">
              <Shield className="h-4 w-4" />
              Roles
            </TabsTrigger>
          </TabsList>

          {activeTab === "members" && (
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4" style={{ color: "var(--color-text-secondary)" }} />
                <Input
                  type="search"
                  placeholder="Search members..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 h-9 w-56"
                />
              </div>
              <Button size="sm" onClick={() => setInviteDialogOpen(true)}>
                <UserPlus className="h-4 w-4 mr-2" />
                Invite
              </Button>
              <Button size="sm" variant="outline" onClick={() => setBulkInviteDialogOpen(true)}>
                <Users className="h-4 w-4 mr-2" />
                Bulk
              </Button>
            </div>
          )}

          {activeTab === "invitations" && (
            <div className="flex items-center gap-3">
              <Button size="sm" onClick={() => setInviteDialogOpen(true)}>
                <UserPlus className="h-4 w-4 mr-2" />
                Invite member
              </Button>
            </div>
          )}
        </div>

        <TabsContent value="members" className="mt-0">
          <div className="legal-panel legal-panel--static overflow-hidden">
            <div className="legal-panel-header">
              <div>
                <h3 className="text-sm font-semibold flex items-center gap-3" style={{ color: "var(--color-text-primary)" }}>
                  <Users className="h-4 w-4" style={{ color: "var(--color-text-secondary)" }} />
                  Team Members
                </h3>
                <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>
                  People with access to this workspace.
                </p>
              </div>
            </div>
            <div className="legal-panel-body pt-0">
              {members === undefined ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="h-5 w-5 animate-spin mr-2" />
                  <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>Loading team...</p>
                </div>
              ) : members.length === 0 ? (
                <div className="py-4 text-center">
                  <Users className="h-12 w-12 mx-auto mb-3 opacity-30" style={{ color: "var(--color-text-secondary)" }} />
                  <p className="text-sm font-medium" style={{ color: "var(--color-text-primary)" }}>No team members yet</p>
                  <p className="text-xs mt-1" style={{ color: "var(--color-text-secondary)" }}>Invite someone to collaborate.</p>
                  <Button size="sm" className="mt-4" onClick={() => setInviteDialogOpen(true)}>
                    <UserPlus className="h-4 w-4 mr-2" />
                    Invite member
                  </Button>
                </div>
              ) : filteredMembers.length === 0 ? (
                <div className="py-4 text-center">
                  <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>No members match your search.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                <table className="w-full min-w-[560px]">
                  <thead>
                    <tr className="border-b border-[var(--color-border)]">
                      <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wide" style={{ color: "var(--color-text-secondary)" }}>Member</th>
                      <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wide" style={{ color: "var(--color-text-secondary)" }}>Role</th>
                      <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wide hidden md:table-cell" style={{ color: "var(--color-text-secondary)" }}>Last Active</th>
                      <th className="w-48"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMembers.map((member) => {
                      const roleConfig = ROLE_CONFIG[member.role] ?? ROLE_CONFIG.member;
                      return (
                        <tr key={member._id} className="border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-bg)]/50 transition-colors">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <Avatar className="h-9 w-9">
                                <AvatarFallback className="text-sm font-medium" style={{ backgroundColor: "var(--color-bg)", color: "var(--color-text-primary)" }}>
                                  {(member.name ?? "U")[0]?.toUpperCase() || "U"}
                                </AvatarFallback>
                              </Avatar>
                              <div className="min-w-0">
                                <p className="text-sm font-medium flex items-center gap-3" style={{ color: "var(--color-text-primary)" }}>
                                  {member.name || "Unnamed"}
                                  {member.role === "owner" && (
                                    <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${roleConfig.color}`}>
                                      <Crown className="h-3 w-3 mr-0.5" />Owner
                                    </Badge>
                                  )}
                                </p>
                                <p className="text-xs flex items-center gap-1" style={{ color: "var(--color-text-secondary)" }}>
                                  <Mail className="h-3 w-3 shrink-0" />
                                  {member.email}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            {member.role !== "owner" ? (
                              <Select value={member.role} onValueChange={(role) => handleRoleChange(member, role)} disabled={updatingMemberId === member.userId}>
                                <SelectTrigger className="h-8 w-[120px]" aria-label={`Change ${member.name}'s role`}>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="admin">Admin</SelectItem>
                                  <SelectItem value="member">Member</SelectItem>
                                  <SelectItem value="guest">Guest</SelectItem>
                                </SelectContent>
                              </Select>
                            ) : (
                              <Badge variant="outline" className="text-xs">
                                <Crown className="h-3 w-3 mr-1" />Owner
                              </Badge>
                            )}
                          </td>
                          <td className="py-3 px-4 hidden md:table-cell">
                            {member.lastActiveAt ? (
                              <span className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
                                {formatRelative(member.lastActiveAt)}
                              </span>
                            ) : (
                              <span className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Never</span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-end gap-1">
                              {member.role !== "owner" && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="text-destructive hover:text-destructive h-8 w-8"
                                  onClick={() => setMemberToRemove(member)}
                                  disabled={updatingMemberId === member.userId}
                                  aria-label={`Remove ${member.name}`}
                                >
                                  {updatingMemberId === member.userId ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
              )}
            </div>
          </div>

          {isOwner && (
            <div className="mt-4 flex justify-end">
              <Button variant="outline" size="sm" onClick={() => setTransferDialogOpen(true)}>
                <ArrowRightLeft className="h-4 w-4 mr-2" />
                Transfer Ownership
              </Button>
            </div>
          )}
        </TabsContent>

        <TabsContent value="invitations" className="mt-0 space-y-3">
          {pendingInvitations.length === 0 && expiredInvitations.length === 0 ? (
            <div className="legal-panel legal-panel--static overflow-hidden">
              <div className="legal-panel-body py-4 text-center">
                <CalendarClock className="h-12 w-12 mx-auto mb-3 opacity-30" style={{ color: "var(--color-text-secondary)" }} />
                <p className="text-sm font-medium" style={{ color: "var(--color-text-primary)" }}>No pending invitations</p>
                <p className="text-xs mt-1" style={{ color: "var(--color-text-secondary)" }}>Invite someone to get started.</p>
              </div>
            </div>
          ) : (
            <>
              {pendingInvitations.length > 0 && (
                <div className="legal-panel legal-panel--static overflow-hidden">
                  <div className="legal-panel-header">
                    <div>
                      <h3 className="text-sm font-semibold flex items-center gap-3" style={{ color: "var(--color-text-primary)" }}>
                        <Mail className="h-4 w-4" style={{ color: "var(--color-text-secondary)" }} />
                        Pending
                        <Badge variant="secondary" className="font-normal">{pendingInvitations.length}</Badge>
                      </h3>
                      <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>Invites waiting to be accepted.</p>
                    </div>
                  </div>
                  <div className="legal-panel-body pt-0">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-[var(--color-border)]">
                          <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wide" style={{ color: "var(--color-text-secondary)" }}>Email</th>
                          <th className="text-left py-3 px-4 text-xs font-medium uppercase tracking-wide hidden sm:table-cell" style={{ color: "var(--color-text-secondary)" }}>Details</th>
                          <th className="w-56"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {pendingInvitations.map((invitation) => {
                          const inviteUrl = invitation.token ? `${window.location.origin}/invite/${invitation.token}` : "";
                          return (
                            <tr key={invitation._id} className="border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-bg)]/50 transition-colors">
                              <td className="py-3 px-4">
                                <p className="text-sm font-medium" style={{ color: "var(--color-text-primary)" }}>{invitation.email}</p>
                              </td>
                              <td className="py-3 px-4 hidden sm:table-cell">
                                <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
                                  {invitation.role} role, sent {formatDate(invitation.invitedAt)}, expires {formatDate(invitation.expiresAt)}
                                </p>
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex items-center justify-end gap-1">
                                  {inviteUrl && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-8"
                                      onClick={() => copyInviteLink(invitation)}
                                      title="Copy invite link"
                                    >
                                      <Copy className="h-3.5 w-3.5 mr-1" />
                                      Copy link
                                    </Button>
                                  )}
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-8"
                                    onClick={() => handleResendInvitation(invitation)}
                                    disabled={busyInvitationId === invitation._id}
                                  >
                                    {busyInvitationId === invitation._id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCcw className="h-3.5 w-3.5" />}
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 text-destructive hover:text-destructive"
                                    onClick={() => handleCancelInvitation(invitation)}
                                    disabled={busyInvitationId === invitation._id}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {expiredInvitations.length > 0 && (
                <div className="legal-panel legal-panel--static overflow-hidden">
                  <div className="legal-panel-header">
                    <div>
                      <h3 className="text-sm font-semibold flex items-center gap-3" style={{ color: "var(--color-text-secondary)" }}>
                        <Clock className="h-4 w-4" />
                        Expired
                        <Badge variant="outline" className="font-normal">{expiredInvitations.length}</Badge>
                      </h3>
                      <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>Invites that have expired.</p>
                    </div>
                  </div>
                  <div className="legal-panel-body pt-0">
                    <table className="w-full">
                      <tbody>
                        {expiredInvitations.map((invitation) => (
                          <tr key={invitation._id} className="border-b border-[var(--color-border)] last:border-b-0 opacity-60">
                            <td className="py-3 px-4">
                              <p className="text-sm font-medium" style={{ color: "var(--color-text-secondary)" }}>{invitation.email}</p>
                              <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
                                {invitation.role} role, expired {formatDate(invitation.expiresAt)}
                              </p>
                            </td>
                            <td className="py-3 px-4 w-48 text-right">
                              <div className="flex items-center justify-end gap-3">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleResendInvitation(invitation)}
                                  disabled={busyInvitationId === invitation._id}
                                >
                                  {busyInvitationId === invitation._id ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <RefreshCcw className="h-4 w-4 mr-2" />}
                                  Resend
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-destructive hover:text-destructive"
                                  onClick={() => handleCancelInvitation(invitation)}
                                  disabled={busyInvitationId === invitation._id}
                                >
                                  Remove
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </TabsContent>

        <TabsContent value="roles" className="mt-0">
          <div className="grid gap-3 sm:grid-cols-2">
            {Object.entries(ROLE_CONFIG).map(([key, config]) => (
              <div key={key} className="legal-panel legal-panel--static overflow-hidden">
                <div className="legal-panel-header">
                  <div className="flex items-center gap-3">
                    <div className={`icon-box ${config.color}`}>
                      {config.icon}
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>{config.label}</h3>
                      <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
                        {key === "owner" && "Full access to all firm data and settings."}
                        {key === "admin" && "Manage clients, matters, billing, and team."}
                        {key === "member" && "Day-to-day case and client work."}
                        {key === "guest" && "Read-only access where permitted."}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="legal-panel-body pt-0">
                  <ul className="space-y-3">
                    {config.permissions.map((perm) => (
                      <li key={perm} className="flex items-start gap-3 text-sm" style={{ color: "var(--color-text-secondary)" }}>
                        <Shield className="h-4 w-4 mt-0.5 shrink-0" style={{ color: "var(--color-accent)" }} />
                        {perm}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Invite Dialog */}
      <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite team member</DialogTitle>
            <DialogDescription>They will receive an email with instructions to join your firm.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-3">
              <label className="text-sm font-medium">Email</label>
              <Input id="invite-email" type="email" placeholder="colleague@lawfirm.com" value={inviteForm.email} onChange={(e) => setInviteForm((f) => ({ ...f, email: e.target.value }))} />
            </div>
            <div className="space-y-3">
              <label className="text-sm font-medium">Role</label>
              <Select value={inviteForm.role} onValueChange={(v) => setInviteForm((f) => ({ ...f, role: v }))}>
                <SelectTrigger id="invite-role"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="member">Member</SelectItem>
                  <SelectItem value="guest">Guest</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-3">
              <label className="text-sm font-medium">Message (optional)</label>
              <Textarea id="invite-message" placeholder="Add a personal note..." value={inviteForm.message} onChange={(e) => setInviteForm((f) => ({ ...f, message: e.target.value }))} rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInviteDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleInvite} disabled={isInviting}>
              {isInviting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
              Send invite
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Invite Dialog */}
      <Dialog open={bulkInviteDialogOpen} onOpenChange={setBulkInviteDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Bulk invite members</DialogTitle>
            <DialogDescription>Enter one email per line. Optionally add role and message separated by commas.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-3">
              <label className="text-sm font-medium">Default role</label>
              <Select value={bulkInviteRole} onValueChange={setBulkInviteRole}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="member">Member</SelectItem>
                  <SelectItem value="guest">Guest</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-3">
              <label className="text-sm font-medium">Emails (one per line)</label>
              <Textarea
                placeholder={"alice@firm.com\nbob@firm.com, admin\ncharlie@firm.com, guest, Welcome!"}
                value={bulkInviteText}
                onChange={(e) => setBulkInviteText(e.target.value)}
                rows={8}
                className="font-mono text-sm"
              />
              <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
                Format: email, role (optional), message (optional)
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBulkInviteDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleBulkInvite} disabled={isInviting}>
              {isInviting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
              Send all invites
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Transfer Ownership Dialog */}
      <Dialog open={transferDialogOpen} onOpenChange={setTransferDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Transfer ownership</DialogTitle>
            <DialogDescription>
              Transfer ownership to another team member. You will become an Admin.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-3">
              <label className="text-sm font-medium">New owner</label>
              <Select value={transferTargetId} onValueChange={setTransferTargetId}>
                <SelectTrigger><SelectValue placeholder="Select a member" /></SelectTrigger>
                <SelectContent>
                  {(members as TeamMember[] | undefined)?.filter((m) => m.role !== "owner").map((m) => (
                    <SelectItem key={m.userId} value={m.userId}>
                      {m.name} ({m.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Alert>
              <AlertDescription className="text-sm">
                This action cannot be undone. The new owner will have full control over the firm workspace.
              </AlertDescription>
            </Alert>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTransferDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleTransferOwnership} disabled={isTransferring || !transferTargetId}>
              {isTransferring ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <ArrowRightLeft className="h-4 w-4 mr-2" />}
              Transfer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Remove Member Confirmation */}
      <AlertDialog open={!!memberToRemove} onOpenChange={(open) => !open && setMemberToRemove(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove team member?</AlertDialogTitle>
            <AlertDialogDescription>
              {memberToRemove ? `${memberToRemove.name} will lose access to this workspace.` : "This person will lose access to this workspace."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleRemoveMember} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Remove member
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SettingsSectionLayout>
  );
};
