import React, { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { LegalPageShell } from "@/components/layout/LegalPageShell";
import { 
  FileText, 
  Plus, 
  Play, 
  Trash2, 
  Calendar,
  Search,
  BarChart3,
  TrendingUp,
  Users,
  Clock,
  FolderOpen
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const CATEGORY_ICONS: Record<string, any> = {
  "Financial": TrendingUp,
  "Matters": FolderOpen,
  "Time & Billing": Clock,
  "Clients": Users,
  "Productivity": BarChart3,
  "Custom": FileText,
};

export function ReportLibrary() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [reportToDelete, setReportToDelete] = useState<string | null>(null);

  const customReports = useQuery(api.reports.builder.list, { includePublic: true });
  const templates = useQuery(api.reports.templates.getTemplates, {});
  const categories = useQuery(api.reports.templates.getCategories);
  const deleteReport = useMutation(api.reports.builder.remove);
  const createFromTemplate = useMutation(api.reports.templates.createFromTemplate);

  const handleDeleteReport = async () => {
    if (!reportToDelete) return;
    
    try {
      await deleteReport({ reportId: reportToDelete as any });
      toast.success("Report deleted successfully");
      setReportToDelete(null);
    } catch (error) {
      toast.error("Failed to delete report");
      console.error(error);
    }
  };

  const handleCreateFromTemplate = async (templateName: string) => {
    try {
      const reportId = await createFromTemplate({ templateName });
      toast.success("Report created from template");
      navigate(`/reports/view/${reportId}`);
    } catch (error) {
      toast.error("Failed to create report");
      console.error(error);
    }
  };

  const filteredReports = customReports?.filter(report => {
    const matchesSearch = report.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         report.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || report.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const filteredTemplates = templates?.filter(template => {
    const matchesSearch = template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         template.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || template.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <LegalPageShell
      className="legal-emerald"
      title="Report library"
      description="Saved reports and templates"
      icon={FileText}
      back={{ label: "Reports", href: "/reports" }}
      action={{ label: "Create report", href: "/reports/builder" }}
    >
      {/* Search and Filter */}
      <Card className="legal-panel legal-panel--static border-0 shadow-none">
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search reports..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="w-full sm:w-[200px]">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="all">All Categories</option>
                {categories?.map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="templates" className="space-y-2">
        <TabsList>
          <TabsTrigger value="templates">
            <FileText className="h-4 w-4 mr-2" />
            Templates ({templates?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="custom">
            <FolderOpen className="h-4 w-4 mr-2" />
            My Reports ({customReports?.length || 0})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="templates" className="space-y-2">
          {!filteredTemplates || filteredTemplates.length === 0 ? (
            <Card className="legal-panel legal-panel--static border-0 shadow-none">
              <CardContent className="py-4 text-center text-muted-foreground">
                No templates found
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
              {filteredTemplates.map((template) => {
                const Icon = CATEGORY_ICONS[template.category] || FileText;
                return (
                  <Card key={template.name} className="legal-panel legal-panel--static border-0 shadow-none">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <div className="p-2 rounded-lg bg-primary/10">
                            <Icon className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <CardTitle className="text-base">{template.name}</CardTitle>
                            <Badge variant="secondary" className="mt-1">
                              {template.category}
                            </Badge>
                          </div>
                        </div>
                      </div>
                      <CardDescription className="mt-2">
                        {template.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          className="flex-1"
                          onClick={() => handleCreateFromTemplate(template.name)}
                        >
                          <Play className="h-4 w-4 mr-2" />
                          Use Template
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="custom" className="space-y-2">
          {!filteredReports || filteredReports.length === 0 ? (
            <Card className="legal-panel legal-panel--static border-0 shadow-none">
              <CardContent className="py-4 text-center">
                <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="font-semibold mb-2">No custom reports yet</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Create your first custom report to get started
                </p>
                <Button onClick={() => navigate("/reports/builder")}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Report
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
              {filteredReports.map((report) => {
                const Icon = CATEGORY_ICONS[report.category] || FileText;
                return (
                  <Card key={report._id} className="legal-panel legal-panel--static border-0 shadow-none">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <div className="p-2 rounded-lg bg-primary/10">
                            <Icon className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <CardTitle className="text-base">{report.name}</CardTitle>
                            <div className="flex gap-1 mt-1">
                              <Badge variant="secondary">{report.category}</Badge>
                              {report.isPublic && (
                                <Badge variant="outline">Public</Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                      {report.description && (
                        <CardDescription className="mt-2">
                          {report.description}
                        </CardDescription>
                      )}
                    </CardHeader>
                    <CardContent>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          className="flex-1"
                          onClick={() => navigate(`/reports/view/${report._id}`)}
                        >
                          <Play className="h-4 w-4 mr-2" />
                          Run Report
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => navigate(`/reports/schedule/${report._id}`)}
                        >
                          <Calendar className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setReportToDelete(report._id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!reportToDelete} onOpenChange={() => setReportToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Report</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this report? This action cannot be undone.
              Any scheduled reports using this report will also be deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteReport} className="bg-destructive text-destructive-foreground">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </LegalPageShell>
  );
}

export default ReportLibrary;

