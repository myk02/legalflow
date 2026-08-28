import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Clock, Plus, DollarSign } from "lucide-react";
import { format } from "date-fns";

interface MatterTimeTabProps {
  matterId: Id<"matters">;
}

export function MatterTimeTab({ matterId }: MatterTimeTabProps) {
  const timeEntries = useQuery(api.timeEntries.listByMatter, { matterId });
  
  const totalHours = timeEntries?.reduce((sum, entry) => sum + entry.duration, 0) || 0;
  const totalBilled = timeEntries?.reduce((sum, entry) => sum + (entry.duration * entry.billableRate), 0) || 0;
  const unbilledEntries = timeEntries?.filter(entry => !entry.billed) || [];

  return (
    <div className="space-y-2">
      {/* Summary Cards */}
      <div className="grid gap-2 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Hours</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalHours.toFixed(1)}</div>
            <p className="text-xs text-muted-foreground">All time logged</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Billed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalBilled.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Revenue generated</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Unbilled Entries</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{unbilledEntries.length}</div>
            <p className="text-xs text-muted-foreground">Ready to invoice</p>
          </CardContent>
        </Card>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <Button>
          <Clock className="h-4 w-4 mr-2" />
          Start Timer
        </Button>
        <Button variant="outline">
          <Plus className="h-4 w-4 mr-2" />
          Add Entry
        </Button>
        <Button variant="outline">
          <DollarSign className="h-4 w-4 mr-2" />
          Create Invoice
        </Button>
      </div>

      {/* Time Entries List */}
      <Card>
        <CardHeader>
          <CardTitle>Time Entries</CardTitle>
        </CardHeader>
        <CardContent>
          {timeEntries?.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-4">
              <Clock className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No time entries</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Start tracking your billable hours
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {timeEntries?.map((entry) => (
                <div key={entry._id} className="flex items-center justify-between p-2 border rounded-lg">
                  <div className="flex items-center gap-2">
                    <Clock className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium">{entry.description}</p>
                      <p className="text-sm text-muted-foreground">
                        {format(entry.date, "MMM dd, yyyy")} · {entry.duration} hrs
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">${(entry.duration * entry.billableRate).toFixed(2)}</p>
                    <p className="text-sm text-muted-foreground">
                      {entry.billed ? "Billed" : "Unbilled"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
