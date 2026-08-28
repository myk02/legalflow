"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Link, useNavigate } from "react-router-dom";
import { 
  UserPlus, 
  Users, 
  Handshake, 
  Clock, 
  FileText, 
  FolderOpen,
  CheckSquare,
  Calendar,
  DollarSign,
  Receipt,
  CreditCard,
  BarChart3,
  PieChart,
  TrendingUp,
  Activity,
  ChevronRight,
  ArrowRight,
  Check
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useMatters } from "@/hooks/useMatters";
import { useClients } from "@/hooks/useClients";
import { useTimeEntries, useInvoices } from "@/hooks/useBilling";
import { useTasks } from "@/hooks/useTasks";

export interface ActivityWorkflow {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  color: string;
  bgColor: string;
  stages: ActivityStage[];
  path: string;
}

export interface ActivityStage {
  id: string;
  label: string;
  description: string;
  isCompleted: boolean;
  isCurrent: boolean;
}

const intakeWorkflow: ActivityWorkflow = {
  id: "intake",
  title: "Intake & CRM",
  description: "Manage your client pipeline and convert leads into clients",
  icon: UserPlus,
  color: "text-green-600",
  bgColor: "bg-green-500/10",
  path: "/intake",
  stages: [
    { id: "lead", label: "Lead Capture", description: "Capture new leads from web, phone, or referrals", isCompleted: false, isCurrent: true },
    { id: "qualify", label: "Qualify Lead", description: "Assess fit and potential value", isCompleted: false, isCurrent: false },
    { id: "contact", label: "Initial Contact", description: "First response and consultation booking", isCompleted: false, isCurrent: false },
    { id: "convert", label: "Convert to Client", description: "Sign engagement and onboard", isCompleted: false, isCurrent: false },
    { id: "retain", label: "Client Retention", description: "Build relationship and upsell services", isCompleted: false, isCurrent: false },
  ]
};

const billingWorkflow: ActivityWorkflow = {
  id: "billing",
  title: "Billing & Payments",
  description: "Track time, create invoices, and manage payments",
  icon: DollarSign,
  color: "text-emerald-600",
  bgColor: "bg-emerald-500/10",
  path: "/billing",
  stages: [
    { id: "time", label: "Log Time", description: "Track billable hours on matters", isCompleted: false, isCurrent: true },
    { id: "review", label: "Review Entries", description: "Review time entries for accuracy", isCompleted: false, isCurrent: false },
    { id: "invoice", label: "Create Invoice", description: "Generate and send invoices", isCompleted: false, isCurrent: false },
    { id: "send", label: "Send to Client", description: "Deliver invoice and follow up", isCompleted: false, isCurrent: false },
    { id: "collect", label: "Collect Payment", description: "Process payments and reconcile", isCompleted: false, isCurrent: false },
  ]
};

const documentsWorkflow: ActivityWorkflow = {
  id: "documents",
  title: "Document Management",
  description: "Organize, manage, and collaborate on case documents",
  icon: FileText,
  color: "text-blue-600",
  bgColor: "bg-blue-500/10",
  path: "/documents",
  stages: [
    { id: "upload", label: "Upload Documents", description: "Import files to matter", isCompleted: false, isCurrent: true },
    { id: "organize", label: "Organize Files", description: "Structure documents in folders", isCompleted: false, isCurrent: false },
    { id: "collab", label: "Collaborate", description: "Share and co-edit with team", isCompleted: false, isCurrent: false },
    { id: "review", label: "Review & Approve", description: "Review drafts and finalize", isCompleted: false, isCurrent: false },
    { id: "archive", label: "Archive", description: "Store completed documents", isCompleted: false, isCurrent: false },
  ]
};

