/**
 * Template Gallery - Visual template selection component
 * Displays legal document templates in an attractive card-based gallery
 */

import { useState, useMemo } from "react";
import { Doc, Id } from "@convex/_generated/dataModel";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { useToast } from "@/hooks/use-toast";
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
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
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
import {
  Search,
  FileText,
  Sparkles,
  Eye,
  X,
  Star,
  Shield,
  Target,
  Briefcase,
  Home,
  Users,
  Scale,
  Handshake,
  Mail,
  FileSignature,
  Copyright,
  Users2,
  ShieldCheck,
  Gavel,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface TemplateGalleryProps {
  templates?: Doc<"documentTemplates">[];
  onSelectTemplate: (template: Doc<"documentTemplates">) => void;
  selectedTemplateId?: Id<"documentTemplates"> | null;
  onTemplateDeleted?: () => void;
}

// Icon mapping
const iconMap: Record<string, any> = {
  Shield,
  Target,
  Briefcase,
  Home,
  Users,
  Scale,
  Handshake,
  Mail,
  FileSignature,
  Copyright,
  Users2,
  ShieldCheck,
  Gavel,
  FileText,
  Sparkles,
};

// Normalize category from seed data to filter values
const CATEGORY_MAP: Record<string, string> = {
  "Contracts": "contract",
  "contract": "contract",
  "Agreements": "agreement",
  "agreement": "agreement",
  "Court Documents": "pleading",
  "court": "pleading",
  "Letters": "letter",
  "letter": "letter",
  "Compliance": "compliance",
  "Legal Documents": "legal",
  "Corporate Documents": "corporate",
};

const CATEGORIES = [
  { value: "all", label: "All Templates" },
  { value: "contract", label: "Contracts" },
  { value: "agreement", label: "Agreements" },
  { value: "pleading", label: "Pleadings & Court" },
  { value: "letter", label: "Letters" },
  { value: "compliance", label: "Compliance" },
  { value: "legal", label: "Legal Documents" },
  { value: "corporate", label: "Corporate" },
];

const PRACTICE_AREAS = [
  { value: "all", label: "All Practice Areas" },
  { value: "Business Law", label: "Business Law" },
  { value: "Employment Law", label: "Employment Law" },
  { value: "Real Estate", label: "Real Estate" },
  { value: "Corporate Law", label: "Corporate Law" },
  { value: "Civil Litigation", label: "Civil Litigation" },
  { value: "Intellectual Property", label: "Intellectual Property" },
  { value: "Family Law", label: "Family Law" },
  { value: "Data Protection", label: "Data Protection" },
  { value: "Debt Recovery", label: "Debt Recovery" },
  { value: "General Practice", label: "General Practice" },
];

const DIFFICULTY_LEVELS = [
  { value: "all", label: "All Levels" },
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

export const TemplateGallery = ({
  templates,
  onSelectTemplate,
  selectedTemplateId,
  onTemplateDeleted,
}: TemplateGalleryProps) => {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [practiceAreaFilter, setPracticeAreaFilter] = useState("all");
  const [difficultyFilter, setDifficultyFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"popularity" | "recent" | "name">("popularity");
  const [previewTemplate, setPreviewTemplate] = useState<Doc<"documentTemplates"> | null>(null);
  const [templateToDelete, setTemplateToDelete] = useState<Doc<"documentTemplates"> | null>(null);
  const deleteTemplate = useMutation(api.documentTemplates.remove);

  const handleDeleteTemplate = async () => {
    if (!templateToDelete) return;

    try {
      await deleteTemplate({ id: templateToDelete._id });
      toast({
        title: "Template Deleted",
        description: `"${templateToDelete.name}" has been removed from your library`,
      });
      setTemplateToDelete(null);
      onTemplateDeleted?.();
    } catch (error) {
      toast({
        title: "Delete Failed",
        description: error instanceof Error ? error.message : "Failed to delete template",
        variant: "destructive",
      });
    }
  };

  // Filter and sort templates
  const filteredTemplates = useMemo(() => {
    if (!templates) return [];

    let filtered = templates.filter((template) => {
      const matchesSearch =
        template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (template.description || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (template.tags || []).some((tag) => tag.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCategory = categoryFilter === "all" || CATEGORY_MAP[template.category || ""] === categoryFilter;
      const matchesPracticeArea =
        practiceAreaFilter === "all" || template.practiceArea === practiceAreaFilter;
      const matchesDifficulty =
        difficultyFilter === "all" || template.difficulty === difficultyFilter;

      return matchesSearch && matchesCategory && matchesPracticeArea && matchesDifficulty;
    });

    // Sort
    filtered.sort((a, b) => {
      if (sortBy === "popularity") {
        return (b.popularity || 0) - (a.popularity || 0);
      } else if (sortBy === "recent") {
        return b.createdDate - a.createdDate;
      } else {
        return a.name.localeCompare(b.name);
      }
    });

    return filtered;
  }, [templates, searchQuery, categoryFilter, practiceAreaFilter, difficultyFilter, sortBy]);

  const getDifficultyColor = (difficulty?: string) => {
    switch (difficulty) {
      case "beginner":
        return "text-green-600";
      case "intermediate":
        return "text-yellow-600";
      case "advanced":
        return "text-red-600";
      default:
        return "text-gray-600";
    }
  };

  const getIcon = (iconName?: string) => {
    if (!iconName) return FileText;
    return iconMap[iconName] || FileText;
  };

  return (
    <div className="space-y-5">
      {/* Search and Filters */}
      <Card className="rounded-[1.5rem] overflow-hidden legal-panel legal-panel--static border-0 shadow-none">
        <CardHeader className="p-6">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl font-black tracking-tight flex items-center gap-2" style={{ color: "var(--color-text-primary)" }}>
                  <Sparkles className="h-5 w-5" style={{ color: "var(--color-accent)" }} />
                  Gallery
                </CardTitle>
                <CardDescription className="text-xs font-medium" style={{ color: "var(--color-text-secondary)" }}>
                  {filteredTemplates.length} professional legal assets available.
                </CardDescription>
              </div>
              <Badge variant="outline" className="gap-1 text-[9px] font-black uppercase tracking-widest px-2 py-0.5" style={{ borderColor: "var(--color-warning)", color: "var(--color-warning)", background: "rgba(184, 149, 42, 0.05)" }}>
                <Star className="h-3 w-3 fill-yellow-500" />
                {templates?.filter((t) => t.tags?.includes("popular")).length || 0} Hot
              </Badge>
            </div>

            {/* Search Bar */}
            <div className="relative group/search">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 group-focus-within/search:text-accent transition-colors" style={{ color: "var(--color-text-secondary)", opacity: 0.4 }} />
              <Input
                placeholder="Search targets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-9 h-10 text-xs rounded-xl"
                style={{ background: "var(--color-bg)" }}
              />
              {searchQuery && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
                  onClick={() => setSearchQuery("")}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-2">
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-[140px] h-9 text-[10px] rounded-lg" style={{ background: "var(--color-bg)" }}>
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value} className="text-xs">
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={practiceAreaFilter} onValueChange={setPracticeAreaFilter}>
                <SelectTrigger className="w-[160px] h-9 text-[10px] rounded-lg" style={{ background: "var(--color-bg)" }}>
                  <SelectValue placeholder="Practice" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  {PRACTICE_AREAS.map((area) => (
                    <SelectItem key={area.value} value={area.value} className="text-xs">
                      {area.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={difficultyFilter} onValueChange={setDifficultyFilter}>
                <SelectTrigger className="w-[130px] h-9 text-[10px] rounded-lg" style={{ background: "var(--color-bg)" }}>
                  <SelectValue placeholder="Level" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  {DIFFICULTY_LEVELS.map((level) => (
                    <SelectItem key={level.value} value={level.value} className="text-xs">
                      {level.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={sortBy} onValueChange={(v: any) => setSortBy(v)}>
                <SelectTrigger className="w-[140px] h-9 text-[10px] rounded-lg" style={{ background: "var(--color-bg)" }}>
                  <SelectValue placeholder="Sort" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="popularity" className="text-xs">Popularity</SelectItem>
                  <SelectItem value="recent" className="text-xs">Recent</SelectItem>
                  <SelectItem value="name" className="text-xs">Name</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Template Grid */}
      <ScrollArea className="max-h-[600px] pr-4">
        {filteredTemplates.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 rounded-[2rem]" style={{ border: "2px dashed var(--color-border)", background: "var(--color-bg)" }}>
            <FileText className="h-12 w-12 mb-4" style={{ color: "var(--color-text-secondary)", opacity: 0.2 }} />
            {!templates || templates.length === 0 ? (
              <>
                <p className="text-[10px] font-black uppercase tracking-widest mb-4" style={{ color: "var(--color-text-secondary)", opacity: 0.4 }}>No templates available</p>
                <p className="text-[9px] font-medium mb-6" style={{ color: "var(--color-text-secondary)", opacity: 0.3 }}>Create a template to get started with document automation</p>
              </>
            ) : (
              <>
                <p className="text-[10px] font-black uppercase tracking-widest mb-4" style={{ color: "var(--color-text-secondary)", opacity: 0.4 }}>No assets found matching criteria</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchQuery("");
                    setCategoryFilter("all");
                    setPracticeAreaFilter("all");
                    setDifficultyFilter("all");
                  }}
                  className="h-8 rounded-lg text-[10px] font-bold uppercase tracking-widest"
                  style={{ background: "var(--color-bg)", borderColor: "var(--color-border)" }}
                >
                  Reset Filters
                </Button>
              </>
            )}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 pb-8">
            {filteredTemplates.map((template) => {
              const Icon = getIcon(template.icon);
              const isSelected = template._id === selectedTemplateId;
              const isPopular = template.tags?.includes("popular");

              return (
                <div key={template._id} className="group relative">
                  {isSelected && (
                    <div className="absolute -inset-[2px] rounded-[1.5rem] blur-sm z-0" style={{ background: "rgba(184, 149, 42, 0.2)" }} />
                  )}

                  <Card
                    className={cn(
                      "relative overflow-hidden transition-all duration-500 cursor-pointer rounded-[1.25rem] z-10",
                      isSelected && "border-accent/50"
                    )}
                    style={{
                      background: "var(--color-surface)",
                      borderColor: isSelected ? undefined : "var(--color-border)",
                    }}
                    onClick={() => onSelectTemplate(template)}
                  >
                    {/* Top Accent Strip */}
                    <div
                      className="absolute top-0 left-0 right-0 h-1"
                      style={{ backgroundColor: template.color || "var(--color-accent)" }}
                    />

                    {isPopular && (
                      <div className="absolute top-3 right-3 z-20">
                        <Badge className="border-none text-[8px] font-black uppercase tracking-tighter px-1.5 py-0" style={{ background: "rgba(245, 158, 11, 0.15)", color: "#f59e0b" }}>
                          Hot
                        </Badge>
                      </div>
                    )}

                    {/* Document Content Preview */}
                    <div className="px-5 pt-6 pb-2">
                      <div
                        className="rounded-lg p-3 overflow-hidden"
                        style={{
                          background: "#fff",
                          border: "1px solid #e5e7eb",
                          boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
                          minHeight: "100px",
                          maxHeight: "140px",
                        }}
                      >
                        <div className="text-[9px] leading-relaxed text-gray-700 font-serif line-clamp-[10] whitespace-pre-wrap opacity-80">
                          {template.templateContent?.slice(0, 350)}
                          {(template.templateContent?.length || 0) > 350 ? "…" : ""}
                        </div>
                      </div>
                    </div>

                    <CardHeader className="px-5 pt-2 pb-1">
                      <div className="flex items-start gap-3">
                        <div
                          className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0"
                          style={{ backgroundColor: `${template.color || "var(--color-accent)"}15` }}
                        >
                          <Icon className="h-4 w-4" style={{ color: template.color || "var(--color-accent)" }} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <CardTitle className="text-sm font-bold leading-tight line-clamp-1 group-hover:text-accent transition-colors" style={{ color: "var(--color-text-primary)" }}>
                            {template.name}
                          </CardTitle>
                          <p className="text-[10px] leading-tight mt-0.5 text-gray-500 line-clamp-1">
                            {template.description || ""}
                          </p>
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="px-5 pb-4 pt-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {template.practiceArea && (
                          <Badge variant="outline" className="text-[9px] h-4 rounded-md font-medium px-1.5 border-gray-200 text-gray-500">
                            {template.practiceArea}
                          </Badge>
                        )}
                        {template.category && (
                          <Badge variant="outline" className="text-[9px] h-4 rounded-md font-medium px-1.5 border-gray-200 text-muted-foreground">
                            {template.category}
                          </Badge>
                        )}
                        {template.difficulty && (
                          <Badge className={cn(
                            "text-[8px] h-4 rounded-full font-medium px-1.5 border-none",
                            template.difficulty === "beginner" ? "bg-green-50 text-green-700" :
                              template.difficulty === "intermediate" ? "bg-yellow-50 text-yellow-700" :
                                "bg-red-50 text-red-700"
                          )}>
                            {template.difficulty}
                          </Badge>
                        )}
                        {template.estimatedTime && (
                          <span className="text-[9px] text-muted-foreground ml-auto">{template.estimatedTime} min</span>
                        )}
                      </div>
                      {/* Preview button on hover */}
                      <div className="mt-2 pt-2 border-t border-gray-100/50 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full h-7 text-[9px] font-semibold tracking-wider rounded-lg text-muted-foreground hover:text-gray-700 hover:bg-gray-100"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewTemplate(template);
                          }}
                        >
                          <Eye className="h-3 w-3 mr-1.5" />
                          Preview Full Document
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>

      {/* Preview Dialog */}
      <Dialog open={!!previewTemplate} onOpenChange={(open) => !open && setPreviewTemplate(null)}>
        <DialogContent className="max-w-4xl max-h-[85vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              {previewTemplate?.icon && (
                <div
                  className="h-8 w-8 rounded-lg flex items-center justify-center"
                  style={{ backgroundColor: `${previewTemplate.color || "#6366F1"}15` }}
                >
                  {(() => {
                    const Icon = getIcon(previewTemplate.icon);
                    return <Icon className="h-4 w-4" style={{ color: previewTemplate.color || "#6366F1" }} />;
                  })()}
                </div>
              )}
              <span>{previewTemplate?.name}</span>
              {previewTemplate?.difficulty && (
                <Badge className={cn(
                  "ml-2 text-[9px] h-5 rounded-full font-medium px-2",
                  previewTemplate.difficulty === "beginner" ? "bg-green-50 text-green-700" :
                    previewTemplate.difficulty === "intermediate" ? "bg-yellow-50 text-yellow-700" :
                      "bg-red-50 text-red-700"
                )}>
                  {previewTemplate.difficulty}
                </Badge>
              )}
            </DialogTitle>
            <DialogDescription className="flex items-center gap-2 text-xs">
              <span>{previewTemplate?.practiceArea}</span>
              <span>•</span>
              <span>{previewTemplate?.category}</span>
              {previewTemplate?.estimatedTime && (
                <>
                  <span>•</span>
                  <span>{previewTemplate.estimatedTime} min</span>
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="max-h-[65vh] pr-4">
            <div className="space-y-6">
              {/* Description */}
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
                <p className="text-sm leading-relaxed text-gray-600">{previewTemplate?.description}</p>
              </div>

              {/* Variables */}
              {previewTemplate?.variables && previewTemplate.variables.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-3">
                    Required Information ({previewTemplate.variables.length})
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {previewTemplate.variables.slice(0, 12).map((variable, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-sm bg-white rounded-lg px-3 py-2 border border-gray-100">
                        <div
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: previewTemplate.color || "#6366F1" }}
                        />
                        <span className="font-medium text-gray-700">{variable.label || variable.name}</span>
                        {variable.required && (
                          <span className="text-[10px] text-red-500 font-medium">Required</span>
                        )}
                        <span className="text-[10px] text-muted-foreground ml-auto">{variable.type}</span>
                      </div>
                    ))}
                    {(previewTemplate.variables.length) > 12 && (
                      <p className="text-xs text-muted-foreground col-span-2 text-center pt-1">
                        + {previewTemplate.variables.length - 12} more fields
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Full Template Preview — styled as a real legal document */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-3">
                  Full Document Preview
                </h4>
                <div
                  className="rounded-lg overflow-hidden"
                  style={{
                    background: "#fff",
                    border: "1px solid #e5e7eb",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                  }}
                >
                  {/* Document header bar */}
                  <div
                    className="h-1"
                    style={{ backgroundColor: previewTemplate?.color || "#6366F1" }}
                  />
                  <div className="p-8 sm:p-10">
                    <div className="max-w-none text-[13px] leading-[1.8] text-gray-800 font-serif whitespace-pre-wrap">
                      {previewTemplate?.templateContent}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </ScrollArea>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setPreviewTemplate(null)} className="rounded-lg">
              Close
            </Button>
            <Button
              onClick={() => {
                if (previewTemplate) {
                  onSelectTemplate(previewTemplate);
                  setPreviewTemplate(null);
                }
              }}
              className="rounded-lg"
              style={{ background: previewTemplate?.color || "var(--color-accent)" }}
            >
              <Sparkles className="h-4 w-4 mr-2" />
              Use This Template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!templateToDelete} onOpenChange={(open) => !open && setTemplateToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Template?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{templateToDelete?.name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteTemplate}
              className="bg-red-600 hover:bg-red-700"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete Template
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
