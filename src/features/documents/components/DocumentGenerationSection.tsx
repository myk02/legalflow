/**
 * Document Generation Section - AI-guided document creation.
 * Pick a template (with visual thumbnails) -> describe your situation in
 * plain language -> AI drafts everything. Refine by chatting with the AI.
 */

import { useState, useMemo, useEffect, useRef } from "react";
import { useMutation, useAction } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Sparkles,
  FileText,
  Loader2,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  ArrowLeft,
  ArrowRight,
  Search,
  Send,
  Info,
  RefreshCw,
  Wand2,
  ShieldCheck,
  Handshake,
  Briefcase,
  Users,
  Landmark,
  FileSignature,
  Globe,
  ScrollText,
  Scale,
  CalendarClock,
  Hammer,
  Wrench,
  Mail,
  DoorClosed,
  Home,
  Building2,
  MapPin,
  LogOut,
  BellRing,
  Building,
  Repeat,
  Copyright,
  AlertCircle,
  OctagonX,
  MailOpen,
  FileCheck,
  UserRoundSearch,
  Feather,
  PenLine,
  Lock,
} from "lucide-react";
import { Doc, Id } from "@convex/_generated/dataModel";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { exportDocumentToPDF, previewDocumentPDF } from "@/lib/pdfExport";

interface DocumentGenerationSectionProps {
  templates?: Doc<"documentTemplates">[];
  matters?: Doc<"matters">[];
  clients?: Doc<"clients">[];
  generatedDocs?: Doc<"generatedDocuments">[];
  onGenerateComplete?: () => void;
}

type VariableValue = string | { name: string; label?: string; type?: string; required?: boolean };

const STEPS = ["Choose template", "Describe your case", "Review & refine"] as const;

const ICONS: Record<string, any> = {
  ShieldCheck,
  Handshake,
  Briefcase,
  Users,
  Landmark,
  FileSignature,
  Globe,
  ScrollText,
  Scale,
  CalendarClock,
  Hammer,
  Wrench,
  Mail,
  DoorClosed,
  Home,
  Building2,
  MapPin,
  LogOut,
  BellRing,
  Building,
  Repeat,
  Copyright,
  AlertCircle,
  OctagonX,
  MailOpen,
  FileCheck,
  UserRoundSearch,
  Feather,
  PenLine,
  Lock,
};

const getIcon = (name?: string) => (name && ICONS[name]) || FileText;