const analyticsWorkflow: ActivityWorkflow = {
  id: "analytics",
  title: "Reports & Analytics",
  description: "Track performance metrics and generate insights",
  icon: BarChart3,
  color: "text-purple-600",
  bgColor: "bg-purple-500/10",
  path: "/analytics",
  stages: [
    { id: "performance", label: "Performance Overview", description: "View key metrics and KPIs", isCompleted: false, isCurrent: true },
    { id: "revenue", label: "Revenue Analysis", description: "Analyze revenue by matter and client", isCompleted: false, isCurrent: false },
    { id: "productivity", label: "Productivity Metrics", description: "Track billable hours and utilization", isCompleted: false, isCurrent: false },
    { id: "client", label: "Client Insights", description: "Understand client value and retention", isCompleted: false, isCurrent: false },
    { id: "forecast", label: "Financial Forecast", description: "Predict revenue and plan resources", isCompleted: false, isCurrent: false },
  ]
};

export function IntakeWorkflowCard() {
  const navigate = useNavigate();
  const leads = useQuery(api.intake.listLeads, {}) || [];
  const { clients } = useClients();
  
  const newLeads = leads.filter(l => l.status === "new").length;
  const qualifiedLeads = leads.filter(l => l.status === "qualified").length;
  const convertedClients = clients.length;
  
  const stages = intakeWorkflow.stages.map((stage, idx) => {
    if (stage.id === "lead") {
      return { ...stage, isCompleted: newLeads === 0, isCurrent: newLeads > 0 };
    } else if (stage.id === "qualify") {
      return { ...stage, isCompleted: qualifiedLeads === 0, isCurrent: newLeads === 0 && qualifiedLeads > 0 };
    } else if (stage.id === "convert") {
      return { ...stage, isCompleted: convertedClients === 0, isCurrent: qualifiedLeads === 0 && convertedClients > 0 };
    }
    return stage;
  });
  
  const progress = stages.filter(s => s.isCompleted).length;
  
  return (
    <Card className="border-border/50 hover:border-primary/30 transition-colors">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`h-8 w-8 rounded-lg ${intakeWorkflow.bgColor} flex items-center justify-center`}>
              <intakeWorkflow.icon className={`h-4 w-4 ${intakeWorkflow.color}`} />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold">{intakeWorkflow.title}</CardTitle>
              <p className="text-xs text-muted-foreground">{leads.length} total leads</p>
            </div>
          </div>
          <Badge variant={newLeads > 0 ? "destructive" : "secondary"} className="text-xs">
            {newLeads} new
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex gap-1">
          {stages.map((stage, idx) => (
            <div
              key={stage.id}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                stage.isCompleted ? "bg-green-500" : 
                stage.isCurrent ? "bg-blue-500" : "bg-muted"
              }`}
            />
          ))}
        </div>
        
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{progress}/{stages.length} stages</span>
          {stages.find(s => s.isCurrent) && (
            <span className="text-blue-600 font-medium">
              Next: {stages.find(s => s.isCurrent)?.label}
            </span>
          )}
        </div>
        
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2 rounded bg-muted/30">
            <p className="text-lg font-bold">{newLeads}</p>
            <p className="text-xs text-muted-foreground">New</p>
          </div>
          <div className="p-2 rounded bg-muted/30">
            <p className="text-lg font-bold">{qualifiedLeads}</p>
            <p className="text-xs text-muted-foreground">Qualified</p>
          </div>
          <div className="p-2 rounded bg-muted/30">
            <p className="text-lg font-bold">{convertedClients}</p>
            <p className="text-xs text-muted-foreground">Clients</p>
          </div>
        </div>
        
        <Button variant="outline" size="sm" className="w-full" onClick={() => navigate(intakeWorkflow.path)}>
          Manage Pipeline <ChevronRight className="h-3 w-3 ml-1" />
        </Button>
      </CardContent>
    </Card>
  );
}

export function BillingWorkflowCard() {
  const navigate = useNavigate();
  const { timeEntries } = useTimeEntries();
  const { invoices } = useInvoices();
  const { matters } = useMatters();
  
  const unbilledTime = timeEntries.filter(e => !e.billed).length;
  const pendingInvoices = invoices.filter(i => i.status === "sent" || i.status === "overdue").length;
  const collectedAmount = invoices.filter(i => i.status === "paid").reduce((sum, i) => sum + i.amount, 0);
  
  const stages = billingWorkflow.stages.map((stage, idx) => {
    if (stage.id === "time") {
      return { ...stage, isCompleted: unbilledTime === 0, isCurrent: unbilledTime > 0 };
    } else if (stage.id === "invoice") {
      return { ...stage, isCompleted: pendingInvoices === 0, isCurrent: unbilledTime === 0 && pendingInvoices > 0 };
    }
    return stage;
  });
  
  const progress = stages.filter(s => s.isCompleted).length;
  
  return (
    <Card className="border-border/50 hover:border-primary/30 transition-colors">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`h-8 w-8 rounded-lg ${billingWorkflow.bgColor} flex items-center justify-center`}>
              <billingWorkflow.icon className={`h-4 w-4 ${billingWorkflow.color}`} />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold">{billingWorkflow.title}</CardTitle>
              <p className="text-xs text-muted-foreground">{matters.length} active matters</p>
            </div>
          </div>
          <Badge variant={unbilledTime > 0 ? "warning" : "secondary"} className="text-xs">
            {unbilledTime} unbilled
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex gap-1">
          {stages.map((stage, idx) => (
            <div
              key={stage.id}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                stage.isCompleted ? "bg-emerald-500" : 
                stage.isCurrent ? "bg-blue-500" : "bg-muted"
              }`}
            />
          ))}
        </div>
        
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{progress}/{stages.length} stages</span>
          {stages.find(s => s.isCurrent) && (
            <span className="text-blue-600 font-medium">
              Next: {stages.find(s => s.isCurrent)?.label}
            </span>
          )}
        </div>
        
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2 rounded bg-muted/30">
            <p className="text-lg font-bold">{unbilledTime}</p>
            <p className="text-xs text-muted-foreground">Unbilled</p>
          </div>
          <div className="p-2 rounded bg-muted/30">
            <p className="text-lg font-bold">{pendingInvoices}</p>
            <p className="text-xs text-muted-foreground">Pending</p>
          </div>
          <div className="p-2 rounded bg-muted/30">
            <p className="text-lg font-bold">KES {(collectedAmount / 1000).toFixed(0)}k</p>
            <p className="text-xs text-muted-foreground">Collected</p>
          </div>
        </div>
        
        <Button variant="outline" size="sm" className="w-full" onClick={() => navigate(billingWorkflow.path)}>
          Manage Billing <ChevronRight className="h-3 w-3 ml-1" />
        </Button>
      </CardContent>
    </Card>
  );
}

