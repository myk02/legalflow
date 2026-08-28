import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ShieldAlert, ShieldCheck, ShieldQuestion } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

type ConflictEntry = {
  type: string;
  description: string;
  relatedClientId?: Id<"clients">;
  relatedMatterId?: Id<"matters">;
  severity: string;
};

function StatusBadge({ status }: { status?: string }) {
  switch (status) {
    case "clear":
      return (
        <Badge className="bg-green-600/15 text-green-700 dark:text-green-400 border-0 text-[10px]">
          <ShieldCheck className="mr-1 h-3 w-3" /> Clear
        </Badge>
      );
    case "potential_conflict":
      return (
        <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border-0 text-[10px]">
          <ShieldQuestion className="mr-1 h-3 w-3" /> Potential conflict
        </Badge>
      );
    case "conflict_found":
      return (
        <Badge variant="destructive" className="text-[10px]">
          <ShieldAlert className="mr-1 h-3 w-3" /> Conflict found
        </Badge>
      );
    default:
      return (
        <Badge variant="secondary" className="text-[10px]">
          Not checked
        </Badge>
      );
  }
}

/**
 * Runs and displays conflict-of-interest checks against existing clients
 * and opposing parties. Place inside a client page (clientId) or a matter
 * page (matterId).
 */
export function ConflictCheckCard({
  clientId,
  matterId,
}: {
  clientId?: Id<"clients">;
  matterId?: Id<"matters">;
}) {
  const { toast } = useToast();
  const [running, setRunning] = useState(false);
  const [resolutionNote, setResolutionNote] = useState("");
  const [acknowledging, setAcknowledging] = useState(false);

  const clientChecks = useQuery(
    api.conflictChecks.getByClient,
    clientId ? { clientId } : "skip"
  );
  const matterChecks = useQuery(
    api.conflictChecks.getByMatter,
    !clientId && matterId ? { matterId } : "skip"
  );
  const checks = clientId ? clientChecks : matterChecks;

  const performCheck = useMutation(api.conflictChecks.performCheck);
  const updateResolution = useMutation(api.conflictChecks.updateResolution);

  const latest = checks?.[0];

  const handleRun = async () => {
    setRunning(true);
    try {
      await performCheck({
        clientId,
        matterId,
        checkType: clientId ? "manual_client" : "manual_matter",
      });
      toast({ title: "Conflict check complete" });
    } catch (error) {
      console.error("Conflict check failed:", error);
      toast({
        title: "Conflict check failed",
        description: error instanceof Error ? error.message : undefined,
        variant: "destructive",
      });
    } finally {
      setRunning(false);
    }
  };

  const handleAcknowledge = async () => {
    if (!latest) return;
    setAcknowledging(true);
    try {
      await updateResolution({
        id: latest._id,
        resolution: resolutionNote.trim() || "Reviewed by staff",
        status: "acknowledged",
      });
      setResolutionNote("");
      toast({ title: "Conflict marked as reviewed" });
    } catch (error) {
      console.error("Failed to update resolution:", error);
      toast({ title: "Failed to save", variant: "destructive" });
    } finally {
      setAcknowledging(false);
    }
  };

  return (
    <Card className="legal-panel legal-panel--static border shadow-none">
      <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-sm font-semibold">Conflict check</CardTitle>
        <div className="flex items-center gap-2">
          <StatusBadge status={latest?.status ?? "pending"} />
          <Button size="sm" variant="outline" className="h-7 text-xs" onClick={handleRun} disabled={running}>
            {running ? (
              <>
                <Loader2 className="mr-1 h-3 w-3 animate-spin" /> Checking…
              </>
            ) : (
              "Run check"
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {!checks ? null : !latest ? (
          <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
            No checks yet. Run one to screen against existing clients and opposing parties.
          </p>
        ) : (
          <>
            <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
              Last checked {format(new Date(latest.performedDate), "MMM d, yyyy 'at' h:mm a")} ·{" "}
              {latest.checkType.replace(/_/g, " ")}
            </p>
            {latest.status === "clear" || latest.status === "acknowledged" ? (
              <p className="text-xs text-green-700 dark:text-green-400 flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5" />
                {latest.status === "acknowledged"
                  ? `Reviewed: ${latest.resolution ?? ""}`
                  : "No conflicts detected."}
              </p>
            ) : (
              <>
                <ul className="space-y-1.5">
                  {(latest.conflictsFound as ConflictEntry[]).map((c, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs">
                      <Badge
                        variant="outline"
                        className={`text-[10px] shrink-0 ${
                          c.severity === "high"
                            ? "border-red-300 text-red-700 dark:text-red-400"
                            : "border-amber-300 text-amber-700 dark:text-amber-400"
                        }`}
                      >
                        {c.severity}
                      </Badge>
                      <span style={{ color: "var(--color-text-primary)" }}>{c.description}</span>
                    </li>
                  ))}
                </ul>
                {latest.status !== "acknowledged" && (
                  <div className="flex items-center gap-1.5 pt-1">
                    <Input
                      value={resolutionNote}
                      onChange={(e) => setResolutionNote(e.target.value)}
                      placeholder="Resolution note (e.g. conflict waived by partner)"
                      className="h-7 text-xs"
                    />
                    <Button size="sm" variant="secondary" className="h-7 text-xs shrink-0" onClick={handleAcknowledge} disabled={acknowledging}>
                      {acknowledging ? <Loader2 className="h-3 w-3 animate-spin" /> : "Acknowledge"}
                    </Button>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
