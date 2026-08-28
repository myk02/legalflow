/**
 * MatterKanbanView Component
 * Kanban board view for matters with status-based columns
 */

import { useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Id } from "@convex/_generated/dataModel";
import { KanbanBoard } from "@/features/matters/components/kanban";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Calendar, DollarSign, User, Clock } from "lucide-react";
import { format } from "date-fns";

interface Matter {
  _id: Id<"matters">;
  title: string;
  caseNumber?: string;
  status: string;
  practiceArea?: string;
  clientName?: string;
  assignedTo?: string;
  priority?: string;
  nextDeadline?: number;
  _creationTime: number;
}

interface MatterKanbanViewProps {
  matters: Matter[];
  isLoading?: boolean;
}

const DEFAULT_COLUMNS = [
  { id: "new", title: "New", color: "#3b82f6" },
  { id: "active", title: "Active", color: "#10b981" },
  { id: "discovery", title: "Discovery", color: "#f59e0b" },
  { id: "pre-trial", title: "Pre-Trial", color: "#8b5cf6" },
  { id: "trial", title: "Trial", color: "#ef4444" },
  { id: "closing", title: "Closing", color: "#6366f1" },
  { id: "closed", title: "Closed", color: "#6b7280" },
];

const PRIORITY_COLORS = {
  high: "destructive",
  medium: "default",
  low: "secondary",
} as const;

export function MatterKanbanView({ matters, isLoading }: MatterKanbanViewProps) {
  const { toast } = useToast();
  const updateMatterStatus = useMutation(api.matters.updateStatus);

  // Transform matters to kanban items
  const kanbanItems = matters.map((matter) => ({
    ...matter,
    id: matter._id,
    status: matter.status.toLowerCase().replace(/\s+/g, "-"),
  }));

  const handleMove = async (itemId: string, fromColumn: string, toColumn: string) => {
    try {
      await updateMatterStatus({
        id: itemId as Id<"matters">,
        status: toColumn.replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
      });

      toast({
        title: "Matter updated",
        description: `Status changed to ${toColumn.replace(/-/g, " ")}`,
      });
    } catch (error) {
      console.error("Error updating matter status:", error);
      toast({
        title: "Error",
        description: "Failed to update matter status",
        variant: "destructive",
      });
    }
  };

  const renderCard = (matter: Matter & { id: string; status: string }) => (
    <div className="space-y-2">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            {matter.caseNumber && (
              <span className="text-xs font-mono text-muted-foreground">
                #{matter.caseNumber}
              </span>
            )}
            {matter.priority && (
              <Badge
                variant={PRIORITY_COLORS[matter.priority as keyof typeof PRIORITY_COLORS]}
                className="text-xs"
              >
                {matter.priority}
              </Badge>
            )}
          </div>
          <h4 className="font-medium text-sm leading-tight line-clamp-2">
            {matter.title}
          </h4>
        </div>
      </div>

      {/* Meta Information */}
      <div className="space-y-2 text-xs text-muted-foreground">
        {matter.clientName && (
          <div className="flex items-center gap-2">
            <User className="h-3 w-3 flex-shrink-0" />
            <span className="truncate">{matter.clientName}</span>
          </div>
        )}

        {matter.practiceArea && (
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {matter.practiceArea}
            </Badge>
          </div>
        )}

        {matter.nextDeadline && (
          <div className="flex items-center gap-2">
            <Calendar className="h-3 w-3 flex-shrink-0" />
            <span className="truncate">
              {format(new Date(matter.nextDeadline), "MMM d, yyyy")}
            </span>
          </div>
        )}

        {matter.assignedTo && (
          <div className="flex items-center gap-2">
            <User className="h-3 w-3 flex-shrink-0" />
            <span className="truncate">Assigned: {matter.assignedTo}</span>
          </div>
        )}

        <div className="flex items-center gap-2 text-muted-foreground/60">
          <Clock className="h-3 w-3 flex-shrink-0" />
          <span className="truncate">
            Created {format(new Date(matter._creationTime), "MMM d")}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-full">
      <KanbanBoard
        columns={DEFAULT_COLUMNS}
        items={kanbanItems}
        onMove={handleMove}
        renderCard={renderCard}
        emptyStateMessage="No matters in this status"
        isLoading={isLoading}
        className="h-full"
      />
    </div>
  );
}
