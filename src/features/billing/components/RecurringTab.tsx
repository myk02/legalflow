import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Doc, Id } from "@convex/_generated/dataModel";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Repeat, PauseCircle, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

const FREQUENCY_LABEL: Record<string, string> = {
  weekly: "Weekly",
  biweekly: "Every 2 weeks",
  monthly: "Monthly",
  quarterly: "Quarterly",
  yearly: "Yearly",
};

type RecurringRow = Doc<"recurringInvoices">;

export function RecurringTab() {
  const schedules = useQuery(api.invoices.listRecurring);
  const clients = useQuery(api.clients.list);
  const deactivate = useMutation(api.invoices.deactivateRecurring);
  const { toast } = useToast();
  const [confirmTarget, setConfirmTarget] = useState<RecurringRow | null>(null);
  const [workingId, setWorkingId] = useState<string | null>(null);

  const getClientName = (clientId: string) =>
    clients?.find((c) => c._id === clientId)?.name ?? "Unknown client";

  const handleDeactivate = async () => {
    if (!confirmTarget) return;
    setWorkingId(confirmTarget._id);
    try {
      await deactivate({ id: confirmTarget._id as Id<"recurringInvoices"> });
      toast({
        title: "Schedule paused",
        description: `${confirmTarget.description || "Recurring invoice"} will no longer generate.`,
      });
      setConfirmTarget(null);
    } catch (error) {
      console.error("Failed to pause schedule:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Could not pause the schedule",
        variant: "destructive",
      });
    } finally {
      setWorkingId(null);
    }
  };

  if (schedules === undefined) {
    return (
      <div className="py-10 text-center text-muted-foreground animate-pulse text-sm">
        Loading schedules…
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">
        Recurring invoices generate automatically on their schedule. Pausing stops future
        generations without deleting history.
      </p>

      {schedules.length === 0 ? (
        <Card className="legal-panel legal-panel--static">
          <CardContent className="p-8 text-center">
            <Repeat className="h-8 w-8 mx-auto mb-2 opacity-40" />
            <p className="text-sm font-medium">No recurring invoices yet</p>
            <p className="text-xs text-muted-foreground mt-1">
              Use “Recurring” in the header to bill a standing fee automatically.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {schedules.map((s) => (
            <Card key={s._id} className="legal-panel legal-panel--static">
              <CardContent className="p-2 flex flex-col sm:flex-row sm:items-center gap-2">
                <div className="flex items-start gap-2 flex-1 min-w-0">
                  <div className="p-2 rounded-md bg-accent/10 shrink-0">
                    <Repeat className="h-4 w-4 text-accent" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{s.description || "Recurring invoice"}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {getClientName(s.clientId)} · {FREQUENCY_LABEL[s.frequency ?? ""] ?? s.frequency}
                      {s.isActive
                        ? ` · next ${format(new Date(s.nextGeneration), "MMM d")}`
                        : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-semibold tabular-nums">
                    KES {s.amount.toLocaleString()}
                  </span>
                  <Badge
                    variant="outline"
                    className={
                      s.isActive
                        ? "border-emerald-500/40 text-emerald-600 dark:text-emerald-400"
                        : "border-border text-muted-foreground"
                    }
                  >
                    {s.isActive ? "Active" : "Paused"}
                  </Badge>
                  {s.isActive && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setConfirmTarget(s)}
                      disabled={workingId === s._id}
                    >
                      {workingId === s._id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <PauseCircle className="h-4 w-4 mr-1.5" />
                      )}
                      Pause
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={Boolean(confirmTarget)} onOpenChange={(open) => !open && setConfirmTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Pause this recurring invoice?</DialogTitle>
            <DialogDescription>
              No further invoices will be generated for{" "}
              <strong>{confirmTarget?.description}</strong> until you create a new schedule.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeactivate} disabled={!confirmTarget}>
              Pause schedule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
