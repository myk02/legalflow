import { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Clock, Search, User, Briefcase } from "lucide-react";
import { Doc } from "@convex/_generated/dataModel";

interface UnbilledTimeTabProps {
  entries: Doc<"timeEntries">[];
  clients: Doc<"clients">[];
  matters: Doc<"matters">[];
  getClientName: (clientId: string) => string;
  getMatterTitle: (matterId: string) => string;
  onCreateInvoice: (selectedIds: string[], total: number) => void;
}

export const UnbilledTimeTab = ({
  entries,
  clients,
  matters,
  getClientName,
  getMatterTitle,
  onCreateInvoice,
}: UnbilledTimeTabProps) => {
  const [selectedClient, setSelectedClient] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEntries, setSelectedEntries] = useState<Set<string>>(new Set());

  const filteredEntries = useMemo(() => {
    return entries.filter((e) => {
      const matter = matters.find((m) => m._id === e.matterId);
      const clientMatch = !selectedClient || matter?.clientId === selectedClient;
      const searchMatch =
        !searchQuery ||
        e.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        getMatterTitle(e.matterId).toLowerCase().includes(searchQuery.toLowerCase());
      return clientMatch && searchMatch;
    });
  }, [entries, matters, selectedClient, searchQuery, getMatterTitle]);

  const selectedTotal = useMemo(() => {
    return filteredEntries
      .filter((e) => selectedEntries.has(e._id))
      .reduce((sum, e) => sum + (e.duration / 60) * e.billableRate, 0);
  }, [filteredEntries, selectedEntries]);

  const toggleEntry = (id: string) => {
    const next = new Set(selectedEntries);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedEntries(next);
  };

  const selectAll = () => {
    if (selectedEntries.size === filteredEntries.length && filteredEntries.length > 0) {
      setSelectedEntries(new Set());
    } else {
      setSelectedEntries(new Set(filteredEntries.map((e) => e._id)));
    }
  };

  const handleCreateInvoice = () => {
    onCreateInvoice(Array.from(selectedEntries), selectedTotal);
    setSelectedEntries(new Set());
  };

  return (
    <div className="space-y-2">
      {/* Filters and Actions */}
      <Card className="legal-panel legal-panel--static">
        <CardContent className="p-2">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4" style={{ color: "var(--color-text-secondary)" }} />
              <Input
                placeholder="Search time entries..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 min-h-[44px]"
              />
            </div>
            <Select value={selectedClient || "all"} onValueChange={(v) => setSelectedClient(v === "all" ? "" : v)}>
              <SelectTrigger className="w-full sm:w-[200px] min-h-[44px]">
                <SelectValue placeholder="All clients" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All clients</SelectItem>
                {clients?.map((c) => (
                  <SelectItem key={c._id} value={c._id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedEntries.size > 0 && (
              <Button onClick={handleCreateInvoice} className="legal-btn-primary min-h-[44px]">
                Create Invoice (KES {selectedTotal.toLocaleString()})
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Time Entries List */}
      <Card className="legal-panel legal-panel--static">
        <CardContent className="p-0">
          {filteredEntries.length === 0 ? (
            <div className="p-12 text-center">
              <Clock className="h-12 w-12 mx-auto mb-3" style={{ color: "var(--color-text-secondary)", opacity: 0.5 }} />
              <p className="font-medium" style={{ color: "var(--color-text-secondary)" }}>No unbilled time entries</p>
              <p className="text-sm mt-1" style={{ color: "var(--color-text-secondary)" }}>
                Time entries will appear here once you track billable hours
              </p>
            </div>
          ) : (
            <div className="divide-y" style={{ borderColor: "var(--color-border)" }}>
              {/* Select All Header */}
              <div className="flex items-center gap-2 p-2 sticky top-0 z-10" style={{ backgroundColor: "var(--color-bg)" }}>
                <Checkbox
                  checked={selectedEntries.size === filteredEntries.length && filteredEntries.length > 0}
                  onCheckedChange={selectAll}
                />
                <span className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>
                  Select All ({selectedEntries.size} of {filteredEntries.length} selected)
                </span>
              </div>

              {/* Time Entries */}
              {filteredEntries.map((entry) => {
                const matter = matters?.find((m) => m._id === entry.matterId);
                const amount = (entry.duration / 60) * entry.billableRate;
                return (
                  <div
                    key={entry._id}
                    className="flex items-start gap-2 p-2 transition-colors cursor-pointer"
                    style={{ backgroundColor: "transparent" }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--color-bg)")}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                    onClick={() => toggleEntry(entry._id)}
                  >
                    <Checkbox
                      checked={selectedEntries.has(entry._id)}
                      onCheckedChange={() => toggleEntry(entry._id)}
                      onClick={(e) => e.stopPropagation()}
                    />
                    <div className="flex-1 min-w-0 space-y-2">
                      <p className="font-semibold text-sm sm:text-base" style={{ color: "var(--color-text-primary)" }}>{entry.description}</p>
                      <div className="flex flex-wrap gap-2 text-xs sm:text-sm" style={{ color: "var(--color-text-secondary)" }}>
                        <div className="flex items-center gap-1.5">
                          <Briefcase className="h-3.5 w-3.5" />
                          <span>{getMatterTitle(entry.matterId)}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <User className="h-3.5 w-3.5" />
                          <span>{getClientName(matter?.clientId || "")}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
                        {(entry.duration / 60).toFixed(1)}h @ KES {entry.billableRate.toLocaleString()}
                      </p>
                      <p className="font-bold text-base" style={{ color: "var(--color-text-primary)" }}>KES {amount.toLocaleString()}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
