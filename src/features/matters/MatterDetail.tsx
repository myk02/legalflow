import { useParams, useNavigate, Link, useSearchParams } from "react-router-dom";
import { useState, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Id } from "@convex/_generated/dataModel";
import { useAuth } from "@clerk/clerk-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LegalPageShell } from "@/components/layout/LegalPageShell";
import {
  Briefcase,
  User,
  Calendar,
  DollarSign,
  FileText,
  Clock,
  ArrowLeft,
  Plus,
  ExternalLink,
  Gavel,
  MapPin,
  UserCircle,
} from "lucide-react";
import { format } from "date-fns";
import LoadingSpinner from "@/components/LoadingSpinner";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useActivityLogger } from "@/hooks/useActivityLogger";
import { useTrackRecentItem } from "@/hooks/useTrackRecentItem";
import { MatterIntelligencePanel } from "@/features/ai/MatterIntelligencePanel";
import { DeadlineCalculatorPanel } from "@/features/ai/DeadlineCalculatorPanel";
import { CaseUpdateDialog } from "./components/CaseUpdateDialog";
import { AddNoteDialog } from "./components/AddNoteDialog";
import { ConflictCheckCard } from "@/components/ConflictCheckCard";
import CreateTaskDialog from "./components/CreateTaskDialog";

const MatterDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { logCreate } = useActivityLogger("MatterDetail");
  const { userId } = useAuth();
  const [searchParams] = useSearchParams();
  
  // Handle next step recommendations from matter creation
  useEffect(() => {
    const nextStep = searchParams.get("nextStep");
    const justCreated = searchParams.get("justCreated") === "true";
    
    if (nextStep && justCreated) {
      // Map the next step to helpful guidance messages
      let title = "";
      let description = "";
      let actionLabel = "";
      
      switch (nextStep) {
        case "description":
          title = "Add Matter Description";
          description = "Add a detailed description of this matter including key facts, legal issues, and objectives to maintain case context.";
          actionLabel = "Add Description";
          break;
        case "tasks":
          title = "Create Initial Tasks";
          description = "Set up tasks, milestones, and assign team members. Use checklists to track progress and ensure nothing falls through the cracks.";
          actionLabel = "Create Tasks";
          break;
        case "documents":
          title = "Upload Documents";
          description = "Upload relevant documents, contracts, evidence, or correspondence. This is the foundation of case management.";
          actionLabel = "Upload Documents";
          break;
        case "billing":
          title = "Set Up Billing";
          description = "Configure billing rates, payment arrangements, and time tracking for accurate revenue management.";
          actionLabel = "Set Up Billing";
          break;
        case "overview":
          title = "Verify Case Details";
          description = "Review and verify all case details, court information, and deadlines to ensure accuracy.";
          actionLabel = "View Details";
          break;
        default:
          title = "Matter Created Successfully";
          description = "Your new matter has been created. Start by adding documents, tasks, or configuring billing.";
          actionLabel = "Get Started";
          break;
      }
      
      toast({
        title,
        description,
        duration: 10000,
      });
      
      // Clean up URL parameters after showing the toast
      const timer = setTimeout(() => {
        navigate(`/matters/${id}`, { replace: true });
      }, 8000);
      
      return () => clearTimeout(timer);
    }
  }, [searchParams, toast, navigate, id]);
  
  const [timeEntryOpen, setTimeEntryOpen] = useState(false);
  const [caseUpdateOpen, setCaseUpdateOpen] = useState(false);
  const [addNoteOpen, setAddNoteOpen] = useState(false);
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [timeForm, setTimeForm] = useState({
    description: "",
    duration: "60",
    date: format(new Date(), "yyyy-MM-dd"),
  });

  const matterId = id ? (id as Id<"matters">) : undefined;
  
  const matter = useQuery(
    api.matters.getById,
    matterId ? { id: matterId } : "skip"
  );
  
  useTrackRecentItem("matter", id, matter?.title);
  
  const client = useQuery(
    api.clients.getById,
    matter?.clientId ? { id: matter.clientId } : "skip"
  );
  
  const timeEntries = useQuery(
    api.timeEntries.listByMatter,
    matterId ? { matterId } : "skip"
  );
  
  const tasks = useQuery(
    api.tasks.listByMatter,
    matterId ? { matterId } : "skip"
  );
  
  const matterInvoices = useQuery(
    api.invoices.listByMatter,
    matterId ? { matterId } : "skip"
  );
  
  const documents = useQuery(
    api.documents.listByMatter,
    matterId ? { matterId } : "skip"
  );

  const createTimeEntry = useMutation(api.timeEntries.create);

  const totalMinutes = timeEntries?.reduce((sum, e) => sum + e.duration, 0) || 0;
  const totalHours = totalMinutes / 60;
  const unbilledEntries = timeEntries?.filter((e) => !e.billed) || [];
  const unbilledAmount = unbilledEntries.reduce(
    (sum, e) => sum + (e.duration / 60) * e.billableRate,
    0
  );

  const isLoading = matter === undefined || (matter && client === undefined);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <LoadingSpinner size="lg" text="Loading matter details..." />
      </div>
    );
  }

  if (!matter) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-2">
        <p className="text-muted-foreground">Matter not found</p>
        <Button variant="outline" onClick={() => navigate("/matters")}>
          Back to Matters
        </Button>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      intake: "bg-blue-500/10 text-blue-600",
      active: "bg-green-500/10 text-green-600",
      awaiting_client: "bg-yellow-500/10 text-yellow-600",
      review: "bg-purple-500/10 text-purple-600",
      closed: "bg-gray-500/10 text-gray-600",
    };
    return colors[status] || colors.active;
  };

  const getPriorityColor = (priority?: string) => {
    const colors: Record<string, string> = {
      high: "bg-red-500/10 text-red-600",
      medium: "bg-yellow-500/10 text-yellow-600",
      low: "bg-blue-500/10 text-blue-600",
    };
    return priority ? colors[priority] || colors.medium : "";
  };

  const handleAddTime = async () => {
    if (!matterId || !timeForm.description.trim()) return;
    
    try {
      const entryId = await createTimeEntry({
        matterId,
        description: timeForm.description,
        duration: parseInt(timeForm.duration) || 60,
        date: new Date(timeForm.date).getTime(),
        attorneyId: userId || "unknown",
        billableRate: matter.billingRate || 350,
        billed: false,
      });
      
      logCreate("timeEntry", entryId, `${parseInt(timeForm.duration) / 60}h - ${timeForm.description}`, {
        matterId,
        matterTitle: matter.title,
        duration: parseInt(timeForm.duration),
      });
      
      toast({ title: "Time entry added successfully" });
      setTimeEntryOpen(false);
      setTimeForm({ description: "", duration: "60", date: format(new Date(), "yyyy-MM-dd") });
    } catch {
      toast({ title: "Failed to add time entry", variant: "destructive" });
    }
  };

  const openTasks = tasks?.filter((t) => t.status !== "completed").length || 0;

  return (
    <LegalPageShell
      title={matter.title}
      icon={Briefcase}
      back={{ label: "Matters", href: "/matters" }}
      description={
        <span className="flex flex-wrap items-center gap-2">
          {client && (
            <Link to={`/clients/${client._id}`} className="hover:underline flex items-center gap-1">
              <User className="h-3.5 w-3.5" />
              {client.name}
            </Link>
          )}
          <span>·</span>
          <span>{matter.practiceArea}</span>
          <Badge className={`text-[10px] ${getStatusColor(matter.status)}`}>
            {matter.status.replace("_", " ")}
          </Badge>
          {matter.priority && (
            <Badge className={`text-[10px] ${getPriorityColor(matter.priority)}`}>{matter.priority}</Badge>
          )}
        </span>
      }
      headerActions={
        <>
          <Button variant="outline" size="sm" className="legal-btn-outline h-9" onClick={() => setAddNoteOpen(true)}>
            <Plus className="h-4 w-4 mr-1" />
            Note
          </Button>
          <Button variant="outline" size="sm" className="legal-btn-outline h-9" onClick={() => setCaseUpdateOpen(true)}>
            Status
          </Button>
          <Button size="sm" className="legal-btn-primary border-0 h-9" onClick={() => setTimeEntryOpen(true)}>
            <Clock className="h-4 w-4 mr-1" />
            Log time
          </Button>
        </>
      }
    >
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total hours", value: `${totalHours.toFixed(1)}h`, icon: Clock },
          { label: "Unbilled", value: `KES ${unbilledAmount.toFixed(0)}`, icon: DollarSign },
          { label: "Documents", value: String(documents?.length || 0), icon: FileText },
          { label: "Open tasks", value: String(openTasks), icon: Calendar },
        ].map(({ label, value, icon: Icon }) => (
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
      {/* Tabs */}
      <Tabs defaultValue="overview">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 mb-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="time">Time</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
        </TabsList>

        {/* Overview */}
        <TabsContent value="overview" className="space-y-2">
          {/* AI Panels */}
          <DeadlineCalculatorPanel matterId={matterId} />
          <MatterIntelligencePanel matterId={matterId} />
          <ConflictCheckCard matterId={matter._id} />
          <StatusHistoryCard matterId={matter._id} currentStatus={matter.status} />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
            {/* Matter Details Card */}
            <Card className="legal-panel legal-panel--static border shadow-none">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Briefcase className="h-4 w-4" />
                  Matter Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Type</span>
                  <span className="font-medium capitalize">{matter.type.replace("-", " ")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Practice Area</span>
                  <span>{matter.practiceArea}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Opened</span>
                  <span>{format(new Date(matter.openDate), "MMM d, yyyy")}</span>
                </div>
                {matter.closeDate && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Closed</span>
                    <span>{format(new Date(matter.closeDate), "MMM d, yyyy")}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Billing Rate</span>
                  <span>KES {matter.billingRate || 350}/hr</span>
                </div>
                {matter.caseNumber && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Case Number</span>
                    <span className="font-mono text-xs">{matter.caseNumber}</span>
                  </div>
                )}
                {matter.assignedAttorneyId && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Assigned To</span>
                    <span>{matter.assignedAttorneyId}</span>
                  </div>
                )}
                {matter.priority && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Priority</span>
                    <span className="capitalize">{matter.priority}</span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Court & Parties Card */}
            {(matter.opposingParty || matter.court || matter.judge) && (
              <Card className="legal-panel legal-panel--static border shadow-none">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Gavel className="h-4 w-4" />
                    Court & Parties
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  {matter.opposingParty && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground flex items-center gap-1">
                        <UserCircle className="h-3 w-3" />
                        Opposing Party
                      </span>
                      <span>{matter.opposingParty}</span>
                    </div>
                  )}
                  {matter.court && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        Court
                      </span>
                      <span>{matter.court}</span>
                    </div>
                  )}
                  {matter.judge && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Judge</span>
                      <span>{matter.judge}</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Client Card */}
            {client && (
              <Card className="legal-panel legal-panel--static border shadow-none">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Client
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Name</span>
                    <span className="font-medium">{client.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Email</span>
                    <a href={`mailto:${client.email}`} className="text-primary hover:underline">
                      {client.email}
                    </a>
                  </div>
                  {client.phone && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Phone</span>
                      <a href={`tel:${client.phone}`} className="text-primary hover:underline">
                        {client.phone}
                      </a>
                    </div>
                  )}
                  {client.company && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Company</span>
                      <span>{client.company}</span>
                    </div>
                  )}
                  <Button variant="outline" size="sm" className="w-full mt-2" asChild>
                    <Link to={`/clients/${client._id}`}>
                      View Client Profile
                      <ExternalLink className="h-3 w-3 ml-1.5" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Description */}
          {matter.description && (
            <Card className="legal-panel legal-panel--static border shadow-none">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Description</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {matter.description}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Open Tasks Preview */}
          {tasks && tasks.length > 0 && (
            <Card className="legal-panel legal-panel--static border shadow-none">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold">Open Tasks</CardTitle>
                  <Button variant="ghost" size="sm" onClick={() => {
                    const tabs = document.querySelector('[data-state="active"][value="tasks"]') as HTMLElement;
                    tabs?.click();
                  }}>
                    View All
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border">
                  {tasks.filter(t => t.status !== "completed").slice(0, 5).map((task) => (
                    <div key={task._id} className="flex items-center gap-2 p-2">
                      <div className={`h-2 w-2 rounded-full ${
                        task.status === "completed" ? "bg-green-500" : 
                        task.priority === "high" ? "bg-red-500" : "bg-yellow-500"
                      }`} />
                      <span className={`flex-1 text-sm ${
                        task.status === "completed" ? "line-through text-muted-foreground" : ""
                      }`}>
                        {task.title}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(task.dueDate), "MMM d")}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Time & Billing */}
        <TabsContent value="time" className="space-y-2">
          <Card className="legal-panel legal-panel--static border shadow-none">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Time Entries</CardTitle>
                <Button size="sm" onClick={() => setTimeEntryOpen(true)}>
                  <Plus className="h-4 w-4 mr-1.5" />
                  Add Entry
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {!timeEntries || timeEntries.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No time entries yet</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Click "Add Entry" to log time on this matter
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {timeEntries.map((entry) => (
                    <div key={entry._id} className="flex items-center justify-between p-2">
                      <div className="flex-1">
                        <div className="font-medium text-sm">{entry.description}</div>
                        <div className="text-xs text-muted-foreground mt-1">
                          {format(new Date(entry.date), "MMM d, yyyy")} · 
                          {(entry.duration / 60).toFixed(1)}h @ KES {entry.billableRate}/hr
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">
                          KES {((entry.duration / 60) * entry.billableRate).toFixed(0)}
                        </div>
                        <Badge 
                          variant={entry.billed ? "default" : "secondary"} 
                          className="text-[10px]"
                        >
                          {entry.billed ? "Billed" : "Unbilled"}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Invoices */}
          <Card className="legal-panel legal-panel--static border shadow-none">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Invoices</CardTitle>
                <Button size="sm" variant="outline" asChild>
                  <Link to="/billing">Create Invoice</Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {!matterInvoices || matterInvoices.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  <DollarSign className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No invoices for this matter</p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {matterInvoices.map((inv) => (
                    <div key={inv._id} className="flex items-center justify-between p-2">
                      <div>
                        <div className="font-medium text-sm">{inv.invoiceNumber}</div>
                        <div className="text-xs text-muted-foreground">
                          {format(new Date(inv.issueDate), "MMM d, yyyy")}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">
                          KES {inv.total.toLocaleString()}
                        </div>
                        <Badge 
                          variant={inv.status === "paid" ? "default" : "secondary"} 
                          className="text-[10px]"
                        >
                          {inv.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Documents */}
        <TabsContent value="documents">
          <Card className="legal-panel legal-panel--static border shadow-none">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Documents</CardTitle>
                <Button size="sm" variant="outline" asChild>
                  <Link to="/documents">
                    <Plus className="h-4 w-4 mr-1.5" />
                    Add Document
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {!documents || documents.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No documents uploaded yet</p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {documents.map((doc) => (
                    <div key={doc._id} className="flex items-center justify-between p-2">
                      <div className="flex items-center gap-2">
                        <FileText className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <div className="font-medium text-sm">{doc.fileName}</div>
                          <div className="text-xs text-muted-foreground">
                            {format(new Date(doc.uploadDate), "MMM d, yyyy")}
                          </div>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-[10px]">
                        {doc.fileType}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tasks */}
        <TabsContent value="tasks">
          <Card className="legal-panel legal-panel--static border shadow-none">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Tasks</CardTitle>
                <Button size="sm" onClick={() => setTaskDialogOpen(true)}>
                  <Plus className="h-4 w-4 mr-1.5" />
                  Add Task
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {!tasks || tasks.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  <Calendar className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No tasks assigned to this matter</p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {tasks.map((task) => (
                    <div key={task._id} className="flex items-center justify-between p-2">
                      <div className="flex items-center gap-2 flex-1">
                        <div className={`h-2.5 w-2.5 rounded-full ${
                          task.status === "completed" ? "bg-green-500" : 
                          task.priority === "high" ? "bg-red-500" : "bg-yellow-500"
                        }`} />
                        <div className="flex-1 min-w-0">
                          <div className={`font-medium text-sm ${
                            task.status === "completed" ? "line-through text-muted-foreground" : ""
                          }`}>
                            {task.title}
                          </div>
                          <div className="text-xs text-muted-foreground flex items-center gap-2">
                            <span>Due: {format(new Date(task.dueDate), "MMM d, yyyy")}</span>
                            <span>·</span>
                            <span className="capitalize">{task.priority} priority</span>
                          </div>
                        </div>
                      </div>
                      <Badge 
                        variant={task.status === "completed" ? "default" : "secondary"}
                        className="text-[10px]"
                      >
                        {task.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
        </CardContent>
      </Card>

      {/* Case Update Dialog */}
      <CaseUpdateDialog
        open={caseUpdateOpen}
        onOpenChange={setCaseUpdateOpen}
        matterId={matterId}
        currentStatus={matter.status}
      />

      {/* Add Note Dialog */}
      <AddNoteDialog
        open={addNoteOpen}
        onOpenChange={setAddNoteOpen}
        matterId={matterId}
      />

      {/* Create Task Dialog */}
      <CreateTaskDialog
        open={taskDialogOpen}
        onOpenChange={setTaskDialogOpen}
        matterId={matterId}
      />

      {/* Add Time Entry Dialog */}
      <Dialog open={timeEntryOpen} onOpenChange={setTimeEntryOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Log Time Entry</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <div>
              <label className="text-sm font-medium mb-1 block">Description *</label>
              <Input
                value={timeForm.description}
                onChange={(e) => setTimeForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="What did you work on?"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-sm font-medium mb-1 block">Duration (minutes)</label>
                <Input
                  type="number"
                  value={timeForm.duration}
                  onChange={(e) => setTimeForm((f) => ({ ...f, duration: e.target.value }))}
                  min="1"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Date</label>
                <Input
                  type="date"
                  value={timeForm.date}
                  onChange={(e) => setTimeForm((f) => ({ ...f, date: e.target.value }))}
                />
              </div>
            </div>
            <div className="text-xs text-muted-foreground">
              Billing rate: KES {matter.billingRate || 350}/hr
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTimeEntryOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleAddTime} 
              disabled={!timeForm.description.trim()}
            >
              Save Entry
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </LegalPageShell>
  );
};

function StatusHistoryCard({
  matterId,
  currentStatus,
}: {
  matterId: Id<"matters">;
  currentStatus?: string;
}) {
  const history = useQuery(api.matterStatusHistory.getByMatter, { matterId });

  return (
    <Card className="legal-panel legal-panel--static border shadow-none">
      <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-sm font-semibold">Status history</CardTitle>
        {currentStatus && (
          <Badge variant="secondary" className="text-[10px] capitalize">
            now: {currentStatus.replace(/[_-]/g, " ")}
          </Badge>
        )}
      </CardHeader>
      <CardContent>
        {!history ? null : history.length === 0 ? (
          <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
            Status changes will be recorded here automatically.
          </p>
        ) : (
          <ol className="relative border-l ml-1.5 space-y-2.5">
            {history.slice(0, 8).map((h) => (
              <li key={h._id} className="ml-4">
                <span className="absolute -left-[5px] mt-1 h-2.5 w-2.5 rounded-full bg-primary/60" />
                <p className="text-xs font-medium capitalize">
                  {(h.previousStatus || "created").replace(/[_-]/g, " ")}
                  <span className="mx-1 text-muted-foreground">→</span>
                  {(h.newStatus || "").replace(/[_-]/g, " ")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {format(new Date(h.changedAt), "MMM d, yyyy 'at' h:mm a")}
                  {h.notes ? ` · ${h.notes}` : ""}
                </p>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}

export default MatterDetail;
