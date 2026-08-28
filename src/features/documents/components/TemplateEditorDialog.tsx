import { useState, useMemo } from "react";
import { Doc, Id } from "@convex/_generated/dataModel";
import { useAction, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import {
  Sparkles,
  Loader2,
  FileText,
  Variable,
  Eye,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { TEMPLATE_CATEGORIES, VARIABLE_TYPES } from "@/pages/document-automation/types";

function extractVariableNames(template: string): string[] {
  const names = new Set<string>();
  const regex = /\{\{(\w+)\}\}/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(template)) !== null) {
    const name = match[1];
    if (name !== "else" && !name.startsWith("#") && !name.startsWith("/")) {
      names.add(name);
    }
  }
  return Array.from(names);
}

function resolveTemplate(template: string, variables: Record<string, string>): string {
  let current = template;
  let previous = "";
  while (current !== previous) {
    previous = current;
    current = current.replace(
      /\{\{#if\s+(\w+)\}\}([\s\S]*?)(?:\{\{else\}\}([\s\S]*?))?\{\{\/if\}\}/g,
      (_match, varName, ifBlock, elseBlock) => {
        const value = variables[varName]?.trim().toLowerCase();
        const isTruthy = value !== undefined && value !== "" && value !== "false" && value !== "0" && value !== "null";
        if (isTruthy) return ifBlock ?? "";
        if (elseBlock !== undefined) return elseBlock;
        return "";
      }
    );
  }
  return current.replace(/\{\{(\w+)\}\}/g, (_match, varName) => {
    if (variables[varName] !== undefined && variables[varName] !== null) {
      return variables[varName];
    }
    return `[${varName}]`;
  });
}

type TemplateField = {
  name: string;
  label: string;
  type: string;
  required: boolean;
  placeholder?: string;
  helpText?: string;
  defaultValue?: string;
  options?: string[];
};

type TemplateFormData = {
  name: string;
  description: string;
  category: string;
  practiceArea: string;
  templateContent: string;
  variables: TemplateField[];
};

const PRACTICE_AREAS = [
  "General Practice",
  "Business Law",
  "Litigation",
  "Estate Planning",
  "Employment Law",
  "Family Law",
  "Real Estate",
  "Criminal Law",
  "Intellectual Property",
  "Tax Law",
  "Immigration",
  "Environmental Law",
];

const SAMPLE_TEST_DATA: Record<string, string> = {
  client_name: "John Doe",
  client_address: "123 Main Street, Nairobi",
  client_email: "john@example.com",
  client_phone: "+254 700 123 456",
  date: "2026-06-01",
  firm_name: "Muthaura & Associates",
  firm_address: "456 Kimathi Street, Nairobi",
  matter_description: "Breach of contract claim",
  amount: "500,000",
  retainer_amount: "100,000",
  hourly_rate: "5,000",
};

interface TemplateEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template?: Doc<"documentTemplates"> | null;
  onSaved?: () => void;
}

export const TemplateEditorDialog = ({
  open,
  onOpenChange,
  template,
  onSaved,
}: TemplateEditorDialogProps) => {
  const { toast } = useToast();
  const isEditing = !!template;
  const generateTemplate = useAction(api.ai.templateGeneration.generateTemplate);
  const createTemplate = useMutation(api.documentTemplates.create);
  const updateTemplate = useMutation(api.documentTemplates.update);

  const [activeTab, setActiveTab] = useState("generate");
  const [aiPrompt, setAiPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [testData, setTestData] = useState<Record<string, string>>({});
  const [showPreview, setShowPreview] = useState(false);

  const [form, setForm] = useState<TemplateFormData>({
    name: template?.name || "",
    description: template?.description || "",
    category: template?.category || "contract",
    practiceArea: template?.practiceArea || "General Practice",
    templateContent: template?.templateContent || "",
    variables: (template?.variables as TemplateField[]) || [],
  });

  const updateField = <K extends keyof TemplateFormData>(
    key: K,
    value: TemplateFormData[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const updateVariable = (index: number, field: keyof TemplateField, value: any) => {
    setForm((prev) => {
      const vars = [...prev.variables];
      vars[index] = { ...vars[index], [field]: value };
      return { ...prev, variables: vars };
    });
  };

  const removeVariable = (index: number) => {
    setForm((prev) => ({
      ...prev,
      variables: prev.variables.filter((_, i) => i !== index),
    }));
  };

  const addVariable = () => {
    setForm((prev) => ({
      ...prev,
      variables: [
        ...prev.variables,
        { name: "", label: "", type: "text", required: false },
      ],
    }));
  };

  const autoDetectVariables = () => {
    try {
      const contentNames = extractVariableNames(form.templateContent);
      const existingMap = new Map(form.variables.map((v) => [v.name, v]));
      const merged: TemplateField[] = [];
      const seen = new Set<string>();

      for (const name of contentNames) {
        if (seen.has(name)) continue;
        seen.add(name);
        const existing = existingMap.get(name);
        if (existing) {
          merged.push(existing);
        } else {
          let type = "text";
          const lower = name.toLowerCase();
          if (lower.includes("date")) type = "date";
          else if (lower.includes("amount") || lower.includes("rate") || lower.includes("price") || lower.includes("fee")) type = "number";
          else if (lower.includes("description") || lower.includes("fact") || lower.includes("terms")) type = "textarea";

          merged.push({
            name,
            label: name.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
            type,
            required: true,
          });
        }
      }

      for (const [name, def] of existingMap) {
        if (!seen.has(name)) {
          merged.push(def);
          seen.add(name);
        }
      }

      updateField("variables", merged);
    } catch {
      // extractVariableNames may throw if not in correct context
    }
  };

  const handleGenerate = async () => {
    if (!aiPrompt.trim()) {
      toast({ title: "Enter a description", description: "Describe what kind of template you want to create", variant: "destructive" });
      return;
    }

    setIsGenerating(true);
    try {
      const result = await generateTemplate({ prompt: aiPrompt });
      setForm({
        name: result.name,
        description: result.description,
        category: result.category,
        practiceArea: result.practiceArea,
        templateContent: result.templateContent,
        variables: result.variables,
      });
      setActiveTab("content");
      toast({ title: "Template generated", description: "Review and edit before saving" });
    } catch (error) {
      toast({
        title: "Generation failed",
        description: error instanceof Error ? error.message : "Failed to generate template",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast({ title: "Name required", description: "Please enter a template name", variant: "destructive" });
      return;
    }
    if (!form.templateContent.trim()) {
      toast({ title: "Content required", description: "Template content cannot be empty", variant: "destructive" });
      return;
    }

    setIsSaving(true);
    try {
      if (isEditing && template) {
        await updateTemplate({
          id: template._id,
          name: form.name,
          description: form.description || undefined,
          category: form.category,
          practiceArea: form.practiceArea,
          templateContent: form.templateContent,
          variables: form.variables,
          changeDescription: `Updated via editor`,
        });
        toast({ title: "Template updated" });
      } else {
        await createTemplate({
          name: form.name,
          description: form.description || undefined,
          category: form.category,
          practiceArea: form.practiceArea,
          templateContent: form.templateContent,
          variables: form.variables,
          createdBy: "User",
        });
        toast({ title: "Template created" });
      }
      onSaved?.();
      onOpenChange(false);
    } catch (error) {
      toast({
        title: "Save failed",
        description: error instanceof Error ? error.message : "Failed to save template",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const updateTestDataValue = (name: string, value: string) => {
    setTestData((prev) => ({ ...prev, [name]: value }));
  };

  const previewContent = useMemo(() => {
    if (!form.templateContent) return "";
    const mergedTestData = { ...SAMPLE_TEST_DATA, ...testData };
    try {
      return resolveTemplate(form.templateContent, mergedTestData);
    } catch {
      return form.templateContent;
    }
  }, [form.templateContent, testData]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <FileText className="h-5 w-5" />
            {isEditing ? "Edit Template" : "Create Template"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Edit your document template below"
              : "Describe what you need and AI will generate a template for you"}
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
          <TabsList className="grid grid-cols-5">
            <TabsTrigger value="generate" disabled={isEditing}>
              <Sparkles className="h-4 w-4 mr-2" />
              AI Generate
            </TabsTrigger>
            <TabsTrigger value="info">
              <FileText className="h-4 w-4 mr-2" />
              Basic Info
            </TabsTrigger>
            <TabsTrigger value="content">
              <FileText className="h-4 w-4 mr-2" />
              Content
            </TabsTrigger>
            <TabsTrigger value="variables">
              <Variable className="h-4 w-4 mr-2" />
              Variables
            </TabsTrigger>
            <TabsTrigger value="preview">
              <Eye className="h-4 w-4 mr-2" />
              Preview
            </TabsTrigger>
          </TabsList>

          <div className="flex-1 min-h-0 overflow-hidden">
            {/* AI Generate Tab */}
            <TabsContent value="generate" className="h-full overflow-y-auto p-1">
              <div className="space-y-3">
                <div className="space-y-3">
                  <Label>Describe the template you need</Label>
                  <Textarea
                    placeholder="e.g. Create a retainer agreement for a Kenyan law firm with hourly billing at KES 5,000 per hour and a retainer fee of KES 100,000. Include sections for scope of services, fees, termination, and signature blocks."
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    rows={5}
                    className="resize-none"
                  />
                  <p className="text-xs text-muted-foreground">
                    Be specific about the document type, practice area, jurisdiction, and key clauses you need.
                  </p>
                </div>
                <Button
                  onClick={handleGenerate}
                  disabled={isGenerating || !aiPrompt.trim()}
                  className="w-full"
                  size="lg"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                      Generating template...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-5 w-5 mr-2" />
                      Generate Template with AI
                    </>
                  )}
                </Button>
                {form.templateContent && (
                  <div className="rounded-lg border border-green-200 bg-green-50 p-3 flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-medium text-green-800">Template ready!</p>
                      <p className="text-sm text-green-700">
                        Switch to the Content tab to review and edit, or Variables tab to configure fields.
                      </p>
                    </div>
                  </div>
                )}
                {!isEditing && !form.templateContent && (
                  <div className="rounded-lg border border-muted p-3 text-center">
                    <Sparkles className="h-10 w-10 mx-auto mb-3 text-muted-foreground/40" />
                    <p className="text-sm text-muted-foreground">
                      Describe the legal document you want to create and AI will generate a complete template with variables, conditional logic, and proper formatting.
                    </p>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Basic Info Tab */}
            <TabsContent value="info" className="h-full overflow-y-auto p-1">
              <div className="space-y-3">
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="space-y-3 md:col-span-2">
                    <Label>Template Name *</Label>
                    <Input
                      value={form.name}
                      onChange={(e) => updateField("name", e.target.value)}
                      placeholder="e.g. Retainer Agreement"
                    />
                  </div>
                  <div className="space-y-3 md:col-span-2">
                    <Label>Description</Label>
                    <Textarea
                      value={form.description}
                      onChange={(e) => updateField("description", e.target.value)}
                      placeholder="Brief description of when to use this template"
                      rows={2}
                      className="resize-none"
                    />
                  </div>
                  <div className="space-y-3">
                    <Label>Category</Label>
                    <Select
                      value={form.category}
                      onValueChange={(value) => updateField("category", value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TEMPLATE_CATEGORIES.map((cat) => (
                          <SelectItem key={cat.value} value={cat.value}>
                            {cat.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-3">
                    <Label>Practice Area</Label>
                    <Select
                      value={form.practiceArea}
                      onValueChange={(value) => updateField("practiceArea", value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PRACTICE_AREAS.map((area) => (
                          <SelectItem key={area} value={area}>
                            {area}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* Content Tab */}
            <TabsContent value="content" className="h-full overflow-y-auto p-1">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Template Content</Label>
                  <Button variant="outline" size="sm" onClick={autoDetectVariables}>
                    <Variable className="h-4 w-4 mr-2" />
                    Auto-detect Variables
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Use <code className="bg-muted px-1 rounded">{`{{variable_name}}`}</code> for placeholders and{' '}
                  <code className="bg-muted px-1 rounded">{`{{#if var}}...{{/if}}`}</code> for conditional sections.
                </p>
                <Textarea
                  value={form.templateContent}
                  onChange={(e) => updateField("templateContent", e.target.value)}
                  rows={16}
                  className="font-mono text-sm resize-none"
                  placeholder={`RETAINER AGREEMENT\n\nThis Retainer Agreement is entered into as of {{date}} between:\n\nCLIENT: {{client_name}}\nATTORNEY: {{firm_name}}\n\n1. SCOPE OF SERVICES\n...`}
                />
              </div>
            </TabsContent>

            {/* Variables Tab */}
            <TabsContent value="variables" className="h-full overflow-y-auto p-1">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Template Variables ({form.variables.length})</Label>
                  <Button variant="outline" size="sm" onClick={addVariable}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Variable
                  </Button>
                </div>

                {form.variables.length === 0 ? (
                  <div className="text-center py-4 text-muted-foreground">
                    <Variable className="h-10 w-10 mx-auto mb-3 opacity-40" />
                    <p>No variables defined yet.</p>
                    <p className="text-sm">
                      Add variables manually or write content with <code className="bg-muted px-1 rounded">{`{{placeholders}}`}</code> and click "Auto-detect" in the Content tab.
                    </p>
                  </div>
                ) : (
                  <ScrollArea className="max-h-[400px]">
                    <div className="space-y-3">
                      {form.variables.map((variable, index) => (
                        <div key={index} className="rounded-lg border p-3 space-y-3">
                          <div className="flex items-start justify-between">
                            <span className="text-sm font-medium">Variable #{index + 1}</span>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => removeVariable(index)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                          <div className="grid gap-3 md:grid-cols-2">
                            <div className="space-y-1">
                              <Label className="text-xs">Name (snake_case)</Label>
                              <Input
                                value={variable.name}
                                onChange={(e) => updateVariable(index, "name", e.target.value)}
                                placeholder="client_name"
                                className="font-mono text-sm"
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">Label</Label>
                              <Input
                                value={variable.label}
                                onChange={(e) => updateVariable(index, "label", e.target.value)}
                                placeholder="Client Name"
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">Type</Label>
                              <Select
                                value={variable.type}
                                onValueChange={(value) => updateVariable(index, "type", value)}
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {VARIABLE_TYPES.map((type) => (
                                    <SelectItem key={type} value={type}>
                                      {type.charAt(0).toUpperCase() + type.slice(1)}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">Required</Label>
                              <div className="flex items-center gap-3 pt-2">
                                <Switch
                                  checked={variable.required}
                                  onCheckedChange={(checked) => updateVariable(index, "required", checked)}
                                />
                                <span className="text-sm text-muted-foreground">
                                  {variable.required ? "Required" : "Optional"}
                                </span>
                              </div>
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">Placeholder</Label>
                              <Input
                                value={variable.placeholder || ""}
                                onChange={(e) => updateVariable(index, "placeholder", e.target.value)}
                                placeholder="e.g. Enter full legal name"
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">Default Value</Label>
                              <Input
                                value={variable.defaultValue || ""}
                                onChange={(e) => updateVariable(index, "defaultValue", e.target.value)}
                                placeholder="Optional default"
                              />
                            </div>
                            <div className="space-y-1 md:col-span-2">
                              <Label className="text-xs">Help Text</Label>
                              <Input
                                value={variable.helpText || ""}
                                onChange={(e) => updateVariable(index, "helpText", e.target.value)}
                                placeholder="Shown to user when filling this field"
                              />
                            </div>
                            {variable.type === "select" && (
                              <div className="space-y-1 md:col-span-2">
                                <Label className="text-xs">Options (comma-separated)</Label>
                                <Input
                                  value={(variable.options || []).join(", ")}
                                  onChange={(e) =>
                                    updateVariable(
                                      index,
                                      "options",
                                      e.target.value.split(",").map((s) => s.trim()).filter(Boolean)
                                    )
                                  }
                                  placeholder="Option 1, Option 2, Option 3"
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </div>
            </TabsContent>

            {/* Preview Tab */}
            <TabsContent value="preview" className="h-full overflow-y-auto p-1">
              <div className="space-y-3">
                {!form.templateContent ? (
                  <div className="text-center py-4 text-muted-foreground">
                    <Eye className="h-10 w-10 mx-auto mb-3 opacity-40" />
                    <p>No content to preview.</p>
                    <p className="text-sm">Add template content first, then come here to see a live preview with sample data.</p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-3">
                      <Label>Test Data</Label>
                      <p className="text-xs text-muted-foreground">
                        Fill in test values to see how the template renders. Uses sample defaults where not provided.
                      </p>
                      <div className="grid gap-3 md:grid-cols-3">
                        {form.variables.map((variable) => (
                          <div key={variable.name} className="space-y-1">
                            <Label className="text-xs">{variable.label}</Label>
                            <Input
                              value={testData[variable.name] ?? SAMPLE_TEST_DATA[variable.name] ?? ""}
                              onChange={(e) => updateTestDataValue(variable.name, e.target.value)}
                              placeholder={variable.placeholder || variable.name}
                              className="text-sm h-8"
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-lg border">
                      <div className="border-b bg-muted/50 px-4 py-2 flex items-center gap-3">
                        <Eye className="h-4 w-4" />
                        <span className="text-sm font-medium">Rendered Preview</span>
                      </div>
                      <div className="p-3">
                        <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">
                          {previewContent}
                        </pre>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </TabsContent>
          </div>
        </Tabs>

        <DialogFooter className="border-t pt-4 mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4 mr-2" />
                {isEditing ? "Update Template" : "Create Template"}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
