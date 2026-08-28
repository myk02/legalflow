import React, { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useUser } from "@clerk/clerk-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, CheckCircle, Eye, Edit, Copy, Trash2, Search } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

type TaskTemplateDoc = {
  _id: Id<"taskTemplates">;
  name: string;
  description?: string;
  practiceArea?: string;
  category: string;
  usageCount: number;
  createdBy: string;
  isPublic: boolean;
  tasks: Array<{
    title: string;
    description?: string;
    priority: string;
    daysFromTrigger: number;
  }>;
};

export function TaskTemplateManager() {
  const { user } = useUser();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPracticeArea, setSelectedPracticeArea] = useState<string>("all");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState<TaskTemplateDoc | null>(null);
  const [applyTemplate, setApplyTemplate] = useState<TaskTemplateDoc | null>(null);

  const templates = useQuery(api.taskTemplates.list, {
    practiceArea: selectedPracticeArea === "all" ? undefined : selectedPracticeArea,
  });

  const removeTemplate = useMutation(api.taskTemplates.remove);

  const practiceAreas = [
    "Personal Injury",
    "Corporate Law",
    "Estate Planning",
    "Criminal Defense",
    "Family Law",
    "Real Estate",
  ];

  const filteredTemplates = templates?.filter((template) =>
    template.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleDelete = async (template: TaskTemplateDoc) => {
    if (!window.confirm(`Delete template "${template.name}"? This cannot be undone.`)) return;
    try {
      await removeTemplate({ id: template._id });
      toast({ title: "Template deleted" });
    } catch (error) {
      console.error("Failed to delete template:", error);
      toast({
        title: "Failed to delete template",
        description: error instanceof Error ? error.message : undefined,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="legal-page space-y-2 pb-8">
      <header className="legal-page-header">
        <div className="min-w-0">
          <h1 className="legal-page-title">Task Templates</h1>
          <p className="legal-page-desc">
            Create and manage task templates for common workflows
          </p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="legal-btn-primary border-0">
              <Plus className="mr-2 h-4 w-4" />
              New Template
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create Task Template</DialogTitle>
              <DialogDescription>
                Create a reusable template for common task workflows
              </DialogDescription>
            </DialogHeader>
            <TaskTemplateForm onClose={() => setIsCreateDialogOpen(false)} />
          </DialogContent>
        </Dialog>
      </header>

      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search templates..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={selectedPracticeArea} onValueChange={setSelectedPracticeArea}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Practice Areas</SelectItem>
            {practiceAreas.map((area) => (
              <SelectItem key={area} value={area}>
                {area}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Templates Grid */}
      <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
        {filteredTemplates?.map((template) => (
          <Card key={template._id} className="legal-panel legal-panel--static border-0 shadow-none">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <CardTitle className="text-lg">{template.name}</CardTitle>
                  <CardDescription className="line-clamp-2">
                    {template.description || "No description"}
                  </CardDescription>
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <Badge variant="outline">{template.practiceArea || "General"}</Badge>
                <Badge variant="secondary">{template.tasks.length} tasks</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="text-sm text-muted-foreground">
                <p>Used {template.usageCount} times</p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => setPreviewTemplate(template as TaskTemplateDoc)}
                >
                  <Eye className="mr-2 h-3 w-3" />
                  Preview
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => setApplyTemplate(template as TaskTemplateDoc)}
                >
                  <Copy className="mr-2 h-3 w-3" />
                  Use
                </Button>
                {template.createdBy === user?.id && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive shrink-0"
                    onClick={() => handleDelete(template as TaskTemplateDoc)}
                    aria-label={`Delete "${template.name}"`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredTemplates?.length === 0 && (
        <Card>
          <CardContent className="py-4 text-center">
            <p className="text-muted-foreground">
              No templates found. Create your first template to get started.
            </p>
          </CardContent>
        </Card>
      )}

      <Dialog open={!!previewTemplate} onOpenChange={(open) => !open && setPreviewTemplate(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{previewTemplate?.name}</DialogTitle>
            <DialogDescription>{previewTemplate?.description || "No description"}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 max-h-80 overflow-auto">
            {previewTemplate?.tasks.map((t, i) => (
              <div key={i} className="flex items-start gap-2 rounded-md border p-2">
                <Badge
                  variant={t.priority === "high" ? "destructive" : "outline"}
                  className="text-[10px] shrink-0 capitalize"
                >
                  {t.priority}
                </Badge>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{t.title || <span className="italic text-muted-foreground">Untitled task</span>}</p>
                  {t.description && (
                    <p className="text-xs text-muted-foreground mt-0.5">{t.description}</p>
                  )}
                  <p className="text-xs text-muted-foreground mt-1">
                    Due {t.daysFromTrigger === 0 ? "immediately" : `day ${t.daysFromTrigger}`} after trigger
                  </p>
                </div>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPreviewTemplate(null)}>Close</Button>
            {previewTemplate && (
              <Button onClick={() => { setApplyTemplate(previewTemplate); setPreviewTemplate(null); }}>
                <Copy className="mr-2 h-3 w-3" /> Use on a matter
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ApplyTemplateDialog
        template={applyTemplate}
        onClose={() => setApplyTemplate(null)}
      />
    </div>
  );
}

function ApplyTemplateDialog({
  template,
  onClose,
}: {
  template: TaskTemplateDoc | null;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const matters = useQuery(api.matters.getAll, {});
  const applyToMatter = useMutation(api.taskTemplates.applyToMatter);

  const activeMatters = matters?.filter((m) => m.status !== "closed") ?? [];
  const [matterId, setMatterId] = useState<string>("");
  const [startDate, setStartDate] = useState<string>(format(new Date(), "yyyy-MM-dd"));
  const [applying, setApplying] = useState(false);

  const handleApply = async () => {
    if (!template || !matterId) return;
    setApplying(true);
    try {
      const created = await applyToMatter({
        templateId: template._id,
        matterId: matterId as Id<"matters">,
        startDate: new Date(`${startDate}T09:00:00`).getTime(),
        assignedTo: "Unassigned",
        createdBy: "ui",
      });
      toast({
        title: "Tasks added",
        description: `${created.length} task${created.length === 1 ? "" : "s"} from "${template.name}" added to the matter.`,
      });
      onClose();
    } catch (error) {
      console.error("Failed to apply template:", error);
      toast({
        title: "Failed to apply template",
        description: error instanceof Error ? error.message : undefined,
        variant: "destructive",
      });
    } finally {
      setApplying(false);
    }
  };

  return (
    <Dialog open={!!template} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Apply "{template?.name}"</DialogTitle>
          <DialogDescription>
            Creates {template?.tasks.length} tasks with due dates offset from the start date.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <div className="space-y-1.5">
            <Label>Matter</Label>
            <Select value={matterId} onValueChange={setMatterId}>
              <SelectTrigger>
                <SelectValue placeholder="Select an open matter" />
              </SelectTrigger>
              <SelectContent>
                {activeMatters.map((m) => (
                  <SelectItem key={m._id} value={m._id}>
                    {m.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {matters && activeMatters.length === 0 && (
              <p className="text-xs text-destructive">No open matters found. Open a matter first.</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tpl-start-date">Start date</Label>
            <Input
              id="tpl-start-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleApply} disabled={!matterId || applying}>
            {applying ? "Applying…" : `Add ${template?.tasks.length ?? 0} tasks`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function TaskTemplateForm({ onClose }: { onClose: () => void }) {
  const { user } = useUser();
  const { toast } = useToast();
  const createTemplate = useMutation(api.taskTemplates.create);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    practiceArea: "",
    category: "matter_type",
    isPublic: true,
    tasks: [
      {
        title: "",
        description: "",
        priority: "medium",
        daysFromTrigger: 0,
        duration: 0,
        assignToRole: "",
        checklist: [] as string[],
      },
    ],
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user?.id) return;

    // Drop placeholder/blank rows so templates never store untitled tasks.
    const cleanTasks = formData.tasks.filter((t) => t.title.trim().length > 0);
    if (cleanTasks.length === 0) {
      toast({
        title: "Add at least one task",
        description: "Give the first task a title before creating the template.",
        variant: "destructive",
      });
      return;
    }

    try {
      await createTemplate({
        name: formData.name,
        description: formData.description,
        category: formData.category,
        practiceArea: formData.practiceArea,
        tasks: cleanTasks,
        isPublic: formData.isPublic,
        createdBy: user.id,
      });

      toast({
        title: "Template Created",
        description: "Task template has been created successfully",
      });

      onClose();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create template",
        variant: "destructive",
      });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <div className="space-y-2">
        <Label htmlFor="name">Template Name</Label>
        <Input
          id="name"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="e.g., Personal Injury Case Tasks"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="Describe what this template is for..."
          rows={3}
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-2">
          <Label htmlFor="practiceArea">Practice Area</Label>
          <Select
            value={formData.practiceArea}
            onValueChange={(value) => setFormData({ ...formData, practiceArea: value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select practice area" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Personal Injury">Personal Injury</SelectItem>
              <SelectItem value="Corporate Law">Corporate Law</SelectItem>
              <SelectItem value="Estate Planning">Estate Planning</SelectItem>
              <SelectItem value="Criminal Defense">Criminal Defense</SelectItem>
              <SelectItem value="Family Law">Family Law</SelectItem>
              <SelectItem value="Real Estate">Real Estate</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="category">Category</Label>
          <Select
            value={formData.category}
            onValueChange={(value) => setFormData({ ...formData, category: value })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="matter_type">Matter Type</SelectItem>
              <SelectItem value="general">General</SelectItem>
              <SelectItem value="milestone">Milestone</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Tasks (Basic)</Label>
        <p className="text-sm text-muted-foreground">
          Configure individual tasks in the template after creation
        </p>
      </div>

      <div className="flex gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onClose} className="flex-1">
          Cancel
        </Button>
        <Button type="submit" className="flex-1">
          Create Template
        </Button>
      </div>
    </form>
  );
}
