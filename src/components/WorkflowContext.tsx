import { User, Users, Briefcase, FileText, CheckSquare, DollarSign, Clock, Calendar, ArrowRight, CheckCircle2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type WorkflowStage = 
  | "create_client" 
  | "create_matter" 
  | "add_documents"
  | "create_tasks"
  | "set_billing"
  | "log_time"
  | "create_invoice"
  | "complete";

export interface WorkflowStep {
  id: WorkflowStage;
  label: string;
  description: string;
  icon: LucideIcon;
  path: string;
  ctaLabel: string;
  color: string;
  bgColor: string;
}

export const WORKFLOW_STAGES: WorkflowStep[] = [
  {
    id: "create_client",
    label: "1. Create Client",
    description: "Add your client's information to get started",
    icon: User,
    path: "/clients/new",
    ctaLabel: "Add Client",
    color: "text-green-600",
    bgColor: "bg-green-500/10",
  },
  {
    id: "create_matter",
    label: "2. Create Matter",
    description: "Link a legal matter to your client",
    icon: Briefcase,
    path: "/matters/new",
    ctaLabel: "Create Matter",
    color: "text-amber-600",
    bgColor: "bg-amber-500/10",
  },
  {
    id: "add_documents",
    label: "3. Add Documents",
    description: "Upload contracts, evidence, and case documents",
    icon: FileText,
    path: "/documents",
    ctaLabel: "Upload Documents",
    color: "text-blue-600",
    bgColor: "bg-blue-500/10",
  },
  {
    id: "create_tasks",
    label: "4. Create Tasks",
    description: "Set up tasks and milestones for the matter",
    icon: CheckSquare,
    path: "/tasks",
    ctaLabel: "Create Tasks",
    color: "text-purple-600",
    bgColor: "bg-purple-500/10",
  },
  {
    id: "set_billing",
    label: "5. Set Up Billing",
    description: "Configure billing rates and payment arrangements",
    icon: DollarSign,
    path: "/billing",
    ctaLabel: "Set Up Billing",
    color: "text-emerald-600",
    bgColor: "bg-emerald-500/10",
  },
  {
    id: "log_time",
    label: "6. Log Time",
    description: "Track billable hours for the matter",
    icon: Clock,
    path: "/billing",
    ctaLabel: "Log Time",
    color: "text-cyan-600",
    bgColor: "bg-cyan-500/10",
  },
  {
    id: "create_invoice",
    label: "7. Create Invoice",
    description: "Bill your clients for work done",
    icon: Calendar,
    path: "/billing",
    ctaLabel: "Create Invoice",
    color: "text-orange-600",
    bgColor: "bg-orange-500/10",
  },
  {
    id: "complete",
    label: "Complete!",
    description: "All workflow steps completed",
    icon: CheckCircle2,
    path: "/",
    ctaLabel: "View Dashboard",
    color: "text-emerald-600",
    bgColor: "bg-emerald-500/10",
  },
];

export function getCurrentStage(
  hasClients: boolean,
  hasMatters: boolean,
  hasTimeEntries: boolean,
  hasInvoices: boolean
): WorkflowStage {
  if (!hasClients) return "create_client";
  if (!hasMatters) return "create_matter";
  if (!hasTimeEntries) return "log_time";
  if (!hasInvoices) return "create_invoice";
  return "complete";
}

export function getWorkflowProgress(
  hasClients: boolean,
  hasMatters: boolean,
  hasTimeEntries: boolean,
  hasInvoices: boolean
): {
  currentStage: WorkflowStage;
  completedSteps: number;
  totalSteps: number;
  percentage: number;
  nextStep: WorkflowStep | null;
  allStages: { id: WorkflowStage; label: string; isCompleted: boolean; isCurrent: boolean; isUpcoming: boolean }[];
} {
  // Determine which stages are completed
  const completedStages: WorkflowStage[] = [];
  if (hasClients) completedStages.push("create_client");
  if (hasMatters) completedStages.push("create_matter");
  // Documents and tasks are not tracked in the basic model, so we'll skip them for now
  if (hasTimeEntries) completedStages.push("log_time");
  if (hasInvoices) completedStages.push("create_invoice");

  const completedSteps = completedStages.length;
  const totalSteps = 4;
  const percentage = Math.round((completedSteps / totalSteps) * 100);
  
  const stageOrder: WorkflowStage[] = [
    "create_client",
    "create_matter", 
    "add_documents",
    "create_tasks",
    "set_billing",
    "log_time",
    "create_invoice",
    "complete",
  ];

  const currentStage = getCurrentStage(hasClients, hasMatters, hasTimeEntries, hasInvoices);
  const currentIndex = stageOrder.indexOf(currentStage);
  const nextStep = currentIndex < stageOrder.length - 1 
    ? WORKFLOW_STAGES[stageOrder.indexOf(stageOrder.find(s => s === currentStage) || "create_client")]
    : null;

  // Build all stages with their status
  const allStages = stageOrder.map((stage, index) => ({
    id: stage,
    label: WORKFLOW_STAGES[index]?.label || stage,
    isCompleted: completedStages.includes(stage),
    isCurrent: stage === currentStage,
    isUpcoming: index > completedSteps && stage !== "complete",
  }));

  return {
    currentStage,
    completedSteps,
    totalSteps,
    percentage,
    nextStep,
    allStages,
  };
}

export function getStageInfo(stage: WorkflowStage): WorkflowStep | undefined {
  return WORKFLOW_STAGES.find(s => s.id === stage);
}