export function DocumentsWorkflowCard() {
  const navigate = useNavigate();
  const documents = useQuery(api.documents.list) || [];
  const { matters } = useMatters();
  
  const recentDocs = documents.slice(0, 5);
  const mattersWithDocs = new Set(documents.map(d => d.matterId)).size;
  
  const stages = documentsWorkflow.stages.map((stage, idx) => {
    if (stage.id === "upload") {
      return { ...stage, isCompleted: documents.length > 0, isCurrent: documents.length === 0 };
    } else if (stage.id === "organize") {
      return { ...stage, isCompleted: mattersWithDocs > 0, isCurrent: documents.length > 0 && mattersWithDocs === 0 };
    }
    return stage;
  });
  
  const progress = stages.filter(s => s.isCompleted).length;
  
  return (
    <Card className="border-border/50 hover:border-primary/30 transition-colors">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`h-8 w-8 rounded-lg ${documentsWorkflow.bgColor} flex items-center justify-center`}>
              <documentsWorkflow.icon className={`h-4 w-4 ${documentsWorkflow.color}`} />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold">{documentsWorkflow.title}</CardTitle>
              <p className="text-xs text-muted-foreground">{matters.length} active matters</p>
            </div>
          </div>
          <Badge variant="secondary" className="text-xs">
            {documents.length} files
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex gap-1">
          {stages.map((stage, idx) => (
            <div
              key={stage.id}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                stage.isCompleted ? "bg-blue-500" : 
                stage.isCurrent ? "bg-orange-500" : "bg-muted"
              }`}
            />
          ))}
        </div>
        
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{progress}/{stages.length} stages</span>
          {stages.find(s => s.isCurrent) && (
            <span className="text-orange-600 font-medium">
              Next: {stages.find(s => s.isCurrent)?.label}
            </span>
          )}
        </div>
        
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">Recent Documents</p>
          {recentDocs.length === 0 ? (
            <p className="text-xs text-muted-foreground italic">No documents yet</p>
          ) : (
            <div className="space-y-1">
              {recentDocs.slice(0, 3).map(doc => (
                <div key={doc._id} className="flex items-center gap-2 text-xs">
                  <FileText className="h-3 w-3 text-muted-foreground" />
                  <span className="truncate">{doc.fileName}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        
        <Button variant="outline" size="sm" className="w-full" onClick={() => navigate(documentsWorkflow.path)}>
          Manage Documents <ChevronRight className="h-3 w-3 ml-1" />
        </Button>
      </CardContent>
    </Card>
  );
}

export function AnalyticsWorkflowCard() {
  const navigate = useNavigate();
  const { matters } = useMatters();
  const { clients } = useClients();
  const { timeEntries } = useTimeEntries();
  const { invoices } = useInvoices();
  
  const thisMonth = new Date().getMonth();
  const thisYear = new Date().getFullYear();
  
  const monthlyHours = timeEntries
    .filter(e => {
      const date = new Date(e.date);
      return date.getMonth() === thisMonth && date.getFullYear() === thisYear;
    })
    .reduce((sum, e) => sum + e.duration, 0) / 60;
  
  const monthlyRevenue = invoices
    .filter(i => {
      const date = new Date(i.issueDate);
      return date.getMonth() === thisMonth && date.getFullYear() === thisYear && i.status === "paid";
    })
    .reduce((sum, i) => sum + i.amount, 0);
  
  const activeMatters = matters.filter(m => m.status !== "closed").length;
  const activeClients = clients.length;
  
  return (
    <Card className="border-border/50 hover:border-primary/30 transition-colors">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`h-8 w-8 rounded-lg ${analyticsWorkflow.bgColor} flex items-center justify-center`}>
              <analyticsWorkflow.icon className={`h-4 w-4 ${analyticsWorkflow.color}`} />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold">{analyticsWorkflow.title}</CardTitle>
              <p className="text-xs text-muted-foreground">This month</p>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <div className="p-2 rounded-lg bg-gradient-to-br from-green-500/10 to-emerald-500/10 border border-green-500/20">
            <div className="flex items-center gap-2 mb-1">
              <Clock className="h-3 w-3 text-green-600" />
              <span className="text-xs text-muted-foreground">Hours</span>
            </div>
            <p className="text-xl font-bold">{monthlyHours.toFixed(1)}h</p>
          </div>
          <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500/10 to-indigo-500/10 border border-blue-500/20">
            <div className="flex items-center gap-2 mb-1">
              <DollarSign className="h-3 w-3 text-blue-600" />
              <span className="text-xs text-muted-foreground">Revenue</span>
            </div>
            <p className="text-xl font-bold">KES {(monthlyRevenue / 1000).toFixed(0)}k</p>
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-2 text-center">
          <div className="p-2 rounded bg-muted/30">
            <p className="text-lg font-bold">{activeMatters}</p>
            <p className="text-xs text-muted-foreground">Active Matters</p>
          </div>
          <div className="p-2 rounded bg-muted/30">
            <p className="text-lg font-bold">{activeClients}</p>
            <p className="text-xs text-muted-foreground">Active Clients</p>
          </div>
        </div>
        
        <Button variant="outline" size="sm" className="w-full" onClick={() => navigate(analyticsWorkflow.path)}>
          View Analytics <ChevronRight className="h-3 w-3 ml-1" />
        </Button>
      </CardContent>
    </Card>
  );
}

export function DailyActivityWorkflows() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2">
      <IntakeWorkflowCard />
      <BillingWorkflowCard />
      <DocumentsWorkflowCard />
      <AnalyticsWorkflowCard />
    </div>
  );
}