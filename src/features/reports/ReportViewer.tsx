import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useNavigate, useParams } from "react-router-dom";
import { LegalPageShell } from "@/components/layout/LegalPageShell";
import { FileText, Calendar, RefreshCw } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { exportUtils } from "@/lib/reportUtils";
import { ExportMenu } from "@/features/reports/components/ExportMenu";
import { Id } from "@convex/_generated/dataModel";

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884d8", "#82ca9d"];

export function ReportViewer() {
  const navigate = useNavigate();
  const { reportId } = useParams<{ reportId: string }>();
  const reportResult = useQuery(
    api.reports.executor.execute,
    reportId ? { reportId: reportId as Id<"customReports"> } : "skip"
  );

  if (!reportId) {
    return (
      <LegalPageShell
        className="legal-emerald"
        title="Report"
        description="Report not found"
        icon={FileText}
        back={{ label: "Reports", href: "/reports/library" }}
      >
        <Button variant="outline" className="legal-btn-outline" onClick={() => navigate("/reports")}>
          Back to reports
        </Button>
      </LegalPageShell>
    );
  }

  if (!reportResult) {
    return (
      <LegalPageShell
        className="legal-emerald"
        title="Report"
        description="Loading…"
        icon={FileText}
        back={{ label: "Reports", href: "/reports/library" }}
      >
        <div className="flex items-center justify-center py-16">
          <RefreshCw className="h-6 w-6 animate-spin" style={{ color: "var(--color-text-secondary)" }} />
        </div>
      </LegalPageShell>
    );
  }

  const { report, data, rowCount, executedAt } = reportResult;

  const renderVisualization = () => {
    if (!report.visualization || report.visualization.type === "table") {
      return renderTable();
    }

    const chartData = prepareChartData(data, report);

    switch (report.visualization.type) {
      case "bar":
        return (
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="value" fill="#0088FE" />
            </BarChart>
          </ResponsiveContainer>
        );

      case "line":
        return (
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="value" stroke="#0088FE" />
            </LineChart>
          </ResponsiveContainer>
        );

      case "pie":
        return (
          <ResponsiveContainer width="100%" height={400}>
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={120}
                fill="#8884d8"
                dataKey="value"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        );

      default:
        return renderTable();
    }
  };

  const renderTable = () => {
    if (!data || data.length === 0) {
      return (
        <div className="text-center py-4" style={{ color: "var(--color-text-secondary)" }}>
          No data to display
        </div>
      );
    }

    const columns = report.fields;

    return (
      <div className="border rounded-lg overflow-auto max-h-[600px]">
        <Table>
          <TableHeader className="sticky top-0 bg-background">
            <TableRow>
              {columns.map((column) => (
                <TableHead key={column}>{column}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row, index) => (
              <TableRow key={index}>
                {columns.map((column) => (
                  <TableCell key={column}>{formatCellValue(row[column])}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  };

  return (
    <LegalPageShell
      className="legal-emerald"
      title={report.name}
      description={
        <span className="flex flex-wrap items-center gap-2">
          {report.description && <span>{report.description}</span>}
          <Badge variant="secondary">{report.category}</Badge>
        </span>
      }
      icon={FileText}
      back={{ label: "Reports", href: "/reports/library" }}
      headerActions={
        <>
          <Button
            variant="outline"
            size="sm"
            className="legal-btn-outline"
            onClick={() => window.location.reload()}
          >
            <RefreshCw className="h-4 w-4 mr-1.5" />
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="legal-btn-outline"
            onClick={() => navigate(`/reports/schedule/${reportId}`)}
          >
            <Calendar className="h-4 w-4 mr-1.5" />
            Schedule
          </Button>
          <ExportMenu
            reportType="custom"
            onExport={async (format) => {
              const fileName = `${report.name.replace(/\s+/g, "-").toLowerCase()}-${new Date().toISOString().slice(0, 10)}`;
              if (format === "csv") {
                exportUtils.exportToCSV(data, `${fileName}.csv`);
              } else if (format === "excel") {
                exportUtils.exportToExcel(data, `${fileName}.xlsx`);
              } else if (format === "pdf") {
                await exportUtils.exportToPDF("report-content", `${fileName}.pdf`);
              }
            }}
          />
        </>
      }
    >
      <Card className="legal-panel legal-panel--static border-0 shadow-none">
        <CardHeader>
          <CardTitle className="text-sm font-semibold">Results</CardTitle>
          <CardDescription>
            {rowCount} {rowCount === 1 ? "record" : "records"} · Last updated:{" "}
            {new Date(executedAt).toLocaleString()}
          </CardDescription>
        </CardHeader>
        <CardContent id="report-content">{renderVisualization()}</CardContent>
      </Card>
    </LegalPageShell>
  );
}

export default ReportViewer;

function prepareChartData(data: any[], report: any) {
  if (!report.visualization || !report.groupBy) {
    return data.slice(0, 10).map((item, index) => ({
      name: item[report.visualization?.xAxis] || `Item ${index + 1}`,
      value: parseFloat(item[report.visualization?.yAxis]) || 0,
    }));
  }

  return data.map((group) => ({
    name: group[report.groupBy] || "Unknown",
    value: group.count || group.items?.length || 0,
  }));
}

function formatCellValue(value: any): string {
  if (value === null || value === undefined) return "-";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") {
    if (value > 1000000000000) {
      return new Date(value).toLocaleDateString();
    }
    return value.toLocaleString();
  }
  if (Array.isArray(value)) return value.join(", ");
  return String(value);
}

