import { useMemo, useState, useCallback } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Doc, Id } from "@convex/_generated/dataModel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import LoadingSpinner from "@/components/LoadingSpinner";
import { Button } from "@/components/ui/button";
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
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  UserPlus,
  Phone,
  Mail,
  CheckCircle,
  XCircle,
  Clock,
  Plus,
  TrendingUp,
  Target,
  Users,
  Star,
  AlertCircle,
  Zap,
  BarChart3,
} from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { CompactCard } from "@/components/compact";
import { format } from "date-fns";
import { motion, MotionConfig, type Variants } from "framer-motion";
import { AddLeadDialog } from "@/components/crm/AddLeadDialog";
import { LegalPageShell } from "@/components/layout/LegalPageShell";
import { LegalToolbar } from "@/components/layout/LegalToolbar";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  useDroppable,
  useDraggable,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";

type Lead = Doc<"leads">;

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

const PIPELINE_STAGES = [
  { id: "new", label: "New", color: "bg-blue-500", icon: UserPlus },
  { id: "contacted", label: "Contacted", color: "bg-purple-500", icon: Phone },
  { id: "qualified", label: "Qualified", color: "bg-amber-500", icon: CheckCircle },
  { id: "negotiating", label: "Negotiating", color: "bg-orange-500", icon: TrendingUp },
  { id: "converted", label: "Converted", color: "bg-green-500", icon: CheckCircle },
  { id: "lost", label: "Lost", color: "bg-red-500", icon: XCircle },
];

// Scoring cache to avoid redundant computation
const scoreCache = new Map<string, { score: number; timestamp: number }>();
const CACHE_TTL = 60_000; // 1 minute
const CACHE_MAX_SIZE = 500; // prevent unbounded growth

function evictStaleCacheEntries() {
  if (scoreCache.size < CACHE_MAX_SIZE) return;
  const now = Date.now();
  for (const [key, entry] of scoreCache) {
    if (now - entry.timestamp > CACHE_TTL) {
      scoreCache.delete(key);
    }
  }
}

function calculateLeadScore(lead: Lead): number {
  const cached = scoreCache.get(lead._id);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.score;
  }

  let score = 50;

  if (lead.phone) score += 15;
  if (lead.details && lead.details.length > 50) score += 20;
  if (lead.preferredStart) score += 10;
  if (lead.practiceArea) score += 10;

  const hoursSinceCreated = (Date.now() - lead.createdAt) / (1000 * 60 * 60);
  if (hoursSinceCreated < 24) score += 15;
  else if (hoursSinceCreated < 72) score += 5;

  const finalScore = Math.min(100, score);
  evictStaleCacheEntries();
  scoreCache.set(lead._id, { score: finalScore, timestamp: Date.now() });
  return finalScore;
}

function getLeadPriority(score: number) {
  if (score >= 85) return { label: "Hot", color: "bg-red-500", variant: "destructive" as const };
  if (score >= 70) return { label: "Warm", color: "bg-orange-500", variant: "default" as const };
  return { label: "Cold", color: "bg-blue-500", variant: "secondary" as const };
}

function getAISuggestion(lead: Lead) {
  const score = calculateLeadScore(lead);
  const hoursSinceCreated = (Date.now() - lead.createdAt) / (1000 * 60 * 60);

  if (lead.status === "new" && hoursSinceCreated > 24) {
    return { text: "Follow up urgently - lead is getting cold", icon: AlertCircle, color: "text-red-600" };
  }
  if (score >= 85) {
    return { text: "High-value lead - prioritize contact", icon: Zap, color: "text-orange-600" };
  }
  if (lead.status === "contacted" && hoursSinceCreated > 72) {
    return { text: "Send follow-up email or call", icon: Mail, color: "text-blue-600" };
  }
  if (lead.status === "qualified") {
    return { text: "Ready for conversion - schedule consultation", icon: Target, color: "text-green-600" };
  }
  return null;
}

