import { lazy, Suspense, useCallback, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAction, useConvex, useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useActivityLogger } from "@/hooks/useActivityLogger";
import { FileText, FolderInput, Star, Upload, X, Brain } from "lucide-react";
import { motion, MotionConfig, type Variants } from "framer-motion";
import { LegalPageShell } from "@/components/layout/LegalPageShell";
import { Id, Doc } from "@convex/_generated/dataModel";
import LoadingSpinner from "@/components/LoadingSpinner";
import { extractDocumentTextFromUrl } from "@/lib/documentTextExtractor";
import type { ReviewFilter } from "./components/DocumentLibrary";

const DocumentPreviewModal = lazy(() =>
  import("@/components/DocumentPreviewModal").then((m) => ({ default: m.DocumentPreviewModal }))
);
const DocumentLibrary = lazy(() =>
  import("./components/DocumentLibrary").then((m) => ({ default: m.DocumentLibrary }))
);
const DocumentUploadSection = lazy(() =>
  import("./components/DocumentUploadSection").then((m) => ({ default: m.DocumentUploadSection }))
);
const DocumentGenerationSection = lazy(() =>
  import("./components/DocumentGenerationSection").then((m) => ({ default: m.DocumentGenerationSection }))
);

const DOCUMENT_TABS = ["library", "ai"] as const;
type DocumentTab = (typeof DOCUMENT_TABS)[number];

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

function parseDocumentTab(tab: string | null): DocumentTab {
  if (tab && DOCUMENT_TABS.includes(tab as DocumentTab)) {
    return tab as DocumentTab;
  }
  return "library";
}

