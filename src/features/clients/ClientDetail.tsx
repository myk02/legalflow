import { useMemo, useState, type ReactNode } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useAction } from "convex/react";
import { api } from "@convex/_generated/api";
import { Id } from "@convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useActivityLogger } from "@/hooks/useActivityLogger";
import { useTrackRecentItem } from "@/hooks/useTrackRecentItem";
import { LegalPageShell } from "@/components/layout/LegalPageShell";
import { ConflictCheckCard } from "@/components/ConflictCheckCard";
import {
  Users,
  Mail,
  Phone,
  Building2,
  Briefcase,
  DollarSign,
  ExternalLink,
  Globe,
  Send,
} from "lucide-react";
import { format } from "date-fns";
import LoadingSpinner from "@/components/LoadingSpinner";

const ClientDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { logUpdate } = useActivityLogger("ClientDetail");
  const [inviting, setInviting] = useState(false);

  const client = useQuery(api.clients.getById, id ? { id: id as Id<"clients"> } : "skip");
  useTrackRecentItem("client", id, client?.name);
  const matters = useQuery(api.matters.getByClient, id ? { clientId: id as Id<"clients"> } : "skip");
  const invoices = useQuery(api.invoices.listByClient, id ? { clientId: id as Id<"clients"> } : "skip");
  const communications = useQuery(api.communications.getByClient, id ? { clientId: id as Id<"clients"> } : "skip");

  const updateClient = useMutation(api.clients.update);
  const sendPortalInvite = useAction(api.clients.sendPortalInvite);

  const stats = useMemo(() => {
    const activeMatters = matters?.filter((m) => m.status !== "closed").length || 0;
    const totalMatters = matters?.length || 0;
    const unpaid = invoices?.filter((i) => i.status === "sent" || i.status === "overdue") || [];
    const outstanding = unpaid.reduce((sum, i) => sum + (i.total || i.amount || 0), 0);
    const paid = invoices?.filter((i) => i.status === "paid") || [];
    const totalPaid = paid.reduce((sum, i) => sum + (i.total || i.amount || 0), 0);
    return { activeMatters, totalMatters, outstanding, totalPaid, unpaidCount: unpaid.length };
  }, [matters, invoices]);

  if (client === undefined) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!client) {
    return (
      <div className="legal-page legal-empty">
        <p className="font-medium" style={{ color: "var(--color-text-primary)" }}>
          Client not found
        </p>
        <Button variant="link" onClick={() => navigate("/clients")}>
          Back to clients
        </Button>
      </div>
    );
  }

  const handlePortalToggle = async (enabled: boolean) => {
    try {
      await updateClient({ id: client._id, portalAccess: enabled });
      logUpdate("client", client._id, client.name, { action: "portal_toggle", enabled });
      toast({ title: enabled ? "Portal access enabled" : "Portal access disabled" });
    } catch (error) {
      console.error("Failed to update client portal access:", error);
      toast({ title: "Failed to update", variant: "destructive" });
    }
  };

  const handlePortalInvite = async () => {
    if (!client?.email) {
      toast({ title: "Client has no email address", variant: "destructive" });
      return;
    }
    setInviting(true);
    try {
      await sendPortalInvite({ clientId: client._id });
      toast({ title: "Portal invite sent", description: `Email sent to ${client.email}` });
    } catch (error) {
      console.error("Failed to send portal invite:", error);
      toast({ title: "Failed to send invite", variant: "destructive" });
    } finally {
      setInviting(false);
    }
  };

  const statCards = [
    { label: "Active matters", value: String(stats.activeMatters), icon: Briefcase },
    { label: "Outstanding", value: `KES ${stats.outstanding.toLocaleString()}`, icon: DollarSign },
    { label: "Total paid", value: `KES ${stats.totalPaid.toLocaleString()}`, icon: DollarSign },
    { label: "All matters", value: String(stats.totalMatters), icon: Briefcase },
  ];

  return (
    <LegalPageShell
      title={client.name}
      icon={Users}
      back={{ label: "Clients", href: "/clients" }}
      description={
        <>
          {client.company && (
            <span className="flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5" />
              {client.company}
            </span>
          )}
          <span className="flex flex-wrap items-center gap-2 mt-1">
            <a href={`mailto:${client.email}`} className="hover:underline flex items-center gap-1">
              <Mail className="h-3.5 w-3.5" />
              {client.email}
            </a>
            {client.phone && (
              <a href={`tel:${client.phone}`} className="hover:underline flex items-center gap-1">
                <Phone className="h-3.5 w-3.5" />
                {client.phone}
              </a>
            )}
          </span>
        </>
      }
      headerActions={
        <div className="flex items-center gap-2 text-sm">
          <Globe className="h-4 w-4 opacity-60" />
          <span className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
            Portal
          </span>
          <Switch checked={client.portalAccess} onCheckedChange={handlePortalToggle} />
          {client.portalAccess && (
            <Button variant="outline" size="sm" onClick={handlePortalInvite} disabled={inviting}>
              <Send className="mr-1 h-3.5 w-3.5" />
              {inviting ? "Sending..." : "Invite"}
            </Button>
          )}
        </div>
      }
    >
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map(({ label, value, icon: Icon }) => (
          <article key={label} className="legal-stat-card">
            <div className="flex items-center gap-2 mb-1">
              <Icon className="h-4 w-4" style={{ color: "var(--color-accent)" }} />
              <p className="legal-stat-label mb-0">{label}</p>
            </div>
            <p className="legal-stat-value text-xl">{value}</p>
          </article>
        ))}
      </div>

      <Card className="legal-panel legal-panel--static border-0 shadow-none">
        <CardContent className="p-2 sm:p-4">
          <Tabs defaultValue="overview">
            <TabsList className="grid w-full grid-cols-3 mb-4">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="billing">Matters & billing</TabsTrigger>
              <TabsTrigger value="communications">Communications</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="mt-0 space-y-2">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                <Card className="legal-panel legal-panel--static border shadow-none">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-semibold">Client information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <Row label="Name" value={client.name} />
                    <Row
                      label="Email"
                      value={
                        <a href={`mailto:${client.email}`} className="text-[var(--color-accent)] hover:underline">
                          {client.email}
                        </a>
                      }
                    />
                    {client.phone && <Row label="Phone" value={client.phone} />}
                    {client.company && <Row label="Company" value={client.company} />}
                    {client.address && <Row label="Address" value={client.address} />}
                    {client.intakeDate && <Row label="Client since" value={format(new Date(client.intakeDate), "MMM d, yyyy")} />}
                    <Row
                      label="Portal"
                      value={
                        <Badge variant={client.portalAccess ? "default" : "secondary"} className="text-[10px]">
                          {client.portalAccess ? "Enabled" : "Disabled"}
                        </Badge>
                      }
                    />
                  </CardContent>
                </Card>

                <Card className="legal-panel legal-panel--static border shadow-none">
                  <CardHeader className="pb-2 flex flex-row items-center justify-between">
                    <CardTitle className="text-sm font-semibold">Recent matters</CardTitle>
                    <Button variant="ghost" size="sm" className="h-8 text-xs" asChild>
                      <Link to={`/matters?client=${id}`}>View all</Link>
                    </Button>
                  </CardHeader>
                  <CardContent className="p-0">
                    {!matters?.length ? (
                      <p className="p-2 text-sm text-center" style={{ color: "var(--color-text-secondary)" }}>
                        No matters yet
                      </p>
                    ) : (
                      <ul className="legal-list">
                        {matters.slice(0, 5).map((matter) => (
                          <li key={matter._id}>
                            <Link to={`/matters/${matter._id}`} className="legal-list-row">
                              <div className="min-w-0 flex-1">
                                <p className="legal-list-row-title">{matter.title}</p>
                                <p className="legal-list-row-meta">{matter.practiceArea}</p>
                              </div>
                              <Badge variant="secondary" className="text-[10px] shrink-0">
                                {matter.status}
                              </Badge>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>
              </div>

              <ConflictCheckCard clientId={client._id} />
            </TabsContent>

            <TabsContent value="billing" className="mt-0 space-y-2">
              <Panel title="All matters" action={<Link to="/matters/new" className="legal-btn-primary border-0 text-xs px-3 py-1.5 rounded-md inline-block">New matter</Link>}>
                {!matters?.length ? (
                  <Empty icon={Briefcase} text="No matters" />
                ) : (
                  <ul className="legal-list">
                    {matters.map((matter) => (
                      <li key={matter._id}>
                        <Link to={`/matters/${matter._id}`} className="legal-list-row">
                          <Briefcase className="h-4 w-4 shrink-0 opacity-50" />
                          <div className="min-w-0 flex-1">
                            <p className="legal-list-row-title">{matter.title}</p>
                            <p className="legal-list-row-meta">
                              {matter.practiceArea} · {format(new Date(matter.openDate), "MMM d, yyyy")}
                            </p>
                          </div>
                          <Badge variant="secondary" className="text-[10px]">{matter.status}</Badge>
                          <ExternalLink className="h-3.5 w-3.5 opacity-40" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>

              <Panel title="Invoices" action={<Link to="/billing" className="legal-btn-outline text-xs px-3 py-1.5 rounded-md inline-block border">Create invoice</Link>}>
                {!invoices?.length ? (
                  <Empty icon={DollarSign} text="No invoices" />
                ) : (
                  <ul className="legal-list">
                    {invoices.map((invoice) => (
                      <li key={invoice._id} className="legal-list-row">
                        <div className="min-w-0 flex-1">
                          <p className="legal-list-row-title">{invoice.invoiceNumber}</p>
                          <p className="legal-list-row-meta">
                            {format(new Date(invoice.issueDate), "MMM d, yyyy")}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-medium text-sm">
                            KES {(invoice.total || invoice.amount || 0).toLocaleString()}
                          </p>
                          <Badge variant="secondary" className="text-[10px]">{invoice.status}</Badge>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            </TabsContent>

            <TabsContent value="communications" className="mt-0">
              <Panel title="Communication history">
                {!communications?.length ? (
                  <Empty icon={Mail} text="No communications logged" />
                ) : (
                  <ul className="legal-list">
                    {communications.map((comm) => (
                      <li key={comm._id} className="legal-list-row flex-col items-start gap-1">
                        <div className="flex w-full items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-[10px]">{comm.type}</Badge>
                            <span className="legal-list-row-meta">
                              {format(new Date(comm.sentDate), "MMM d, yyyy")}
                            </span>
                          </div>
                          <Badge variant="secondary" className="text-[10px]">{comm.status}</Badge>
                        </div>
                        <p className="legal-list-row-title w-full">{comm.subject}</p>
                        {comm.content && (
                          <p className="text-xs line-clamp-2" style={{ color: "var(--color-text-secondary)" }}>
                            {comm.content}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </LegalPageShell>
  );
};

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-2 py-0.5">
      <span style={{ color: "var(--color-text-secondary)" }}>{label}</span>
      <span className="font-medium text-right" style={{ color: "var(--color-text-primary)" }}>
        {value}
      </span>
    </div>
  );
}

function Panel({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: ReactNode;
}) {
  return (
    <Card className="legal-panel legal-panel--static border shadow-none">
      <CardHeader className="pb-2 flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-semibold">{title}</CardTitle>
        {action}
      </CardHeader>
      <CardContent className="p-0">{children}</CardContent>
    </Card>
  );
}

function Empty({ icon: Icon, text }: { icon: typeof Mail; text: string }) {
  return (
    <div className="p-8 text-center" style={{ color: "var(--color-text-secondary)" }}>
      <Icon className="h-8 w-8 mx-auto mb-2 opacity-40" />
      <p className="text-sm">{text}</p>
    </div>
  );
}

export default ClientDetail;
