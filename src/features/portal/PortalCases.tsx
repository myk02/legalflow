import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Briefcase,
  Search,
  Calendar,
  Gavel,
  User,
  AlertCircle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { format } from "date-fns";
import LoadingSpinner from "@/components/LoadingSpinner";

interface PortalCasesProps {
  clientId: Id<"clients">;
}

const statusColorMap: Record<string, string> = {
  active: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
  pending: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300",
  closed: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  hold: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
};

export default function PortalCases({ clientId }: PortalCasesProps) {
  const portalData = useQuery(api.portalEnhanced.getEnhancedPortalData, { clientId });
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (!portalData) return <LoadingSpinner />;

  const filteredMatters = portalData.matters.filter((m) => {
    const matchesSearch =
      m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.caseNumber || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.type || "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || m.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-2">
      <div>
        <h2 className="text-xl font-semibold">My Cases</h2>
        <p className="text-sm text-muted-foreground">
          View and track all your legal matters
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search cases..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="hold">On Hold</SelectItem>
            <SelectItem value="closed">Closed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filteredMatters.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-4">
            <Briefcase className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No cases found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filteredMatters.map((matter) => {
            const isExpanded = expandedId === matter._id;
            return (
              <Card key={matter._id}>
                <CardContent className="p-0">
                  <button
                    onClick={() =>
                      setExpandedId(isExpanded ? null : matter._id)
                    }
                    className="w-full text-left p-2 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold truncate">
                            {matter.title}
                          </h3>
                          <Badge
                            className={
                              statusColorMap[matter.status] || "bg-gray-100"
                            }
                          >
                            {matter.status.charAt(0).toUpperCase() +
                              matter.status.slice(1)}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                          {matter.caseNumber && (
                            <span className="flex items-center gap-1">
                              <Gavel className="h-3.5 w-3.5" />
                              {matter.caseNumber}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            Opened {format(matter.openDate, "MMM d, yyyy")}
                          </span>
                          <span>{matter.practiceArea}</span>
                        </div>
                      </div>
                      <div className="flex-shrink-0">
                        {isExpanded ? (
                          <ChevronUp className="h-5 w-5 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="h-5 w-5 text-muted-foreground" />
                        )}
                      </div>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="border-t px-4 py-4 space-y-2 bg-muted/30">
                      {matter.description && (
                        <p className="text-sm">{matter.description}</p>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                        {matter.practiceArea && (
                          <div className="flex items-center gap-2">
                            <Briefcase className="h-4 w-4 text-muted-foreground" />
                            <span className="text-muted-foreground">Practice Area:</span>
                            <span>{matter.practiceArea}</span>
                          </div>
                        )}
                        {matter.type && (
                          <div className="flex items-center gap-2">
                            <Gavel className="h-4 w-4 text-muted-foreground" />
                            <span className="text-muted-foreground">Type:</span>
                            <span>{matter.type}</span>
                          </div>
                        )}
                        {matter.opposingParty && (
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-muted-foreground" />
                            <span className="text-muted-foreground">Opposing Party:</span>
                            <span>{matter.opposingParty}</span>
                          </div>
                        )}
                        {matter.court && (
                          <div className="flex items-center gap-2">
                            <Gavel className="h-4 w-4 text-muted-foreground" />
                            <span className="text-muted-foreground">Court:</span>
                            <span>{matter.court}</span>
                          </div>
                        )}
                        {matter.nextDeadline && (
                          <div className="flex items-center gap-2">
                            <AlertCircle className="h-4 w-4 text-amber-500" />
                            <span className="text-muted-foreground">Next Deadline:</span>
                            <span className="font-medium">
                              {format(matter.nextDeadline, "MMM d, yyyy")}
                            </span>
                          </div>
                        )}
                        {matter.closeDate && (
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <span className="text-muted-foreground">Closed:</span>
                            <span>{format(matter.closeDate, "MMM d, yyyy")}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