const DocumentsPage = () => {
  const { toast } = useToast();
  const convex = useConvex();
  const [searchParams, setSearchParams] = useSearchParams();
  const pageTab = parseDocumentTab(searchParams.get("tab"));
  const { logDelete, logAction } = useActivityLogger("Documents");
  const [previewDocument, setPreviewDocument] = useState<Doc<"documents"> | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>("all");

  const documents = useQuery(api.documents.list);
  const matters = useQuery(api.matters.getAll);
  const clients = useQuery(api.clients.list);
  const templates = useQuery(api.documentTemplates.list);
  const generatedDocs = useQuery(api.documentGeneration.list);

  const deleteDocument = useMutation(api.documents.delete_);
  const toggleFavorite = useMutation(api.documents.toggleFavorite);
  const analyzeDocument = useAction(api.documentAnalysis.analyzeDocument);

  const setPageTab = useCallback(
    (tab: DocumentTab) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (tab === "library") {
            next.delete("tab");
          } else {
            next.set("tab", tab);
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const getClientName = (clientId: string) =>
    clients?.find((client) => client._id === clientId)?.name || "Unknown Client";

  const getMatterTitle = (matterId: string) =>
    matters?.find((matter) => matter._id === matterId)?.title || "Unknown Matter";

  const handleDeleteDocument = async (docId: Id<"documents">, fileName: string) => {
    try {
      await deleteDocument({ id: docId });
      logDelete("document", docId, fileName);
      toast({ title: "Document deleted", description: `${fileName} has been removed` });
      if (previewDocument?._id === docId) setPreviewDocument(null);
    } catch (error) {
      console.error("Failed to delete document:", error);
      toast({ title: "Error", description: "Failed to delete document", variant: "destructive" });
    }
  };

  const handleAnalyzeDocument = async (docId: Id<"documents">) => {
    const doc = documents?.find((item) => item._id === docId);
    if (!doc) return;

    try {
      toast({ title: "Analyzing document", description: "This may take a moment..." });
      logAction("analyze_document", { documentName: doc.fileName });

      let fileUrl = doc.storageUrl;
      if (!fileUrl && doc.storageId) {
        fileUrl = (await convex.query(api.documents.getDocumentUrl, {
          id: doc._id,
        })) ?? undefined;
      }

      if (!fileUrl) {
        throw new Error("No file available to analyze. Re-upload the document and try again.");
      }

      const extractedText = await extractDocumentTextFromUrl(
        fileUrl,
        doc.fileName || "document",
        doc.fileType
      );

      if (!extractedText.trim()) {
        throw new Error(
          "Could not extract text from this file. Supported formats: PDF, Word, and plain text."
        );
      }

      await analyzeDocument({
        documentId: docId,
        documentText: extractedText,
        documentName: doc.fileName,
      });
      toast({ title: "Analysis complete", description: "Open the document preview to view results" });
      setPreviewDocument(doc);
    } catch (error) {
      toast({
        title: "Analysis failed",
        description: error instanceof Error ? error.message : "Failed to analyze document",
        variant: "destructive",
      });
    }
  };

  const handleToggleFavorite = async (docId: Id<"documents">) => {
    try {
      await toggleFavorite({ id: docId });
    } catch {
      toast({
        title: "Error",
        description: "Failed to update favorite status",
        variant: "destructive",
      });
    }
  };

  const docCount = documents?.filter((doc) => !doc.isFolder).length ?? 0;
  const unassignedCount = documents?.filter((doc) => !doc.isFolder && !doc.matterId).length ?? 0;
  const fileDocs = documents?.filter((doc) => !doc.isFolder) ?? [];
  const analyzedCount = fileDocs.filter((doc) => doc.tags?.includes("analyzed")).length;
  const favoritesCount = fileDocs.filter((doc) => doc.isFavorite).length;

  const handleFocusNeedsFiling = useCallback(() => {
    setPageTab("library");
    setReviewFilter((prev) => (prev === "unassigned" ? "all" : "unassigned"));
  }, [setPageTab]);

  return (
    <LegalPageShell
      className="legal-emerald"
      title="Documents"
      description={`${docCount} file${docCount === 1 ? "" : "s"}${unassignedCount ? ` - ${unassignedCount} unassigned` : ""}`}
      icon={FileText}
    >
      <MotionConfig reducedMotion="user">
        <motion.div variants={containerVariants} initial="hidden" animate="show">
          {/* Filing hygiene KPIs — matter-centric organization is the core DMS principle */}
          <motion.div variants={itemVariants} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-4">
            <Card className="crm-stat crm-stat--neutral">
              <CardContent className="p-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="crm-stat-value text-2xl">{documents ? docCount : "-"}</p>
                    <p className="crm-stat-label text-muted-foreground">Total files</p>
                  </div>
                  <FileText className="h-8 w-8 text-muted-foreground/40" />
                </div>
              </CardContent>
            </Card>

            <Card
              role="button"
              tabIndex={0}
              onClick={handleFocusNeedsFiling}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") handleFocusNeedsFiling(); }}
              className={`crm-stat cursor-pointer transition-shadow ${
                reviewFilter === "unassigned"
                  ? "ring-2 ring-[#f43f5e]"
                  : unassignedCount > 0
                    ? "hover:shadow-md border-[var(--color-danger)]/40"
                    : ""
              }`}
            >
              <CardContent className="p-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`crm-stat-value text-2xl ${unassignedCount > 0 ? "text-[var(--color-danger)]" : "text-muted-foreground"}`}>
                      {documents ? unassignedCount : "-"}
                    </p>
                    <p className="crm-stat-label text-muted-foreground">Needs filing</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {reviewFilter === "unassigned" ? "click to clear" : "assign to a matter"}
                    </p>
                  </div>
                  <FolderInput className="h-8 w-8 text-[var(--color-danger)]/40" />
                </div>
              </CardContent>
            </Card>

            <Card className="crm-stat crm-stat--dusk">
              <CardContent className="p-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="crm-stat-value text-2xl">{documents ? analyzedCount : "-"}</p>
                    <p className="crm-stat-label">AI analyzed</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">insights ready</p>
                  </div>
                  <Brain className="h-8 w-8 text-[#818cf8]/50" />
                </div>
              </CardContent>
            </Card>

            <Card className="crm-stat crm-stat--gold">
              <CardContent className="p-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="crm-stat-value text-2xl">{documents ? favoritesCount : "-"}</p>
                    <p className="crm-stat-label">Favorites</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">quick access</p>
                  </div>
                  <Star className="h-8 w-8 text-[#c8a951]/50" />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={itemVariants}>
            <Tabs value={pageTab} onValueChange={(tab) => setPageTab(tab as DocumentTab)}>
              <TabsList className="grid w-full grid-cols-2 max-w-md mb-4">
                <TabsTrigger value="library">Library</TabsTrigger>
                <TabsTrigger value="ai">Generate & AI</TabsTrigger>
              </TabsList>

              <TabsContent value="library" className="mt-0 space-y-2" asChild>
                <motion.div variants={itemVariants}>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <h2 className="legal-page-title">Matter files</h2>
                      <p className="legal-page-desc">Search, review, and file documents by matter.</p>
                    </div>
                    <Button
                      type="button"
                      className="legal-btn-primary border-0 h-10 sm:w-auto"
                      onClick={() => setShowUpload((value) => !value)}
                    >
                      {showUpload ? <X className="h-4 w-4 mr-2" /> : <Upload className="h-4 w-4 mr-2" />}
                      {showUpload ? "Close upload" : "Upload"}
                    </Button>
                  </div>

                  {showUpload && (
                    <div className="legal-panel legal-panel--static border-0 shadow-none rounded-lg p-2 sm:p-4">
                      <Suspense fallback={<div className="flex justify-center py-10"><LoadingSpinner /></div>}>
                        <DocumentUploadSection
                          matters={matters}
                          clients={clients}
                          onUploadComplete={() => {
                            toast({ title: "Success", description: "Document uploaded successfully" });
                            setShowUpload(false);
                          }}
                        />
                      </Suspense>
                    </div>
                  )}

                  <div className="legal-panel legal-panel--static border-0 shadow-none rounded-lg p-2 sm:p-4">
                    <Suspense fallback={<div className="flex justify-center py-16"><LoadingSpinner /></div>}>
                      <DocumentLibrary
                        documents={documents}
                        matters={matters}
                        clients={clients}
                        onPreview={setPreviewDocument}
                        onDelete={handleDeleteDocument}
                        onAnalyze={handleAnalyzeDocument}
                        onToggleFavorite={handleToggleFavorite}
                        onUploadClick={() => setShowUpload(true)}
                        getMatterTitle={getMatterTitle}
                        getClientName={getClientName}
                        reviewFilter={reviewFilter}
                        onReviewFilterChange={setReviewFilter}
                      />
                    </Suspense>
                  </div>
                </motion.div>
              </TabsContent>

              <TabsContent value="ai" className="mt-0 space-y-2" asChild>
                <motion.div variants={itemVariants}>
                  <div className="min-w-0">
                    <p className="legal-page-desc">
                      Pick a template, describe your situation in one sentence, and let AI draft a polished legal document.
                    </p>
                  </div>

                  <Suspense fallback={<div className="flex justify-center py-10"><LoadingSpinner /></div>}>
                    <DocumentGenerationSection
                      templates={templates}
                      matters={matters}
                      clients={clients}
                      generatedDocs={generatedDocs}
                    />
                  </Suspense>
                </motion.div>
              </TabsContent>
            </Tabs>
          </motion.div>
        </motion.div>
      </MotionConfig>

      <Suspense fallback={null}>
        <DocumentPreviewModal
          document={previewDocument}
          open={!!previewDocument}
          onClose={() => setPreviewDocument(null)}
          onDelete={(docId) => {
            const doc = documents?.find((item) => item._id === docId);
            if (doc) handleDeleteDocument(docId as Id<"documents">, doc.fileName || "Document");
          }}
          onAnalyze={handleAnalyzeDocument}
          matterTitle={previewDocument?.matterId ? getMatterTitle(previewDocument.matterId) : undefined}
          clientName={previewDocument?.clientId ? getClientName(previewDocument.clientId) : undefined}
        />
      </Suspense>
    </LegalPageShell>
  );
};

export default DocumentsPage;
