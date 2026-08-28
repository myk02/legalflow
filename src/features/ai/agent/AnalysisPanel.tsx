import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Users, Briefcase, Calendar, CheckSquare, DollarSign, FileText, UserPlus, Activity, TrendingUp, Clock } from "lucide-react";
import { CompactBadge } from "@/components/compact";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

interface AnalysisPanelProps {
  data: any;
}

export function AnalysisPanel({ data }: AnalysisPanelProps) {
  const modules = data.modules || {};
  const insights = data.insights || [];

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="section-title-compact">Practice Intelligence</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="clients" className="space-y-2">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="clients" className="text-xs">
              <Users className="h-3 w-3 mr-1" />
              Clients
            </TabsTrigger>
            <TabsTrigger value="matters" className="text-xs">
              <Briefcase className="h-3 w-3 mr-1" />
              Matters
            </TabsTrigger>
            <TabsTrigger value="calendar" className="text-xs">
              <Calendar className="h-3 w-3 mr-1" />
              Calendar
            </TabsTrigger>
            <TabsTrigger value="insights" className="text-xs">
              <TrendingUp className="h-3 w-3 mr-1" />
              Insights
            </TabsTrigger>
          </TabsList>

          <TabsContent value="clients" className="space-y-2">
            <AnalysisSection
              title="Clients Overview"
              icon={<Users className="h-4 w-4" />}
              metrics={[
                { label: "Total Clients", value: modules.clients?.total || 0 },
                { label: "Active", value: modules.clients?.active || 0, badge: "success" },
                { label: "Inactive", value: modules.clients?.inactive || 0 },
                { label: "At Risk", value: modules.clients?.atRisk || 0, badge: modules.clients?.atRisk > 0 ? "warning" : undefined },
                { label: "With Portal", value: modules.clients?.withPortalAccess || 0 },
                { label: "Engagement Rate", value: `${modules.clients?.engagementRate || 0}%` },
              ]}
            />
            
            {(modules.clients?.newThisWeek > 0 || modules.clients?.newThisMonth > 0) && (
              <AnalysisSection
                title="Growth Metrics"
                icon={<UserPlus className="h-4 w-4" />}
                metrics={[
                  { label: "New This Week", value: modules.clients?.newThisWeek || 0, badge: "success" },
                  { label: "New This Month", value: modules.clients?.newThisMonth || 0, badge: "success" },
                ]}
              />
            )}
            
            <Button variant="outline" size="sm" asChild className="w-full">
              <Link to="/clients">View All Clients →</Link>
            </Button>
          </TabsContent>

          <TabsContent value="matters" className="space-y-2">
            <AnalysisSection
              title="Matters Overview"
              icon={<Briefcase className="h-4 w-4" />}
              metrics={[
                { label: "Total Matters", value: modules.matters?.total || 0 },
                { label: "Active", value: modules.matters?.active || 0, badge: "success" },
                { label: "With Overdue Deadlines", value: modules.matters?.withOverdueDeadlines || 0, badge: modules.matters?.withOverdueDeadlines > 0 ? "danger" : undefined },
                { label: "Stalled", value: modules.matters?.stalled || 0, badge: modules.matters?.stalled > 0 ? "warning" : undefined },
                { label: "Avg Tasks/Matter", value: modules.matters?.avgTasksPerMatter || 0 },
                { label: "Health Score", value: `${modules.matters?.healthScore || 0}%` },
              ]}
            />
            
            {modules.matters?.byStatus && (
              <div className="space-y-2">
                <div className="text-xs font-medium text-muted-foreground">By Status</div>
                <div className="space-y-1">
                  {Object.entries(modules.matters.byStatus).map(([status, count]: [string, any]) => (
                    <div key={status} className="flex items-center justify-between text-sm">
                      <span className="capitalize">{status.replace('_', ' ')}</span>
                      <CompactBadge variant="default" size="xs">{count}</CompactBadge>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            <Button variant="outline" size="sm" asChild className="w-full">
              <Link to="/matters">View All Matters →</Link>
            </Button>
          </TabsContent>

          <TabsContent value="calendar" className="space-y-2">
            <AnalysisSection
              title="Today's Schedule"
              icon={<Calendar className="h-4 w-4" />}
              metrics={[
                { label: "Appointments Today", value: modules.calendar?.todayAppointments || 0 },
                { label: "Court Dates Today", value: modules.calendar?.todayCourtDates || 0, badge: modules.calendar?.todayCourtDates > 0 ? "danger" : undefined },
                { label: "Overdue Deadlines", value: modules.calendar?.overdueDeadlines || 0, badge: modules.calendar?.overdueDeadlines > 0 ? "danger" : undefined },
              ]}
            />

            <AnalysisSection
              title="Upcoming Schedule"
              icon={<Clock className="h-4 w-4" />}
              metrics={[
                { label: "Appointments This Week", value: modules.calendar?.weekAppointments || 0 },
                { label: "Critical Deadlines (7d)", value: modules.calendar?.criticalDeadlines || 0, badge: modules.calendar?.criticalDeadlines > 0 ? "warning" : undefined },
                { label: "Upcoming Deadlines (30d)", value: modules.calendar?.upcomingDeadlines || 0 },
                { label: "Court Dates (30d)", value: modules.calendar?.upcomingCourtDates || 0 },
                { label: "Calendar Load Score", value: `${modules.calendar?.loadScore || 0}/100` },
              ]}
            />

            <AnalysisSection
              title="Tasks Overview"
              icon={<CheckSquare className="h-4 w-4" />}
              metrics={[
                { label: "Total Tasks", value: modules.tasks?.total || 0 },
                { label: "Open Tasks", value: modules.tasks?.open || 0 },
                { label: "Overdue", value: modules.tasks?.overdue || 0, badge: modules.tasks?.overdue > 0 ? "danger" : undefined },
                { label: "Completed", value: modules.tasks?.completed || 0, badge: "success" },
                { label: "Completion Rate", value: `${modules.tasks?.completionRate || 0}%` },
              ]}
            />
            
            <Button variant="outline" size="sm" asChild className="w-full">
              <Link to="/calendar">View Calendar →</Link>
            </Button>
          </TabsContent>

          <TabsContent value="insights" className="space-y-2">
            <AnalysisSection
              title="Billing & Revenue"
              icon={<DollarSign className="h-4 w-4" />}
              metrics={[
                { label: "Hours This Month", value: `${modules.billing?.hoursThisMonth || 0}h` },
                { label: "Revenue MTD", value: `$${modules.billing?.revenueThisMonth?.toLocaleString() || 0}` },
                { label: "Outstanding", value: `$${modules.billing?.outstanding?.toLocaleString() || 0}` },
                { label: "Overdue Invoices", value: modules.billing?.overdueInvoices || 0, badge: modules.billing?.overdueInvoices > 0 ? "danger" : undefined },
                { label: "Collection Rate", value: `${modules.billing?.collectionRate || 0}%` },
                { label: "Billing Health", value: `${modules.billing?.healthScore || 0}%` },
              ]}
            />

            <AnalysisSection
              title="Unbilled Work"
              icon={<DollarSign className="h-4 w-4" />}
              metrics={[
                { label: "Unbilled Hours", value: `${modules.billing?.unbilledHours || 0}h`, badge: modules.billing?.unbilledHours > 20 ? "warning" : undefined },
                { label: "Est. Value", value: `$${modules.billing?.estimatedUnbilledValue?.toLocaleString() || 0}` },
              ]}
            />

            <AnalysisSection
              title="Activity & Productivity"
              icon={<Activity className="h-4 w-4" />}
              metrics={[
                { label: "Actions (7 days)", value: modules.activity?.total || 0 },
                { label: "Productivity Score", value: `${modules.activity?.productivityScore || 0}/100` },
              ]}
            />

            {modules.activity?.mostUsedPages && modules.activity.mostUsedPages.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-medium text-muted-foreground">Most Active Pages</div>
                <div className="space-y-1">
                  {modules.activity.mostUsedPages.slice(0, 5).map((page: any, i: number) => (
                    <div key={i} className="flex items-center justify-between text-sm">
                      <span>{page.page}</span>
                      <CompactBadge variant="default" size="xs">{page.count}</CompactBadge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {insights && insights.length > 0 && (
              <div className="space-y-2 pt-2 border-t">
                <div className="text-xs font-medium text-muted-foreground">AI Recommendations</div>
                <div className="space-y-2">
                  {insights.slice(0, 3).map((insight: any, i: number) => (
                    <div key={i} className="p-2 rounded-lg border bg-muted/30 text-xs">
                      <div className="font-medium mb-1">{insight.title}</div>
                      <div className="text-muted-foreground">{insight.description}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

interface AnalysisSectionProps {
  title: string;
  icon: React.ReactNode;
  metrics: Array<{
    label: string;
    value: string | number;
    badge?: "success" | "warning" | "danger";
  }>;
}

function AnalysisSection({ title, icon, metrics }: AnalysisSectionProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-sm font-medium">
        {icon}
        {title}
      </div>
      <div className="space-y-1.5">
        {metrics.map((metric, i) => (
          <div key={i} className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{metric.label}</span>
            <div className="flex items-center gap-2">
              <span className="font-medium">{metric.value}</span>
              {metric.badge && (
                <CompactBadge variant={metric.badge} size="xs">
                  {metric.badge === "success" ? "✓" : "!"}
                </CompactBadge>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
