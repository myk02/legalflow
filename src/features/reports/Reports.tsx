import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart3 } from "lucide-react";
import { motion, MotionConfig, type Variants } from "framer-motion";
import { LegalPageShell } from "@/components/layout/LegalPageShell";
import { ReportsOverview } from "@/features/reports/components/ReportsOverview";
import { ReportsMatters } from "@/features/reports/components/ReportsMatters";
import { ReportsFinancials } from "@/features/reports/components/ReportsFinancials";
import { ReportsStaff } from "@/features/reports/components/ReportsStaff";
import { useActivityLogger } from "@/hooks/useActivityLogger";
import { ExportMenu } from "@/features/reports/components/ExportMenu";
import { exportUtils } from "@/lib/reportUtils";

const containerVariants: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.08, delayChildren: 0.05 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.21, 0.47, 0.32, 0.98] },
  },
};

export default function ReportsPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  const { logAction } = useActivityLogger("Reports");
  const stats = useQuery(api.reports.getDashboardStats);
  const revenueTrends = useQuery(api.reports.getRevenueTrends, { range: "6months" });
  const revenueTrendsYear = useQuery(api.reports.getRevenueTrends, { range: "year" });
  const caseDistribution = useQuery(api.reports.getCaseDistribution);
  const attorneyMetrics = useQuery(api.reports.getAttorneyMetrics);

  const getExportData = (): Record<string, unknown>[] => {
    switch (activeTab) {
      case "financials": {
        const rows: Record<string, unknown>[] = [];
        if (stats) {
          rows.push(
            { metric: "outstandingInvoices", value: stats.outstandingAmount },
            { metric: "monthlyRevenue", value: stats.monthlyRevenue },
            { metric: "monthlyBillableHours", value: stats.monthlyBillableHours }
          );
        }
        (revenueTrendsYear ?? revenueTrends ?? []).forEach((point) => {
          rows.push({ month: point.name, revenue: point.value });
        });
        return rows.length > 0 ? rows : [{ note: "No financial data available" }];
      }
      case "staff":
        if (!attorneyMetrics || attorneyMetrics.length === 0) {
          return [{ note: "No staff metrics available" }];
        }
        return attorneyMetrics.map((attorney) => ({
          attorney: attorney.name,
          billableHours: attorney.hours,
          billableValue: attorney.value,
        }));
      case "matters": {
        if (!caseDistribution) {
          return [{ note: "No matter data available" }];
        }
        const rows: Record<string, unknown>[] = [];
        if (caseDistribution.metrics) {
          rows.push(
            { metric: "activeMatters", value: caseDistribution.metrics.activeMatters },
            { metric: "closedMatters", value: caseDistribution.metrics.closedMatters },
            { metric: "avgResolutionDays", value: caseDistribution.metrics.avgResolutionDays ?? "" },
            { metric: "mattersWithDeadlines", value: caseDistribution.metrics.mattersWithDeadlines }
          );
        }
        caseDistribution.byStatus?.forEach((item) => {
          rows.push({ category: "status", name: item.name, count: item.value });
        });
        caseDistribution.byPracticeArea?.forEach((item) => {
          rows.push({ category: "practiceArea", name: item.name, count: item.value });
        });
        caseDistribution.volumeOverTime?.forEach((item) => {
          rows.push({ category: "volume", month: item.month, opened: item.opened, closed: item.closed });
        });
        caseDistribution.byAttorney?.forEach((item) => {
          rows.push({ category: "attorney", name: item.name, count: item.value });
        });
        return rows;
      }
      default: {
        const rows: Record<string, unknown>[] = [];
        if (stats) {
          rows.push(
            { metric: "activeCases", value: stats.activeCases },
            { metric: "monthlyRevenue", value: stats.monthlyRevenue },
            { metric: "billableHours", value: stats.monthlyBillableHours },
            { metric: "outstanding", value: stats.outstandingAmount }
          );
        }
        (revenueTrends ?? []).forEach((point) => {
          rows.push({ month: point.name, revenue: point.value });
        });
        return rows.length > 0 ? rows : [{ note: "No overview data available" }];
      }
    }
  };

  return (
    <LegalPageShell
      className="legal-emerald"
      title="Reports"
      description="Firm performance at a glance"
      icon={BarChart3}
    >
      <MotionConfig reducedMotion="user">
        <motion.div variants={containerVariants} initial="hidden" animate="show">
          <motion.div variants={itemVariants} id="report-root" className="flex justify-end -mt-1 mb-1">
            <ExportMenu
              reportType={activeTab}
              onSchedule={() => navigate("/reports/library")}
              onExport={async (format) => {
                const now = new Date();
                const baseName = `report-${activeTab}-${now.toISOString().slice(0, 10)}`;
                const data = getExportData();

                if (format === "csv") {
                  exportUtils.exportToCSV(data as Record<string, unknown>[], `${baseName}.csv`);
                } else if (format === "excel") {
                  exportUtils.exportToExcel(data as Record<string, unknown>[], `${baseName}.xlsx`);
                } else if (format === "pdf") {
                  await exportUtils.exportToPDF("report-root", `${baseName}.pdf`);
                }
              }}
            />
          </motion.div>

          <motion.div variants={itemVariants}>
            <div className="legal-panel legal-panel--static p-2 sm:p-4">
              <Tabs
                value={activeTab}
                onValueChange={(tab) => {
                  setActiveTab(tab);
                  logAction(`Viewed ${tab} report`);
                }}
              >
                <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 mb-4">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="matters">Matters</TabsTrigger>
                  <TabsTrigger value="financials">Revenue</TabsTrigger>
                  <TabsTrigger value="staff">Staff</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="mt-0" asChild>
                  <motion.div variants={itemVariants}>
                    <ReportsOverview />
                  </motion.div>
                </TabsContent>
                <TabsContent value="matters" className="mt-0" asChild>
                  <motion.div variants={itemVariants}>
                    <ReportsMatters />
                  </motion.div>
                </TabsContent>
                <TabsContent value="financials" className="mt-0" asChild>
                  <motion.div variants={itemVariants}>
                    <ReportsFinancials />
                  </motion.div>
                </TabsContent>
                <TabsContent value="staff" className="mt-0" asChild>
                  <motion.div variants={itemVariants}>
                    <ReportsStaff />
                  </motion.div>
                </TabsContent>
              </Tabs>
            </div>
          </motion.div>
        </motion.div>
      </MotionConfig>
    </LegalPageShell>
  );
}
