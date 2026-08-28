import React, { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, X, Save, BarChart3 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { LegalPageShell } from "@/components/layout/LegalPageShell";

const DATA_SOURCES = [
  { value: "matters", label: "Matters" },
  { value: "clients", label: "Clients" },
  { value: "timeEntries", label: "Time Entries" },
  { value: "invoices", label: "Invoices" },
  { value: "payments", label: "Payments" },
  { value: "tasks", label: "Tasks" },
  { value: "documents", label: "Documents" },
];

const OPERATORS = [
  { value: "equals", label: "Equals" },
  { value: "not_equals", label: "Not Equals" },
  { value: "greater_than", label: "Greater Than" },
  { value: "less_than", label: "Less Than" },
  { value: "greater_than_or_equal", label: "Greater Than or Equal" },
  { value: "less_than_or_equal", label: "Less Than or Equal" },
  { value: "contains", label: "Contains" },
  { value: "starts_with", label: "Starts With" },
  { value: "ends_with", label: "Ends With" },
];

const VISUALIZATION_TYPES = [
  { value: "table", label: "Table" },
  { value: "bar", label: "Bar Chart" },
  { value: "line", label: "Line Chart" },
  { value: "pie", label: "Pie Chart" },
  { value: "scatter", label: "Scatter Plot" },
];

export function ReportBuilder() {
  const navigate = useNavigate();
  const createReport = useMutation(api.reports.builder.create);

  const [reportName, setReportName] = useState("");
  const [description, setDescription] = useState("");
  const [dataSource, setDataSource] = useState<string>("");
  const [category, setCategory] = useState("Custom");
  const [selectedFields, setSelectedFields] = useState<string[]>([]);
  const [filters, setFilters] = useState<Array<{ field: string; operator: string; value: string }>>([]);
  const [groupBy, setGroupBy] = useState<string>("");
  const [sortField, setSortField] = useState<string>("");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [visualizationType, setVisualizationType] = useState<string>("table");
  const [xAxis, setXAxis] = useState<string>("");
  const [yAxis, setYAxis] = useState<string>("");

  const availableFields = useQuery(
    api.reports.builder.getAvailableFields,
    dataSource ? { dataSource } : "skip"
  );

  const handleAddField = (field: string) => {
    if (!selectedFields.includes(field)) {
      setSelectedFields([...selectedFields, field]);
    }
  };

  const handleRemoveField = (field: string) => {
    setSelectedFields(selectedFields.filter(f => f !== field));
  };

  const handleAddFilter = () => {
    setFilters([...filters, { field: "", operator: "equals", value: "" }]);
  };

  const handleRemoveFilter = (index: number) => {
    setFilters(filters.filter((_, i) => i !== index));
  };

  const handleFilterChange = (index: number, key: string, value: string) => {
    const newFilters = [...filters];
    newFilters[index] = { ...newFilters[index], [key]: value };
    setFilters(newFilters);
  };

  const handleSave = async () => {
    if (!reportName.trim()) {
      toast.error("Please enter a report name");
      return;
    }

    if (!dataSource) {
      toast.error("Please select a data source");
      return;
    }

    if (selectedFields.length === 0) {
      toast.error("Please select at least one field");
      return;
    }

    if (!sortField) {
      toast.error("Please select a sort field");
      return;
    }

    try {
      const reportId = await createReport({
        name: reportName,
        description: description || undefined,
        dataSource,
        fields: selectedFields,
        filters: filters.filter(f => f.field && f.value),
        groupBy: groupBy || undefined,
        sortBy: { field: sortField, direction: sortDirection },
        visualization: visualizationType !== "table" ? {
          type: visualizationType,
          xAxis: xAxis || undefined,
          yAxis: yAxis || undefined,
        } : undefined,
        isPublic: false,
        category,
      });

      toast.success("Report created successfully!");
      navigate(`/reports/view/${reportId}`);
    } catch (error) {
      toast.error("Failed to create report");
      console.error(error);
    }
  };

  return (
    <LegalPageShell
      className="legal-emerald"
      title="Report builder"
      description="Create custom reports"
      icon={BarChart3}
      back={{ label: "Reports", href: "/reports" }}
    >
      <div className="flex gap-2 justify-end -mt-1 mb-1">
          <Button variant="outline" onClick={() => navigate("/reports")}>
            Cancel
          </Button>
          <Button onClick={handleSave}>
            <Save className="h-4 w-4 mr-2" />
            Save Report
          </Button>
      </div>

      <div className="grid gap-2 lg:grid-cols-2">
        {/* Basic Info */}
        <Card className="legal-panel legal-panel--static border-0 shadow-none">
          <CardHeader>
            <CardTitle>Basic Information</CardTitle>
            <CardDescription>Configure report name and data source</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div>
              <Label htmlFor="reportName">Report Name</Label>
              <Input
                id="reportName"
                value={reportName}
                onChange={(e) => setReportName(e.target.value)}
                placeholder="Enter report name"
              />
            </div>
            <div>
              <Label htmlFor="description">Description (Optional)</Label>
              <Input
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter description"
              />
            </div>
            <div>
              <Label htmlFor="category">Category</Label>
              <Input
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Custom"
              />
            </div>
            <div>
              <Label htmlFor="dataSource">Data Source</Label>
              <Select value={dataSource} onValueChange={setDataSource}>
                <SelectTrigger>
                  <SelectValue placeholder="Select data source" />
                </SelectTrigger>
                <SelectContent>
                  {DATA_SOURCES.map(source => (
                    <SelectItem key={source.value} value={source.value}>
                      {source.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Fields Selection */}
        <Card className="legal-panel legal-panel--static border-0 shadow-none">
          <CardHeader>
            <CardTitle>Select Fields</CardTitle>
            <CardDescription>Choose which fields to include in your report</CardDescription>
          </CardHeader>
          <CardContent>
            {!dataSource ? (
              <p className="text-sm text-muted-foreground">Select a data source first</p>
            ) : (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  {selectedFields.map(field => (
                    <Badge key={field} variant="secondary" className="gap-1">
                      {field}
                      <X
                        className="h-3 w-3 cursor-pointer"
                        onClick={() => handleRemoveField(field)}
                      />
                    </Badge>
                  ))}
                </div>
                <div className="border rounded-lg p-2 max-h-[200px] overflow-y-auto">
                  {availableFields?.map((field: { name: string; label: string; type: string }) => (
                    <div
                      key={field.name}
                      className="flex items-center justify-between py-2 hover:bg-accent rounded px-2 cursor-pointer"
                      onClick={() => handleAddField(field.name)}
                    >
                      <span className="text-sm">{field.label}</span>
                      <Badge variant="outline" className="text-xs">{field.type}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Filters */}
        <Card className="legal-panel legal-panel--static border-0 shadow-none">
          <CardHeader>
            <CardTitle>Filters</CardTitle>
            <CardDescription>Add conditions to filter your data</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {filters.map((filter, index) => (
              <div key={index} className="flex gap-2 items-end">
                <div className="flex-1">
                  <Label>Field</Label>
                  <Select
                    value={filter.field}
                    onValueChange={(value) => handleFilterChange(index, "field", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select field" />
                    </SelectTrigger>
                    <SelectContent>
                      {selectedFields.map(field => (
                        <SelectItem key={field} value={field}>{field}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex-1">
                  <Label>Operator</Label>
                  <Select
                    value={filter.operator}
                    onValueChange={(value) => handleFilterChange(index, "operator", value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {OPERATORS.map(op => (
                        <SelectItem key={op.value} value={op.value}>{op.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex-1">
                  <Label>Value</Label>
                  <Input
                    value={filter.value}
                    onChange={(e) => handleFilterChange(index, "value", e.target.value)}
                    placeholder="Value"
                  />
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRemoveFilter(index)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={handleAddFilter}>
              <Plus className="h-4 w-4 mr-2" />
              Add Filter
            </Button>
          </CardContent>
        </Card>

        {/* Sorting & Grouping */}
        <Card className="legal-panel legal-panel--static border-0 shadow-none">
          <CardHeader>
            <CardTitle>Sorting & Grouping</CardTitle>
            <CardDescription>Configure how data is organized</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div>
              <Label>Group By (Optional)</Label>
              <Select value={groupBy || "none"} onValueChange={(v) => setGroupBy(v === "none" ? "" : v)}>
                <SelectTrigger>
                  <SelectValue placeholder="No grouping" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {selectedFields.map(field => (
                    <SelectItem key={field} value={field}>{field}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Sort By</Label>
              <Select value={sortField} onValueChange={setSortField}>
                <SelectTrigger>
                  <SelectValue placeholder="Select field" />
                </SelectTrigger>
                <SelectContent>
                  {selectedFields.map(field => (
                    <SelectItem key={field} value={field}>{field}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Sort Direction</Label>
              <Select value={sortDirection} onValueChange={(v: "asc" | "desc") => setSortDirection(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="asc">Ascending</SelectItem>
                  <SelectItem value="desc">Descending</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Visualization */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Visualization</CardTitle>
            <CardDescription>Choose how to display your report</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="grid gap-2 md:grid-cols-3">
              <div>
                <Label>Chart Type</Label>
                <Select value={visualizationType} onValueChange={setVisualizationType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {VISUALIZATION_TYPES.map(type => (
                      <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {visualizationType !== "table" && (
                <>
                  <div>
                    <Label>X-Axis</Label>
                    <Select value={xAxis} onValueChange={setXAxis}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select field" />
                      </SelectTrigger>
                      <SelectContent>
                        {selectedFields.map(field => (
                          <SelectItem key={field} value={field}>{field}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Y-Axis</Label>
                    <Select value={yAxis} onValueChange={setYAxis}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select field" />
                      </SelectTrigger>
                      <SelectContent>
                        {selectedFields.map(field => (
                          <SelectItem key={field} value={field}>{field}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </LegalPageShell>
  );
}

export default ReportBuilder;

