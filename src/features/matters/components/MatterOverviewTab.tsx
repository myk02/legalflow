import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, User, Building, Gavel, FileText, Clock, DollarSign, Edit, CheckSquare } from "lucide-react";
import { format } from "date-fns";
import type { Doc } from "@convex/_generated/dataModel";

interface MatterOverviewTabProps {
  matter: Doc<"matters">;
  client: Doc<"clients"> | null | undefined;
  stats: {
    taskCount: number;
    completedTaskCount: number;
    documentCount: number;
    totalHours: number;
    totalBilled: number;
  };
  onEdit?: () => void;
}

export function MatterOverviewTab({ matter, client, stats, onEdit }: MatterOverviewTabProps) {
  return (
    <div className="grid gap-2 lg:grid-cols-3">
      {/* Main Content - Left Column */}
      <div className="lg:col-span-2 space-y-2">
        {/* Matter Details Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Matter Details</CardTitle>
            <Button variant="ghost" size="sm" onClick={onEdit}>
              <Edit className="h-4 w-4 mr-2" />
              Edit
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="grid gap-2 md:grid-cols-2">
              <div className="flex items-start gap-2">
                <User className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Client</p>
                  <p className="text-base font-semibold">{client?.name || "Unknown"}</p>
                  {client?.email && (
                    <p className="text-sm text-muted-foreground">{client.email}</p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2">
                <Building className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Practice Area</p>
                  <Badge variant="secondary" className="mt-1">
                    {matter.practiceArea}
                  </Badge>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <Calendar className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Open Date</p>
                  <p className="text-base">{format(matter.openDate, "MMM dd, yyyy")}</p>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <Gavel className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Status</p>
                  <Badge className="mt-1">{matter.status}</Badge>
                </div>
              </div>

              {matter.opposingParty && (
                <div className="flex items-start gap-2">
                  <User className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Opposing Party</p>
                    <p className="text-base">{matter.opposingParty}</p>
                  </div>
                </div>
              )}

              {matter.court && (
                <div className="flex items-start gap-2">
                  <Building className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Court</p>
                    <p className="text-base">{matter.court}</p>
                  </div>
                </div>
              )}
            </div>

            {matter.description && (
              <div className="pt-4 border-t">
                <p className="text-sm font-medium text-muted-foreground mb-2">Description</p>
                <p className="text-base">{matter.description}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-start gap-2 text-sm">
                <div className="rounded-full bg-blue-100 p-2">
                  <FileText className="h-4 w-4 text-blue-600" />
                </div>
                <div className="flex-1">
                  <p className="font-medium">Document uploaded</p>
                  <p className="text-muted-foreground">Motion.pdf added</p>
                  <p className="text-xs text-muted-foreground mt-1">2 hours ago</p>
                </div>
              </div>
              <div className="flex items-start gap-2 text-sm">
                <div className="rounded-full bg-green-100 p-2">
                  <Clock className="h-4 w-4 text-green-600" />
                </div>
                <div className="flex-1">
                  <p className="font-medium">Time logged</p>
                  <p className="text-muted-foreground">2.5 hours - Client meeting</p>
                  <p className="text-xs text-muted-foreground mt-1">5 hours ago</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Sidebar - Right Column */}
      <div className="space-y-2">
        {/* Quick Stats */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Stats</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">Documents</span>
              </div>
              <span className="text-lg font-semibold">{stats.documentCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">Tasks</span>
              </div>
              <span className="text-lg font-semibold">
                {stats.completedTaskCount}/{stats.taskCount}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">Hours Logged</span>
              </div>
              <span className="text-lg font-semibold">{stats.totalHours.toFixed(1)}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">Total Billed</span>
              </div>
              <span className="text-lg font-semibold">
                ${stats.totalBilled.toLocaleString()}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button variant="outline" className="w-full justify-start" size="sm">
              <FileText className="h-4 w-4 mr-2" />
              Add Document
            </Button>
            <Button variant="outline" className="w-full justify-start" size="sm">
              <CheckSquare className="h-4 w-4 mr-2" />
              Create Task
            </Button>
            <Button variant="outline" className="w-full justify-start" size="sm">
              <Clock className="h-4 w-4 mr-2" />
              Log Time
            </Button>
            <Button variant="outline" className="w-full justify-start" size="sm">
              <DollarSign className="h-4 w-4 mr-2" />
              Create Invoice
            </Button>
          </CardContent>
        </Card>

        {/* Progress Card */}
        <Card>
          <CardHeader>
            <CardTitle>Task Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>{stats.completedTaskCount} of {stats.taskCount} completed</span>
                <span className="font-semibold">
                  {stats.taskCount > 0 
                    ? Math.round((stats.completedTaskCount / stats.taskCount) * 100)
                    : 0}%
                </span>
              </div>
              <div className="h-2 bg-secondary rounded-full overflow-hidden">
                <div 
                  className="h-full bg-primary transition-all"
                  style={{ 
                    width: stats.taskCount > 0 
                      ? `${(stats.completedTaskCount / stats.taskCount) * 100}%`
                      : '0%'
                  }}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