/** Convert a hex colour to rgba so thumbnails can be tinted with the template colour. */
function tint(hex: string | undefined, alpha: number): string {
  const raw = (hex || "").replace("#", "");
  const full = raw.length === 3 ? raw.split("").map((c) => c + c).join("") : raw;
  if (full.length !== 6) return `rgba(100, 116, 139, ${alpha})`;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return `rgba(100, 116, 139, ${alpha})`;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Ready-made starting points shown as one-tap chips on the describe step. */
function exampleBriefs(templateName: string | undefined): { label: string; text: string }[] {
  const n = (templateName || "").toLowerCase();
  if (n.includes("employment") && n.includes("permanent"))
    return [
      { label: "Hire a shop assistant", text: "Hiring a full-time shop assistant in Nairobi, KES 25,000/month, starting next month, 3-month probation." },
      { label: "Hire an office admin", text: "Permanent office administrator for a law firm in Mombasa, KES 60,000/month, reports to the managing partner." },
    ];
  if (n.includes("nda"))
    return [
      { label: "Investor talks", text: "One-way NDA before sharing our business plan and financials with a potential investor." },
      { label: "Contractor onboarding", text: "Mutual NDA between our software company and a freelance developer who will see our codebase." },
    ];
  if (n.includes("tenancy"))
    return [
      { label: "Apartment let", text: "Two-bedroom apartment in Kilimani, KES 65,000/month rent, deposit of two months, tenant pays electricity and water." },
      { label: "Bedsitter let", text: "Single room in Nakuru at KES 8,500/month, one month deposit, monthly periodic tenancy." },
    ];
  if (n.includes("demand"))
    return [
      { label: "Unpaid invoice", text: "Client owes KES 180,000 for consulting work invoiced 45 days ago; give them 7 days before we sue." },
      { label: "Unpaid school fees", text: "Demand for KES 95,000 in outstanding school fees, payable within 14 days." },
    ];
  if (n.includes("will"))
    return [
      { label: "Simple family will", text: "Married with two children; house in Kitengela goes to my spouse, savings split equally between the children; brother as executor." },
    ];
  if (n.includes("land sale"))
    return [
      { label: "Quarter-acre plot", text: "Selling a 0.25 acre plot in Kitengela for KES 3.5M; deposit of KES 500K, balance in 60 days on transfer." },
    ];
  if (n.includes("service"))
    return [
      { label: "Web design project", text: "Design and build a 5-page website for a restaurant for KES 120,000 over 6 weeks, 50% upfront." },
      { label: "Bookkeeping retainer", text: "Monthly bookkeeping services for a retail shop at KES 15,000 per month, rolling contract." },
    ];
  return [
    { label: "Keep it simple", text: `Draft a standard ${templateName || "document"} for two parties based in Kenya, using sensible default terms.` },
  ];
}

function TemplateCardSkeleton({ tintBase }: { tintBase?: string }) {
  const c = tintBase || "#94a3b8";
  return (
    <div
      className="rounded-2xl overflow-hidden animate-pulse"
      style={{ border: `1px solid ${tint(c, 0.25)}`, background: `linear-gradient(180deg, ${tint(c, 0.08)}, var(--color-surface))` }}
    >
      <div className="m-3 h-[360px] rounded-lg" style={{ background: tint(c, 0.12) }} />
      <div className="px-3 pb-4 space-y-2">
        <div className="h-4 rounded w-2/3" style={{ background: tint(c, 0.18) }} />
        <div className="h-3 rounded w-full" style={{ background: tint(c, 0.12) }} />
        <div className="h-3 rounded w-1/2" style={{ background: tint(c, 0.12) }} />
      </div>
    </div>
  );
}

export const DocumentGenerationSection = ({
  templates,
  matters,
  clients,
  generatedDocs,
  onGenerateComplete,
}: DocumentGenerationSectionProps) => {
  const { toast } = useToast();

  const [step, setStep] = useState(0);
  const [selectedTemplateId, setSelectedTemplateId] = useState<Id<"documentTemplates"> | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [brief, setBrief] = useState("");
  const [generatedContent, setGeneratedContent] = useState("");
  const [selectedMatterId, setSelectedMatterId] = useState<Id<"matters"> | undefined>();
  const [selectedClientId, setSelectedClientId] = useState<Id<"clients"> | undefined>();
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [refineInstruction, setRefineInstruction] = useState("");
  const [isRefining, setIsRefining] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState<Doc<"documentTemplates"> | null>(null);
  const [viewingGeneratedDoc, setViewingGeneratedDoc] = useState<Doc<"generatedDocuments"> | null>(null);
  const seededRef = useRef(false);

  const saveGeneratedDoc = useMutation(api.documentGeneration.save);
  const generateDocument = useAction(api.ai.documentGeneration.generateWithAI);
  const refineDocument = useAction(api.ai.documentGeneration.refineDocument);
  const seedTemplates = useMutation(api.documentTemplates.seedBasicTemplates);

  const selectedTemplate = templates?.find((t) => t._id === selectedTemplateId);

  // Keep every account's library current with the catalog (upsert by name).
  useEffect(() => {
    if (templates && !seededRef.current) {
      seededRef.current = true;
      seedTemplates().catch(() => {});
    }
  }, [templates, seedTemplates]);

  const categories = useMemo(() => {
    if (!templates) return [];
    return Array.from(new Set(templates.map((t) => t.category || "").filter(Boolean)));
  }, [templates]);

  const filteredTemplates = useMemo(() => {
    if (!templates) return [];
    const q = searchQuery.trim().toLowerCase();
    let list = templates;
    if (categoryFilter !== "all") list = list.filter((t) => t.category === categoryFilter);
    if (q) {
      list = list.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.description?.toLowerCase().includes(q)
      );
    }
    return [...list].sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0));
  }, [templates, searchQuery, categoryFilter]);

  // Variable names are still needed server-side for the fallback engine.
  const variableNames = useMemo(() => {
    const vars = (selectedTemplate?.variables ?? []) as VariableValue[];
    return vars.reduce<Record<string, string>>((acc, v) => {
      if (typeof v === "string") acc[v] = "";
      else acc[v.name] = v.defaultValue || "";
      return acc;
    }, {});
  }, [selectedTemplate]);

  const examples = useMemo(() => exampleBriefs(selectedTemplate?.name), [selectedTemplate]);

  const handleSelectTemplate = (template: Doc<"documentTemplates">) => {
    setSelectedTemplateId(template._id);
    setBrief("");
    setGeneratedContent("");
    setJustSaved(false);
    setStep(1);
  };

  const handleGenerate = async () => {
    if (!selectedTemplate) return;
    setStep(2);
    setGeneratedContent("");
    setJustSaved(false);
    setIsGenerating(true);
    try {
      const result = await generateDocument({
        templateId: selectedTemplateId!,
        variables: variableNames,
        clauseIds: [],
        matterId: selectedMatterId,
        clientId: selectedClientId,
        brief: brief.trim() || undefined,
      });
      setGeneratedContent(result.content);
    } catch (error) {
      toast({
        title: "Generation failed",
        description: error instanceof Error ? error.message : "Failed to generate document",
        variant: "destructive",
      });
      setStep(1);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRefine = async () => {
    const instruction = refineInstruction.trim();
    if (!instruction || !generatedContent.trim() || isRefining) return;

    setIsRefining(true);
    try {
      const result = await refineDocument({
        documentContent: generatedContent,
        instruction,
        documentName: selectedTemplate?.name,
      });
      if (result.revised) {
        setGeneratedContent(result.content);
        setRefineInstruction("");
        toast({ title: "Document updated" });
      } else {
        toast({
          title: "Couldn't apply that change",
          description: "Try rephrasing, or edit the text directly above.",
        });
      }
    } catch {
      toast({
        title: "AI is unavailable right now",
        description: "You can still edit the document directly.",
      });
    } finally {
      setIsRefining(false);
    }
  };

  const handleSave = async () => {
    if (!selectedTemplate || !generatedContent.trim()) return;

    setIsSaving(true);
    try {
      await saveGeneratedDoc({
        templateId: selectedTemplateId!,
        matterId: selectedMatterId,
        clientId: selectedClientId,
        documentName:
          selectedTemplate.name + " - " + format(new Date(), "MMM d, yyyy"),
        generatedContent,
        variables: variableNames,
        status: "draft",
      });
      setJustSaved(true);
      onGenerateComplete?.();
      toast({ title: "Saved", description: "Find it under “Recently generated” below." });
    } catch {
      toast({ title: "Save failed", variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(generatedContent);
    toast({ title: "Copied", description: "Content copied to clipboard" });
  };

  const pdfMetadata = () => ({
    clientName: clients?.find((c) => c._id === selectedClientId)?.name,
    matterTitle: matters?.find((m) => m._id === selectedMatterId)?.title,
    caseNumber: matters?.find((m) => m._id === selectedMatterId)?.caseNumber,
    generatedBy: "AI Document Generator",
    generatedDate: format(new Date(), "MMMM d, yyyy"),
  });

  const handleExportPDF = () => {
    try {
      exportDocumentToPDF({
        documentName: selectedTemplate?.name || "Document",
        content: generatedContent,
        metadata: pdfMetadata(),
        includeHeader: true,
        includeFooter: true,
      });
      toast({ title: "PDF downloaded" });
    } catch (error) {
      toast({
        title: "Export failed",
        description: error instanceof Error ? error.message : "Failed to export PDF",
        variant: "destructive",
      });
    }
  };

  const handlePreviewPDF = () => {
    try {
      previewDocumentPDF({
        documentName: selectedTemplate?.name || "Document",
        content: generatedContent,
        metadata: pdfMetadata(),
        includeHeader: true,
        includeFooter: true,
      });
    } catch (error) {
      toast({
        title: "Preview failed",
        description: error instanceof Error ? error.message : "Failed to open preview",
        variant: "destructive",
      });
    }
  };

  const resetAll = () => {
    setSelectedTemplateId(null);
    setSearchQuery("");
    setCategoryFilter("all");
    setBrief("");
    setGeneratedContent("");
    setJustSaved(false);
    setRefineInstruction("");
    setStep(0);
  };

  return (
    <div className="space-y-5">
      {/* Header + progress rail */}
      <div
        className="rounded-2xl p-4 sm:p-5 relative overflow-hidden"
        style={{
          background: "linear-gradient(135deg, rgba(184,149,42,0.10) 0%, rgba(184,149,42,0.03) 45%, transparent 100%), var(--color-surface)",
          border: "1px solid var(--color-border)",
        }}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <span
              className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
              style={{ background: "linear-gradient(135deg, var(--color-accent), #d4af37)", boxShadow: "0 6px 16px rgba(184,149,42,0.35)" }}
            >
              <Sparkles className="h-5 w-5 text-white" />
            </span>
            <div className="min-w-0">
              <h2 className="text-lg font-bold tracking-tight" style={{ color: "var(--color-text-primary)" }}>
                Generate a document with AI
              </h2>
              <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>
                {templates?.length ?? 0} professional templates · pick one, describe your case in a sentence, AI drafts it all.
              </p>
            </div>
          </div>

          {/* Progress rail */}
          <ol className="flex items-center shrink-0" aria-label="Progress">
            {STEPS.map((label, i) => (
              <li key={label} className={cn("flex items-center", i < STEPS.length - 1 && "flex-1")}>
                <button
                  type="button"
                  onClick={() => i < step && !isGenerating && setStep(i)}
                  disabled={i >= step}
                  aria-current={step === i ? "step" : undefined}
                  className="group flex flex-col items-center gap-1.5 px-1 focus-visible:outline-none"
                >
                  <span
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-black transition-all duration-300",
                      i === step && "ring-4",
                      i < step && "cursor-pointer group-hover:scale-110"
                    )}
                    style={{
                      background:
                        i < step || i === step ? "linear-gradient(135deg, var(--color-accent), #d4af37)" : "var(--color-bg)",
                      color: i <= step ? "#fff" : "var(--color-text-secondary)",
                      border: i > step ? "1.5px solid var(--color-border)" : "none",
                      boxShadow: i === step ? "rgba(184,149,42,0.35) 0 0 0 1px inset" : undefined,
                      ["--tw-ring-color" as any]: "rgba(184,149,42,0.18)",
                      opacity: i > step ? 0.75 : 1,
                      transitionDelay: `${i * 40}ms`,
                    }}
                  >
                    {i < step ? <CheckCircle2 className="h-3.5 w-3.5" /> : i + 1}
                  </span>
                  <span
                    className={cn(
                      "text-[9px] font-black uppercase tracking-widest whitespace-nowrap transition-colors",
                      i <= step ? "" : ""
                    )}
                    style={{ color: i <= step ? "var(--color-text-primary)" : "var(--color-text-secondary)", opacity: i > step ? 0.55 : 1 }}
                  >
                    {label}
                  </span>
                </button>
                {i < STEPS.length - 1 && (
                  <span
                    aria-hidden
                    className="hidden sm:block h-[2px] rounded-full transition-all duration-500 w-8 lg:w-12 -mt-4"
                    style={{
                      background: i < step ? "linear-gradient(90deg, var(--color-accent), #d4af37)" : "var(--color-border)",
                    }}
                  />
                )}
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* STEP 0 — Choose template */}
      {step === 0 && (
        <div className="space-y-3">
          {/* Search + result count */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="relative flex-1 max-w-lg">
              <Search
                className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4"
                style={{ color: "var(--color-text-secondary)", opacity: 0.5 }}
              />
              <Input
                placeholder={`Search ${templates?.length ?? ""} templates — try “employment”, “land”, “demand”…`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-11 rounded-xl border shadow-sm"
                style={{ background: "var(--color-surface)", borderColor: "var(--color-border)" }}
              />
            </div>
            {!searchQuery && (
              <p className="text-[11px] font-black uppercase tracking-widest sm:ml-auto" style={{ color: "var(--color-text-secondary)", opacity: 0.65 }}>
                {filteredTemplates.length} template{filteredTemplates.length === 1 ? "" : "s"}
              </p>
            )}
          </div>

          {/* Category chip rail */}
          {categories.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 thumbnail-scroll">
              {["all", ...categories].map((cat) => {
                const active = categoryFilter === cat;
                const count = cat === "all" ? templates?.length ?? 0 : templates?.filter((t) => t.category === cat).length ?? 0;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    aria-pressed={active}
                    className={cn(
                      "shrink-0 px-3.5 py-1.5 rounded-full text-[11px] font-bold transition-all duration-200",
                      active ? "shadow-md" : "hover:shadow-sm"
                    )}
                    style={{
                      background: active ? "linear-gradient(135deg, var(--color-accent), #d4af37)" : "var(--color-surface)",
                      color: active ? "#fff" : "var(--color-text-secondary)",
                      border: `1px solid ${active ? "transparent" : "var(--color-border)"}`,
                    }}
                  >
                    {cat === "all" ? "All" : cat}
                    <span
                      className="ml-1.5 inline-flex items-center justify-center h-4 min-w-4 px-1 rounded-full text-[9px] font-black"
                      style={{
                        background: active ? "rgba(255,255,255,0.25)" : "var(--color-bg)",
                        color: active ? "#fff" : "var(--color-text-secondary)",
                      }}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {!templates ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <TemplateCardSkeleton key={i} tintBase="#b8952a" />
              ))}
            </div>
          ) : filteredTemplates.length === 0 ? (
            <div className="py-16 text-center rounded-2xl" style={{ border: "1.5px dashed var(--color-border)", background: "var(--color-surface)" }}>
              <FileText className="h-10 w-10 mx-auto mb-3" style={{ color: "var(--color-text-secondary)", opacity: 0.25 }} />
              <p className="text-sm font-bold" style={{ color: "var(--color-text-primary)" }}>No templates match “{searchQuery}”</p>
              <p className="text-xs mt-1 mb-4" style={{ color: "var(--color-text-secondary)" }}>Try a different word, or clear your filters.</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setCategoryFilter("all");
                }}
                className="rounded-full text-xs font-bold"
              >
                Clear search &amp; filters
              </Button>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredTemplates.map((template) => {
                const Icon = getIcon(template.icon);
                return (
                  <div
                    key={template._id}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleSelectTemplate(template);
                      }
                    }}
                    className="group rounded-2xl overflow-hidden cursor-pointer flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2"
                    style={{
                      background: `linear-gradient(180deg, ${tint(template.color, 0.12)} 0%, ${tint(template.color, 0.04)} 20%, var(--color-surface) 55%)`,
                      border: `1px solid ${tint(template.color, 0.28)}`,
                      ["--tw-ring-color" as any]: tint(template.color, 0.45),
                    }}
                    onClick={() => handleSelectTemplate(template)}
                  >
                    {/* Thumbnail: tall tinted page showing the ENTIRE template */}
                    <div
                      className="mx-3 mt-3 rounded-lg overflow-hidden relative transition-transform duration-300 group-hover:scale-[1.01]"
                      style={{
                        height: "360px",
                        background: "linear-gradient(180deg, #f8fafc, #e8edf3)",
                        border: `1px solid ${tint(template.color, 0.35)}`,
                        boxShadow: "inset 0 1px 4px rgba(15,23,42,0.08), 0 1px 2px rgba(15,23,42,0.06)",
                      }}
                    >
                      <div
                        className="px-3 py-2 flex items-center gap-1.5 sticky top-0 z-10"
                        style={{ background: tint(template.color, 0.16), borderBottom: `1px solid ${tint(template.color, 0.25)}` }}
                      >
                        <span className="flex h-4 w-4 items-center justify-center rounded-sm shrink-0" style={{ background: template.color || "#6366f1" }}>
                          <Icon className="h-2.5 w-2.5 text-white" />
                        </span>
                        <p className="text-[7px] font-black uppercase tracking-widest truncate" style={{ color: template.color || "#6366f1" }}>
                          {template.name}
                        </p>
                        {template.tags?.includes("popular") && (
                          <span className="ml-auto shrink-0 text-[6.5px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-full text-white" style={{ background: "linear-gradient(135deg, #f59e0b, #fbbf24)" }}>
                            Popular
                          </span>
                        )}
                      </div>
                      <div className="h-[calc(100%-29px)] overflow-y-auto px-3 py-2.5 thumbnail-scroll">
                        <pre
                          className="whitespace-pre-wrap text-[7.5px] leading-[1.65]"
                          style={{ fontFamily: "'Georgia', 'Times New Roman', serif", color: "#334155" }}
                        >
                          {template.templateContent}
                        </pre>
                      </div>
                      <div
                        className="absolute bottom-0 inset-x-0 h-9 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-1.5"
                        style={{ background: "linear-gradient(180deg, transparent, rgba(15,23,42,0.14))" }}
                      >
                        <span className="text-[7px] font-bold uppercase tracking-widest text-slate-600 bg-white/95 px-2 py-1 rounded-full border border-slate-200 shadow-sm flex items-center gap-1">
                          <ArrowRight className="h-2.5 w-2.5 rotate-90" /> Scroll for full document
                        </span>
                      </div>
                    </div>

                    <div className="p-3 pt-2.5 space-y-2.5 flex-1 flex flex-col">
                      <div>
                        <p className="text-sm font-bold leading-tight line-clamp-1 transition-colors group-hover:text-accent" style={{ color: "var(--color-text-primary)" }}>
                          {template.name}
                        </p>
                        <p className="text-[11px] leading-snug line-clamp-2 mt-1 min-h-[28px]" style={{ color: "var(--color-text-secondary)" }}>
                          {template.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap mt-auto">
                        {template.category && (
                          <span
                            className="text-[9px] font-bold px-1.5 py-0.5 rounded-md"
                            style={{
                              background: tint(template.color, 0.12),
                              color: template.color || "#6366f1",
                              border: `1px solid ${tint(template.color, 0.22)}`,
                            }}
                          >
                            {template.category}
                          </span>
                        )}
                        {!!template.variables?.length && (
                          <span className="flex items-center gap-1 text-[10px] font-medium" style={{ color: "var(--color-text-secondary)", opacity: 0.75 }}>
                            <Wand2 className="h-3 w-3" style={{ color: template.color }} />
                            AI fills {template.variables.length} field{template.variables.length === 1 ? "" : "s"}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 pt-0.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectTemplate(template);
                          }}
                          className="flex-1 flex items-center justify-center gap-1.5 h-8 rounded-lg text-[11px] font-bold text-white transition-all duration-200 hover:brightness-110 active:scale-[0.98]"
                          style={{
                            background: "linear-gradient(135deg, var(--color-accent), #d4af37)",
                            boxShadow: "0 2px 8px rgba(184,149,42,0.30)",
                          }}
                        >
                          <Sparkles className="h-3 w-3" /> Use template
                        </button>
                        <button
                          type="button"
                          title="Preview full document"
                          aria-label={`Preview ${template.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewTemplate(template);
                          }}
                          className="flex items-center justify-center h-8 w-9 rounded-lg transition-all duration-200 hover:bg-accent/10"
                          style={{ border: "1px solid var(--color-border)", color: "var(--color-text-secondary)" }}
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* STEP 1 — Describe the situation */}
      {step === 1 && selectedTemplate && (
        <div
          className="rounded-2xl p-4 sm:p-6 space-y-5 max-w-3xl mx-auto"
          style={{
            background: "var(--color-surface)",
            border: `1px solid ${tint(selectedTemplate.color, 0.25)}`,
            boxShadow: "0 10px 30px rgba(15,23,42,0.08)",
          }}
        >
          <div className="flex items-start gap-3">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{ background: tint(selectedTemplate.color, 0.14), border: `1px solid ${tint(selectedTemplate.color, 0.28)}` }}
            >
              <FileText className="h-[18px] w-[18px]" style={{ color: selectedTemplate.color || "#6366f1" }} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold" style={{ color: "var(--color-text-primary)" }}>
                {selectedTemplate.name}
              </p>
              <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>
                {selectedTemplate.description}
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setStep(0)} className="shrink-0 text-xs font-bold">
              <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Change
            </Button>
          </div>

          <div className="space-y-3">
            <div>
              <p className="text-lg font-bold tracking-tight" style={{ color: "var(--color-text-primary)" }}>
                Describe your situation
              </p>
              <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>
                One or two sentences is enough — the AI fills in every detail using Kenyan legal standards.
              </p>
            </div>

            <Textarea
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              rows={5}
              placeholder={`e.g. For ${selectedTemplate.name.toLowerCase()} — who's involved, key amounts or dates, anything special about the arrangement…`}
              className="rounded-xl text-sm resize-none shadow-sm transition-shadow focus:shadow-md"
              style={{
                background: "var(--color-bg)",
                border: `1.5px solid ${tint(selectedTemplate.color, 0.3)}`,
              }}
            />

            {/* One-tap examples */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: "var(--color-text-secondary)", opacity: 0.6 }}>
                Try an example:
              </span>
              {examples.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => setBrief(ex.text)}
                  className="px-3 py-1 rounded-full text-[11px] font-semibold transition-all duration-200 hover:-translate-y-0.5"
                  style={{
                    background: tint(selectedTemplate.color, 0.09),
                    border: `1px solid ${tint(selectedTemplate.color, 0.25)}`,
                    color: selectedTemplate.color || "#6366f1",
                  }}
                >
                  {ex.label}
                </button>
              ))}
            </div>

            <div
              className="flex items-start gap-2 p-2.5 rounded-xl text-xs"
              style={{ background: "rgba(99, 102, 241, 0.06)", color: "var(--color-text-secondary)", border: "1px solid rgba(99, 102, 241, 0.15)" }}
            >
              <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" style={{ color: "#6366f1" }} />
              <span>
                You can leave this empty too — AI will use sensible defaults. You can adjust anything afterwards, and even ask it to revise.
              </span>
            </div>
          </div>

          <div
            className="grid gap-3 md:grid-cols-2 p-3 rounded-xl"
            style={{ background: "var(--color-bg)", border: "1px solid var(--color-border)" }}
          >
            <div className="space-y-1.5">
              <label className="text-xs font-bold flex items-center gap-1.5" style={{ color: "var(--color-text-secondary)" }}>
                Link a matter <span style={{ opacity: 0.55, fontWeight: 500 }}>(optional)</span>
              </label>
              <Select
                value={selectedMatterId ?? "none"}
                onValueChange={(v) => setSelectedMatterId(v === "none" ? undefined : (v as Id<"matters">))}
              >
                <SelectTrigger className="h-10 rounded-xl" style={{ background: "var(--color-surface)" }}>
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="none" className="text-xs">None</SelectItem>
                  {matters?.map((matter) => (
                    <SelectItem key={matter._id} value={matter._id} className="text-xs">
                      {matter.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold flex items-center gap-1.5" style={{ color: "var(--color-text-secondary)" }}>
                Link a client <span style={{ opacity: 0.55, fontWeight: 500 }}>(optional)</span>
              </label>
              <Select
                value={selectedClientId ?? "none"}
                onValueChange={(v) => setSelectedClientId(v === "none" ? undefined : (v as Id<"clients">))}
              >
                <SelectTrigger className="h-10 rounded-xl" style={{ background: "var(--color-surface)" }}>
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="none" className="text-xs">None</SelectItem>
                  {clients?.map((client) => (
                    <SelectItem key={client._id} value={client._id} className="text-xs">
                      {client.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <Button variant="ghost" onClick={() => setStep(0)} className="rounded-xl font-bold text-sm">
              <ArrowLeft className="h-4 w-4 mr-2" /> Back
            </Button>
            <Button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="h-12 rounded-xl font-bold px-8 text-white border-0 transition-all duration-200 hover:brightness-110 active:scale-[0.99]"
              size="lg"
              style={{
                background: "linear-gradient(135deg, var(--color-accent), #d4af37)",
                boxShadow: "0 6px 20px rgba(184,149,42,0.40)",
              }}
            >
              <Sparkles className="h-4 w-4 mr-2" />
              Generate with AI
              <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>
      )}

      {/* STEP 2 — Review & refine */}
      {step === 2 && (
        <div className="space-y-4 max-w-4xl mx-auto">
          {isGenerating ? (
            <div
              className="rounded-2xl py-16 px-6 text-center space-y-5"
              style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)" }}
            >
              <div className="relative inline-flex">
                <span className="absolute inset-0 rounded-full animate-ping" style={{ background: "rgba(184,149,42,0.25)", animationDuration: "1.6s" }} />
                <span className="relative flex h-14 w-14 items-center justify-center rounded-full" style={{ background: "linear-gradient(135deg, var(--color-accent), #d4af37)" }}>
                  <Sparkles className="h-6 w-6 text-white" />
                </span>
              </div>
              <div className="space-y-1.5">
                <p className="text-base font-bold tracking-tight" style={{ color: "var(--color-text-primary)" }}>
                  Drafting your {selectedTemplate?.name}…
                </p>
                <p className="text-xs max-w-md mx-auto leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
                  The AI is writing every section based on what you told it. This usually takes a few seconds.
                </p>
              </div>
              <div className="flex items-center justify-center gap-1.5" aria-hidden>
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="h-1.5 rounded-full animate-pulse"
                    style={{
                      width: `${18 + i * 8}px`,
                      background: "linear-gradient(90deg, var(--color-accent), #d4af37)",
                      animationDelay: `${i * 180}ms`,
                    }}
                  />
                ))}
              </div>
            </div>
          ) : (
            <>
              {justSaved && (
                <div
                  className="flex items-center gap-2.5 p-3 rounded-xl text-sm font-medium"
                  style={{ background: "rgba(16, 185, 129, 0.10)", color: "var(--color-success)", border: "1px solid rgba(16, 185, 129, 0.30)" }}
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  Saved! Download it below or find it under “Recently generated”.
                </div>
              )}

              {/* Document sheet */}
              <div
                className="rounded-2xl overflow-hidden"
                style={{
                  background: "#fff",
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 12px 32px rgba(15,23,42,0.10), 0 2px 6px rgba(15,23,42,0.05)",
                }}
              >
                <div
                  className="px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3 border-b"
                  style={{ borderColor: "#eef2f7", background: "linear-gradient(180deg, #fbfcfe, #f6f8fb)" }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md shrink-0" style={{ background: tint(selectedTemplate?.color, 0.14) }}>
                      <FileText className="h-3.5 w-3.5" style={{ color: selectedTemplate?.color || "#6366f1" }} />
                    </span>
                    <p className="text-xs font-bold truncate text-slate-700">{selectedTemplate?.name}</p>
                    <span className="hidden sm:inline-flex text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200/70">
                      AI drafted
                    </span>
                  </div>
                  <p className="text-[10px] font-medium text-slate-400 shrink-0 hidden sm:block">Editable — click into the text to change anything</p>
                </div>
                <div className="h-[3px]" style={{ background: "linear-gradient(90deg, var(--color-accent), #d4af37)" }} />
                <div className="p-5 sm:p-10">
                  <Textarea
                    value={generatedContent}
                    onChange={(e) => setGeneratedContent(e.target.value)}
                    rows={18}
                    className="w-full resize-y border-0 p-0 focus-visible:ring-0 focus-visible:ring-offset-0 shadow-none text-[13.5px] text-gray-800"
                    style={{
                      background: "transparent",
                      fontFamily: "'Georgia', 'Times New Roman', serif",
                      lineHeight: "1.85",
                      letterSpacing: "0.01em",
                    }}
                  />
                </div>
              </div>

              {/* AI refine composer */}
              <div
                className="rounded-2xl p-3.5"
                style={{
                  background: "linear-gradient(135deg, rgba(99,102,241,0.07), rgba(99,102,241,0.02))",
                  border: "1px solid rgba(99,102,241,0.28)",
                }}
              >
                <div className="flex items-start gap-3">
                  <span
                    className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white"
                    style={{ background: "linear-gradient(135deg, #6366f1, #8b5cf6)", boxShadow: "0 3px 10px rgba(99,102,241,0.35)" }}
                  >
                    <RefreshCw className="h-4 w-4" />
                  </span>
                  <div className="flex-1 min-w-0 space-y-2">
                    <p className="text-xs font-bold" style={{ color: "var(--color-text-primary)" }}>
                      Not quite right? Tell the AI what to change.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <Input
                        value={refineInstruction}
                        onChange={(e) => setRefineInstruction(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleRefine()}
                        placeholder='e.g. "Make the notice period three months" · "Add an arbitration clause"'
                        className="h-11 rounded-xl text-xs flex-1 bg-white"
                        style={{ border: "1px solid rgba(99,102,241,0.30)" }}
                      />
                      <Button
                        onClick={handleRefine}
                        disabled={isRefining || !refineInstruction.trim()}
                        className="h-11 rounded-xl text-xs font-bold px-5 text-white border-0 transition-all duration-200 hover:brightness-110"
                        style={{
                          background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                          boxShadow: "0 3px 12px rgba(99,102,241,0.35)",
                        }}
                      >
                        {isRefining ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                        ) : (
                          <Send className="h-3.5 w-3.5 mr-1.5" />
                        )}
                        Revise
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div
                className="rounded-2xl p-3 flex flex-wrap items-center gap-2"
                style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)" }}
              >
                <Button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="h-10 px-6 rounded-xl text-xs font-black uppercase tracking-wide text-white border-0 transition-all duration-200 hover:brightness-110 active:scale-[0.98]"
                  style={{
                    background: "linear-gradient(135deg, var(--color-accent), #d4af37)",
                    boxShadow: "0 3px 12px rgba(184,149,42,0.35)",
                  }}
                >
                  {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle2 className="h-4 w-4 mr-2" />}
                  Save document
                </Button>
                <div className="flex items-center gap-1 ml-auto">
                  <Button variant="ghost" size="sm" onClick={handleExportPDF} title="Download as PDF" className="h-9 rounded-lg text-xs font-bold gap-1.5">
                    <Download className="h-3.5 w-3.5" /> PDF
                  </Button>
                  <Button variant="ghost" size="sm" onClick={handlePreviewPDF} title="Preview PDF" className="h-9 rounded-lg text-xs font-bold gap-1.5">
                    <Eye className="h-3.5 w-3.5" /> Preview
                  </Button>
                  <Button variant="ghost" size="sm" onClick={handleCopy} title="Copy to clipboard" className="h-9 rounded-lg text-xs font-bold gap-1.5">
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </Button>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-2">
                <Button variant="ghost" onClick={() => setStep(1)} className="rounded-xl text-xs font-bold">
                  <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Edit description
                </Button>
                <Button variant="outline" onClick={resetAll} className="rounded-xl text-xs font-bold">
                  Start new document
                </Button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Recently generated */}
      {generatedDocs && generatedDocs.length > 0 && step === 0 && (
        <div
          className="rounded-2xl p-3 sm:p-4"
          style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)" }}
        >
          <p className="text-[10px] font-black uppercase tracking-widest mb-2.5 flex items-center justify-between" style={{ color: "var(--color-text-secondary)", opacity: 0.7 }}>
            <span className="flex items-center gap-1.5">
              <FileText className="h-3 w-3" style={{ color: "var(--color-accent)" }} />
              Recently generated
            </span>
            <span>{generatedDocs.length} saved</span>
          </p>
          <ScrollArea className="max-h-52">
            <div className="space-y-1.5 pr-3">
              {generatedDocs.slice(0, 5).map((doc) => (
                <button
                  key={doc._id}
                  type="button"
                  onClick={() => setViewingGeneratedDoc(doc)}
                  className="w-full flex items-center justify-between gap-2 p-2 rounded-lg text-left transition-colors duration-150 hover:bg-accent/5"
                  style={{ border: "1px solid var(--color-border)", background: "var(--color-bg)" }}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md" style={{ background: "rgba(184,149,42,0.10)" }}>
                      <FileText className="h-3.5 w-3.5" style={{ color: "var(--color-accent)" }} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-bold truncate" style={{ color: "var(--color-text-primary)" }}>
                        {doc.documentName}
                      </span>
                      <span className="block text-[10px]" style={{ color: "var(--color-text-secondary)", opacity: 0.6 }}>
                        {format(new Date(doc.generatedDate), "MMM d, yyyy")}
                      </span>
                    </span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 rotate-[-45deg]" style={{ color: "var(--color-text-secondary)", opacity: 0.5 }} />
                </button>
              ))}
            </div>
          </ScrollArea>
        </div>
      )}

      {/* Template full preview dialog */}
      <Dialog open={!!previewTemplate} onOpenChange={(open) => !open && setPreviewTemplate(null)}>
        <DialogContent className="max-w-3xl max-h-[85vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5 text-lg">
              <span
                className="flex h-8 w-8 items-center justify-center rounded-lg shrink-0"
                style={{ background: tint(previewTemplate?.color, 0.14), border: `1px solid ${tint(previewTemplate?.color, 0.28)}` }}
              >
                <FileText className="h-4 w-4" style={{ color: previewTemplate?.color || "#6366f1" }} />
              </span>
              {previewTemplate?.name}
            </DialogTitle>
            <DialogDescription className="text-xs">{previewTemplate?.description}</DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh] pr-4">
            <div
              className="rounded-xl overflow-hidden"
              style={{
                background: "#fff",
                border: "1px solid #e2e8f0",
                boxShadow: "0 10px 28px rgba(15,23,42,0.10), 0 2px 6px rgba(15,23,42,0.05)",
              }}
            >
              <div
                className="px-4 py-2 flex items-center gap-2 border-b"
                style={{ background: tint(previewTemplate?.color, 0.10), borderColor: tint(previewTemplate?.color, 0.18) }}
              >
                <span className="h-2 w-2 rounded-full" style={{ background: previewTemplate?.color || "#6366f1" }} />
                <p className="text-[9px] font-black uppercase tracking-widest" style={{ color: previewTemplate?.color || "#6366f1" }}>
                  Template structure preview
                </p>
              </div>
              <div className="p-6 sm:p-10">
                <pre
                  className="whitespace-pre-wrap text-[12.5px] leading-[1.85] text-gray-800"
                  style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
                >
                  {previewTemplate?.templateContent}
                </pre>
              </div>
            </div>
            <p className="text-[11px] mt-3 italic flex items-center gap-1.5" style={{ color: "var(--color-text-secondary)", opacity: 0.7 }}>
              <Info className="h-3 w-3 shrink-0" />
              This is the base structure — the AI adapts every field to your situation when you generate.
            </p>
          </ScrollArea>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setPreviewTemplate(null)} className="rounded-xl font-bold">
              Close
            </Button>
            <Button
              onClick={() => {
                if (previewTemplate) {
                  handleSelectTemplate(previewTemplate);
                  setPreviewTemplate(null);
                }
              }}
              className="rounded-xl text-white border-0 transition-all duration-200 hover:brightness-110"
              style={{
                background: "linear-gradient(135deg, var(--color-accent), #d4af37)",
                boxShadow: "0 3px 12px rgba(184,149,42,0.35)",
              }}
            >
              <Sparkles className="h-4 w-4 mr-2" />
              Use this template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Saved document viewer */}
      <Dialog open={!!viewingGeneratedDoc} onOpenChange={(open) => !open && setViewingGeneratedDoc(null)}>
        <DialogContent className="max-w-3xl max-h-[85vh]">
          <DialogHeader>
            <DialogTitle>{viewingGeneratedDoc?.documentName}</DialogTitle>
          </DialogHeader>
          <ScrollArea className="h-[60vh] rounded-md border p-3">
            <pre className="whitespace-pre-wrap text-sm font-sans">
              {viewingGeneratedDoc?.generatedContent || "No content available."}
            </pre>
          </ScrollArea>
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewingGeneratedDoc(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