function formatAge(createdAt: number): string {
  const hours = Math.floor((Date.now() - createdAt) / (1000 * 60 * 60));
  if (hours < 24) return `${Math.max(1, hours)}h`;
  return `${Math.floor(hours / 24)}d`;
}

function LeadSourceAnalytics() {
  const analytics = useQuery(api.intake.getLeadAnalytics);

  if (!analytics) {
    return <LoadingSpinner size="md" />;
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        <Card className="border-0 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950/30 dark:to-blue-900/20">
          <CardContent className="p-2">
            <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">{analytics.totalLeads}</p>
            <p className="text-xs text-blue-600 dark:text-blue-400">Total leads</p>
          </CardContent>
        </Card>
        <Card className="border-0 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950/30 dark:to-green-900/20">
          <CardContent className="p-2">
            <p className="text-2xl font-bold text-green-700 dark:text-green-300">{analytics.convertedLeads}</p>
            <p className="text-xs text-green-600 dark:text-green-400">Converted</p>
          </CardContent>
        </Card>
        <Card className="border-0 bg-gradient-to-br from-indigo-50 to-indigo-100 dark:from-indigo-950/30 dark:to-indigo-900/20">
          <CardContent className="p-2">
            <p className="text-2xl font-bold text-indigo-700 dark:text-indigo-300">{(analytics.conversionRate * 100).toFixed(0)}%</p>
            <p className="text-xs text-indigo-600 dark:text-indigo-400">Conversion rate</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">industry avg: 14% → top firms: 40%</p>
          </CardContent>
        </Card>
        <Card className="border-0 bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-950/30 dark:to-amber-900/20">
          <CardContent className="p-2">
            <p className="text-2xl font-bold text-amber-700 dark:text-amber-300">
              {analytics.avgTimeToConvertMs > 0
                ? `${Math.round(analytics.avgTimeToConvertMs / 86400000)}d`
                : "—"}
            </p>
            <p className="text-xs text-amber-600 dark:text-amber-400">Avg. time to convert</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-sm">Lead Source Breakdown</CardTitle></CardHeader>
        <CardContent className="p-0">
          <div className="divide-y">
            {analytics.bySource.map((s) => (
              <div key={s.source} className="flex items-center justify-between px-4 py-3 text-sm">
                <div>
                  <span className="font-medium capitalize">{s.source}</span>
                  <span className="ml-2 text-muted-foreground">({s.total} leads)</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>{s.converted} converted</span>
                  <span className="font-medium text-green-600 dark:text-green-400">{(s.conversionRate * 100).toFixed(0)}%</span>
                  {s.avgTimeToConvertMs > 0 && <span>~{Math.round(s.avgTimeToConvertMs / 86400000)}d avg</span>}
                </div>
              </div>
            ))}
            {analytics.bySource.length === 0 && (
              <div className="px-4 py-4 text-center text-sm text-muted-foreground">No lead data yet</div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function EnhancedIntakeCRM() {
  const [search, setSearch] = useState("");
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [convertDialogOpen, setConvertDialogOpen] = useState(false);
  const [filterPriority, setFilterPriority] = useState<string>("all");
  const [filterAttention, setFilterAttention] = useState(false);
  const [sortBy, setSortBy] = useState<string>("date");
  const [addLeadDialogOpen, setAddLeadDialogOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  const leads = useQuery(api.intake.listLeads, {});
  const updateLeadStatus = useMutation(api.intake.updateLeadStatus);
  const convertLead = useMutation(api.intake.convertLead);

  // Pre-compute scores for all leads (memoized)
  const leadScores = useMemo(() => {
    if (!leads) return new Map<string, number>();
    const scores = new Map<string, number>();
    leads.forEach(lead => {
      scores.set(lead._id, calculateLeadScore(lead));
    });
    return scores;
  }, [leads]);

  // Leads that violate the 24h first-response rule or the 72h follow-up rule
  const needsResponseIds = useMemo(() => {
    const ids = new Set<string>();
    if (!leads) return ids;
    leads.forEach((lead) => {
      const ageHours = (Date.now() - lead.createdAt) / (1000 * 60 * 60);
      if ((lead.status === "new" && ageHours >= 24) || (lead.status === "contacted" && ageHours >= 72)) {
        ids.add(lead._id);
      }
    });
    return ids;
  }, [leads]);

  const filteredLeads = useMemo(() => {
    if (!leads) return [];

    const filtered = leads.filter((lead) => {
      const matchesSearch = search
        ? lead.name.toLowerCase().includes(search.toLowerCase()) ||
          lead.email.toLowerCase().includes(search.toLowerCase())
        : true;

      if (!matchesSearch) return false;

      if (filterAttention && !needsResponseIds.has(lead._id)) return false;

      if (filterPriority !== "all") {
        const score = leadScores.get(lead._id) || 50;
        const priority = getLeadPriority(score);
        if (filterPriority !== priority.label.toLowerCase()) return false;
      }

      return true;
    });

    filtered.sort((a, b) => {
      if (sortBy === "score") return (leadScores.get(b._id) || 0) - (leadScores.get(a._id) || 0);
      if (sortBy === "date") return b.createdAt - a.createdAt;
      if (sortBy === "name") return a.name.localeCompare(b.name);
      return 0;
    });

    return filtered;
  }, [leads, search, filterAttention, filterPriority, sortBy, leadScores, needsResponseIds]);

  const leadsByStage = useMemo(() => {
    const grouped: Record<string, Lead[]> = {};
    PIPELINE_STAGES.forEach((stage) => {
      grouped[stage.id] = filteredLeads.filter((lead) => lead.status === stage.id);
    });
    return grouped;
  }, [filteredLeads]);

  const stats = useMemo(() => {
    if (!leads) return { total: 0, open: 0, new: 0, qualified: 0, converted: 0, conversionRate: 0, hotLeads: 0, contacted: 0, lost: 0, needsResponse: 0 };

    const hotLeads = leads.filter(l => (leadScores.get(l._id) || 0) >= 85).length;
    const total = leads.length;
    const newLeads = leads.filter(l => l.status === "new").length;
    const contacted = leads.filter(l => l.status === "contacted").length;
    const qualified = leads.filter(l => l.status === "qualified" || l.status === "negotiating").length;
    const converted = leads.filter(l => l.status === "converted").length;
    const lost = leads.filter(l => l.status === "lost").length;
    const conversionRate = total > 0 ? Math.round((converted / total) * 100) : 0;
    const open = total - converted - lost;
    const needsResponse = needsResponseIds.size;

    return { total, open, new: newLeads, contacted, qualified, converted, conversionRate, hotLeads, lost, needsResponse };
  }, [leads, leadScores, needsResponseIds]);

  const handleConvertLead = useCallback(async () => {
    if (!selectedLead) return;

    try {
      await convertLead({
        leadId: selectedLead._id,
        matterTitle: `${selectedLead.practiceArea || "General"} Matter - ${selectedLead.name}`,
        matterType: selectedLead.practiceArea || "general",
        practiceArea: selectedLead.practiceArea || "general",
        portalAccess: true,
      });

      toast.success("Lead converted to client & matter!");
      setConvertDialogOpen(false);
      setSelectedLead(null);
    } catch {
      toast.error("Failed to convert lead");
    }
  }, [selectedLead, convertLead]);

  const handleStatusChange = useCallback(async (leadId: Id<"leads">, newStatus: string) => {
    try {
      await updateLeadStatus({ id: leadId, status: newStatus });
      toast.success("Lead status updated");
    } catch {
      toast.error("Failed to update lead");
    }
  }, [updateLeadStatus]);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    setActiveId(null);

    if (!over) return;

    const leadId = active.id as Id<"leads">;
    const newStatus = over.id as string;

    const lead = leads?.find(l => l._id === leadId);

    if (lead && lead.status !== newStatus) {
      await handleStatusChange(leadId, newStatus);
    }
  };

  const handleDragCancel = () => {
    setActiveId(null);
  };

  const activeLead = activeId ? leads?.find(l => l._id === activeId) : null;
  return (
    <LegalPageShell
      className="legal-emerald"
      title="Intake & CRM"
      description={`${stats.total} lead${stats.total === 1 ? "" : "s"} · ${stats.conversionRate}% converted`}
      icon={Users}
    >
      <MotionConfig reducedMotion="user">
        <motion.div variants={containerVariants} initial="hidden" animate="show">
          {/* Stats Dashboard → funnel-aligned: volume ? responsiveness ? outcome ? prioritization */}
          <motion.div variants={itemVariants} className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            <Card className="crm-stat crm-stat--pipeline">
              <CardContent className="p-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="crm-stat-value text-2xl">{stats.open}</p>
                    <p className="crm-stat-label">Open Pipeline</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{stats.new} new · {stats.contacted} contacted</p>
                  </div>
                  <BarChart3 className="h-8 w-8 text-[#4f6df5]/40" />
                </div>
              </CardContent>
            </Card>

            <Card
              role="button"
              tabIndex={0}
              onClick={() => setFilterAttention((v) => !v)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setFilterAttention((v) => !v); }}
              className={`crm-stat crm-stat--attention cursor-pointer transition-shadow ${
                filterAttention ? "ring-2 ring-[#f43f5e]" : stats.needsResponse > 0 ? "hover:shadow-md" : ""
              }`}
            >
              <CardContent className="p-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`crm-stat-value text-2xl ${stats.needsResponse > 0 ? "" : "text-muted-foreground"}`}>

                      {leads ? stats.needsResponse : "-"}
                    </p>
                    <p className="crm-stat-label">Needs Attention</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {filterAttention ? "click to clear" : "respond within 24h"}
                    </p>
                  </div>
                  <AlertCircle className="h-8 w-8 text-[#f43f5e]/40" />
                </div>
              </CardContent>
            </Card>

            <Card className="crm-stat crm-stat--conversion">
              <CardContent className="p-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="crm-stat-value text-2xl">{stats.conversionRate}%</p>
                    <p className="crm-stat-label">Conversion Rate</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">industry avg: 14%</p>
                  </div>
                  <CheckCircle className="h-8 w-8 text-[#10b981]/45" />
                </div>
              </CardContent>
            </Card>

            <Card className="crm-stat crm-stat--hot">
              <CardContent className="p-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="crm-stat-value text-2xl">{leads ? stats.hotLeads : "-"}</p>
                    <p className="crm-stat-label">Hot Leads</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">prioritize contact</p>
                  </div>
                  <Zap className="h-8 w-8 text-[#c8a951]/50" />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={itemVariants} className="flex justify-end -mt-1 mb-1">
            <Button
              type="button"
              size="sm"
              className="legal-btn-primary border-0 h-9"
              onClick={() => setAddLeadDialogOpen(true)}
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Add lead
            </Button>
          </motion.div>

          <motion.div variants={itemVariants}>
            <LegalToolbar search={search} onSearchChange={setSearch} searchPlaceholder="Search leads…">
        <Select value={filterPriority} onValueChange={setFilterPriority}>
          <SelectTrigger className="w-full sm:w-[128px] h-9 border-[var(--color-border)] bg-[var(--color-surface)]">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="hot">Hot</SelectItem>
            <SelectItem value="warm">Warm</SelectItem>
            <SelectItem value="cold">Cold</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-full sm:w-[128px] h-9 border-[var(--color-border)] bg-[var(--color-surface)]">
            <SelectValue placeholder="Sort" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="date">Newest</SelectItem>
            <SelectItem value="score">Score</SelectItem>
            <SelectItem value="name">Name</SelectItem>
          </SelectContent>
        </Select>
            </LegalToolbar>
          </motion.div>

          <motion.section variants={itemVariants} className="legal-panel legal-panel--static">
            <div className="legal-panel-body p-2 sm:p-4">
              <Tabs defaultValue="pipeline" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="pipeline">Pipeline View</TabsTrigger>
              <TabsTrigger value="list">List View</TabsTrigger>
              <TabsTrigger value="analytics">Analytics</TabsTrigger>
            </TabsList>

            <TabsContent value="pipeline" className="mt-4">
              <DndContext
                sensors={sensors}
                collisionDetection={closestCorners}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onDragCancel={handleDragCancel}
              >
                <div className="overflow-x-auto pb-4">
                  <div className="flex gap-2 min-w-max">
                    {PIPELINE_STAGES.map((stage) => {
                      const StageIcon = stage.icon;
                      return (
                        <DroppableStage key={stage.id} id={stage.id}>
                          <Card className="crm-stage h-full">
                            <CardHeader className="pb-3">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <div className={`w-8 h-8 rounded-lg ${stage.color} flex items-center justify-center shadow-sm`}>
                                    <StageIcon className="h-4 w-4 text-white" />
                                  </div>
                                  <CardTitle className="text-sm">{stage.label}</CardTitle>
                                </div>
                                <Badge variant="secondary">
                                  {leadsByStage[stage.id]?.length || 0}
                                </Badge>
                              </div>
                            </CardHeader>
                            <CardContent className="space-y-2 max-h-[600px] overflow-y-auto">
                              {leadsByStage[stage.id]?.map((lead) => (
                                <DraggableLeadCard
                                  key={lead._id}
                                  lead={lead}
                                  score={leadScores.get(lead._id) || 50}
                                  priority={getLeadPriority(leadScores.get(lead._id) || 50)}
                                  suggestion={getAISuggestion(lead)}
                                  onStatusChange={handleStatusChange}
                                  onConvert={() => {
                                    setSelectedLead(lead);
                                    setConvertDialogOpen(true);
                                  }}
                                  isDragging={activeId === lead._id}
                                />
                              ))}
                              {leadsByStage[stage.id]?.length === 0 && (
                                <div className="text-center text-muted-foreground text-sm py-4 border-2 border-dashed border-muted rounded-lg">
                                  {activeId ? "Drop here" : "No leads in this stage"}
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        </DroppableStage>
                      );
                    })}
                  </div>
                </div>

                <DragOverlay>
                  {activeLead ? (
                    <div className="w-80">
                      <LeadCard
                        lead={activeLead}
                        score={leadScores.get(activeLead._id) || 50}
                        priority={getLeadPriority(leadScores.get(activeLead._id) || 50)}
                        suggestion={getAISuggestion(activeLead)}
                        onStatusChange={handleStatusChange}
                        onConvert={() => {}}
                      />
                    </div>
                  ) : null}
                </DragOverlay>
              </DndContext>
            </TabsContent>

            <TabsContent value="list" className="mt-4">
              <Card>
                <CardContent className="p-0">
                  <div className="divide-y">
                    {filteredLeads.map((lead) => (
                      <LeadListItem
                        key={lead._id}
                        lead={lead}
                        score={leadScores.get(lead._id) || 50}
                        priority={getLeadPriority(leadScores.get(lead._id) || 50)}
                        suggestion={getAISuggestion(lead)}
                        onStatusChange={handleStatusChange}
                        onConvert={() => {
                          setSelectedLead(lead);
                          setConvertDialogOpen(true);
                        }}
                      />
                    ))}
                    {filteredLeads.length === 0 && (
                      <div className="text-center text-muted-foreground py-4">
                        <Users className="h-12 w-12 mx-auto mb-3 opacity-20" />
                        {leads && leads.length > 0 ? (
                          <>
                            <p>No leads match your filters</p>
                            <p className="text-xs mt-1">Try clearing search, priority, or attention filters.</p>
                          </>
                        ) : (
                          <>
                            <p>No leads yet</p>
                            <Button
                              size="sm"
                              variant="outline"
                              className="mt-3"
                              onClick={() => setAddLeadDialogOpen(true)}
                            >
                              <Plus className="h-4 w-4 mr-1" />
                              Add your first lead
                            </Button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="analytics" className="mt-4">
              <LeadSourceAnalytics />
            </TabsContent>
          </Tabs>
        </div>
      </motion.section>
        </motion.div>
      </MotionConfig>

      {/* Convert Lead Dialog */}
      {selectedLead && (
        <Dialog open={convertDialogOpen} onOpenChange={setConvertDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Convert Lead to Client</DialogTitle>
              <DialogDescription>
                This will create a new client and matter for {selectedLead.name}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2 py-4">
              <div className="space-y-2">
                <div className="text-sm font-medium">Lead Information</div>
                <div className="text-sm text-muted-foreground">
                  <div>Name: {selectedLead.name}</div>
                  <div>Email: {selectedLead.email}</div>
                  {selectedLead.phone && <div>Phone: {selectedLead.phone}</div>}
                  {selectedLead.practiceArea && <div>Practice Area: {selectedLead.practiceArea}</div>}
                </div>
              </div>
              <div className="flex items-center gap-2 p-2 bg-emerald-50 dark:bg-emerald-950/20 rounded-lg border border-emerald-200/60 dark:border-emerald-900/30">
                <CheckCircle className="h-5 w-5 text-emerald-600" />
                <div className="text-sm">
                  <div className="font-medium text-emerald-900 dark:text-emerald-300">Portal access will be enabled</div>
                  <div className="text-xs text-emerald-600 dark:text-emerald-400">Client can track case progress online</div>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConvertDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleConvertLead} className="bg-gradient-to-r from-emerald-500 to-teal-600">
                <CheckCircle className="h-4 w-4 mr-2" />
                Convert Lead
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Add Lead Dialog */}
      <AddLeadDialog open={addLeadDialogOpen} onOpenChange={setAddLeadDialogOpen} />
    </LegalPageShell>
  );
}

interface LeadCardProps {
  lead: Lead;
  score: number;
  priority: { label: string; color: string; variant: "default" | "secondary" | "destructive" };
  suggestion: { text: string; icon: React.ElementType; color: string } | null;
  onStatusChange: (leadId: Id<"leads">, status: string) => void;
  onConvert: () => void;
}

function LeadCard({ lead, score, priority, suggestion, onStatusChange, onConvert }: LeadCardProps) {
  return (
    <CompactCard className="hover:shadow-md transition-shadow cursor-pointer">
      <div className="space-y-2">
        {/* Header with score */}
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-sm truncate">{lead.name}</div>
            <div className="text-xs text-muted-foreground truncate">{lead.email}</div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <Badge variant={priority.variant} className="text-xs">
              {priority.label}
            </Badge>
            <div className="flex items-center gap-1">
              <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
              <span className="text-xs font-medium">{score}</span>
            </div>
          </div>
        </div>

        {/* Details */}
        {lead.phone && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Phone className="h-3 w-3" />
            {lead.phone}
          </div>
        )}
        {lead.practiceArea && (
          <Badge variant="outline" className="text-xs">
            {lead.practiceArea}
          </Badge>
        )}

        {/* AI Suggestion */}
        {suggestion && (
          <div className={`flex items-start gap-2 p-2 bg-muted/50 rounded text-xs ${suggestion.color}`}>
            <suggestion.icon className="h-3 w-3 mt-0.5 flex-shrink-0" />
            <span>{suggestion.text}</span>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 pt-2 border-t">
          <Button
            size="sm"
            variant="outline"
            onClick={onConvert}
            className="flex-1 text-xs h-8"
          >
            <CheckCircle className="h-3 w-3 mr-1" />
            Convert
          </Button>
          <Select
            value={lead.status}
            onValueChange={(value) => onStatusChange(lead._id, value)}
          >
            <SelectTrigger className="flex-1 text-xs h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PIPELINE_STAGES.map((stage) => (
                <SelectItem key={stage.id} value={stage.id}>
                  {stage.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </CompactCard>
  );
}

interface LeadListItemProps {
  lead: Lead;
  score: number;
  priority: { label: string; color: string; variant: "default" | "secondary" | "destructive" };
  suggestion: { text: string; icon: React.ElementType; color: string } | null;
  onStatusChange: (leadId: Id<"leads">, status: string) => void;
  onConvert: () => void;
}

function LeadListItem({ lead, score, priority, suggestion, onStatusChange, onConvert }: LeadListItemProps) {
  return (
    <div className="p-2 hover:bg-muted/50 transition-colors">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="font-semibold">{lead.name}</div>
            <Badge variant={priority.variant} className="text-xs shrink-0">
              {priority.label}
            </Badge>
            <div className="flex items-center gap-1 shrink-0">
              <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
              <span className="text-xs font-medium">{score}</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Mail className="h-3 w-3 shrink-0" />
              <span className="truncate max-w-[200px] sm:max-w-none">{lead.email}</span>
            </div>
            {lead.phone && (
              <div className="flex items-center gap-1">
                <Phone className="h-3 w-3 shrink-0" />
                {lead.phone}
              </div>
            )}
            {lead.practiceArea && (
              <Badge variant="outline" className="text-xs">
                {lead.practiceArea}
              </Badge>
            )}
            <div className="flex items-center gap-1 text-xs">
              <Clock className={`h-3 w-3 shrink-0 ${lead.status === "new" && Date.now() - lead.createdAt >= 24 * 3600000 ? "text-red-500" : ""}`} />
              {format(new Date(lead.createdAt), "MMM d, yyyy")}
              {" · "}
              {formatAge(lead.createdAt)} old
            </div>
          </div>
          {suggestion && (
            <div className={`flex items-center gap-2 text-xs ${suggestion.color}`}>
              <suggestion.icon className="h-3 w-3 shrink-0" />
              <span>{suggestion.text}</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 sm:shrink-0">
          <Select
            value={lead.status}
            onValueChange={(value) => onStatusChange(lead._id, value)}
          >
            <SelectTrigger className="w-full sm:w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PIPELINE_STAGES.map((stage) => (
                <SelectItem key={stage.id} value={stage.id}>
                  {stage.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" onClick={onConvert} className="shrink-0">
            <CheckCircle className="h-4 w-4 mr-1" />
            Convert
          </Button>
        </div>
      </div>
    </div>
  );
}

// Droppable Stage Component
function DroppableStage({ id, children }: { id: string; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  
  return (
    <div 
      ref={setNodeRef} 
      className={`w-80 flex-shrink-0 transition-all ${isOver ? 'ring-2 ring-emerald-500 ring-offset-2 rounded-lg' : ''}`}
    >
      {children}
    </div>
  );
}

// Draggable Lead Card Component
interface DraggableLeadCardProps {
  lead: Lead;
  score: number;
  priority: { label: string; color: string; variant: "default" | "secondary" | "destructive" };
  suggestion: { text: string; icon: React.ElementType; color: string } | null;
  onStatusChange: (leadId: Id<"leads">, status: string) => void;
  onConvert: () => void;
  isDragging?: boolean;
}

function DraggableLeadCard({ lead, score, priority, suggestion, onStatusChange, onConvert, isDragging }: DraggableLeadCardProps) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: lead._id,
  });
  
  const style = transform ? {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.5 : 1,
  } : undefined;
  
  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <LeadCard
        lead={lead}
        score={score}
        priority={priority}
        suggestion={suggestion}
        onStatusChange={onStatusChange}
        onConvert={onConvert}
      />
    </div>
  );
}
