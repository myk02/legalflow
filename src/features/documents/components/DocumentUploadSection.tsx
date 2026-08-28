/**
 * Document Upload Section - Smart document upload
 */

import { useState, useRef } from "react";
import { useMutation, useAction } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Upload, X, Sparkles, CheckCircle2, Loader2, FileUp, Info } from "lucide-react";
import { Doc, Id } from "@convex/_generated/dataModel";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { extractDocumentText } from "@/lib/documentTextExtractor";
import { useUser } from "@clerk/clerk-react";

interface UploadingFile {
  id: string;
  file: File;
  matterId?: Id<"matters">;
  clientId?: Id<"clients">;
  tags: string[];
  status: "pending" | "uploading" | "uploaded" | "error";
  analyzing: boolean;
  analyzed: boolean;
  analysis?: AnalysisSummary | null;
}

interface AnalysisSummary {
  documentType: string;
  partiesCount: number;
  deadlinesCount: number;
  riskScore: number;
}

interface DocumentUploadSectionProps {
  matters?: Doc<"matters">[];
  clients?: Doc<"clients">[];
  onUploadComplete?: () => void;
}

export const DocumentUploadSection = ({
  matters,
  clients,
  onUploadComplete,
}: DocumentUploadSectionProps) => {
  const { toast } = useToast();
  const { user } = useUser();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [autoAnalyze, setAutoAnalyze] = useState(true);

  const generateUploadUrl = useMutation(api.documents.generateUploadUrl);
  const createDocument = useMutation(api.documents.create);
  const analyzeDocument = useAction(api.documentAnalysis.analyzeDocument);

  const getFileIcon = (fileType: string) => {
    if (fileType.includes("pdf")) return "\uD83D\uDCC4";
    if (fileType.includes("word") || fileType.includes("document")) return "\uD83D\uDCDD";
    if (fileType.includes("excel") || fileType.includes("sheet")) return "\uD83D\uDCCA";
    if (fileType.includes("image")) return "\uD83D\uDDBC\uFE0F";
    return "\uD83D\uDCCC";
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const files = Array.from(e.dataTransfer.files);
    handleFiles(files);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      handleFiles(files);
    }
  };

  const handleFiles = (files: File[]) => {
    const validTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "image/jpeg",
      "image/png",
      "image/gif",
      "text/plain",
    ];

    const newFiles: UploadingFile[] = files
      .filter((file) => {
        if (!validTypes.includes(file.type)) {
          toast({
            title: "Invalid file type",
            description: `${file.name} is not a supported file type`,
            variant: "destructive",
          });
          return false;
        }
        if (file.size > 10 * 1024 * 1024) {
          toast({
            title: "File too large",
            description: `${file.name} exceeds 10MB limit`,
            variant: "destructive",
          });
          return false;
        }
        return true;
      })
      .map((file) => ({
        id: Math.random().toString(36).substr(2, 9),
        file,
        tags: [],
        status: "pending" as const,
        analyzing: false,
        analyzed: false,
      }));

    setUploadingFiles((prev) => [...prev, ...newFiles]);
  };

  const updateFileMetadata = (
    fileId: string,
    field: "matterId" | "clientId" | "tags",
    value: unknown
  ) => {
    setUploadingFiles((prev) =>
      prev.map((f) => (f.id === fileId ? { ...f, [field]: value } : f))
    );
  };

  const handleSaveDocument = async (uploadFile: UploadingFile) => {
    setUploadingFiles((prev) =>
      prev.map((f) => (f.id === uploadFile.id ? { ...f, status: "uploading" as const } : f))
    );

    try {
      const uploadUrl = await generateUploadUrl();

      const result = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": uploadFile.file.type },
        body: uploadFile.file,
      });

      if (!result.ok) throw new Error("Upload failed");

      const { storageId } = await result.json();

      const docId = await createDocument({
        fileName: uploadFile.file.name,
        fileType: uploadFile.file.type,
        matterId: uploadFile.matterId,
        clientId: uploadFile.clientId,
        uploadedBy: user?.fullName || user?.emailAddresses?.[0]?.emailAddress || "Unknown User",
        tags: uploadFile.tags,
        storageId: storageId,
        storageUrl: storageId,
      });

      setUploadingFiles((prev) =>
        prev.map((f) => (f.id === uploadFile.id ? { ...f, status: "uploaded" as const } : f))
      );

      if (autoAnalyze) {
        setUploadingFiles((prev) =>
          prev.map((f) => (f.id === uploadFile.id ? { ...f, analyzing: true } : f))
        );

        try {
          const extractedText = await extractDocumentText(uploadFile.file);

          if (!extractedText) {
            throw new Error("Could not extract text from this file type. Try uploading a PDF, Word document, or text file.");
          }

          const result = await analyzeDocument({
            documentId: docId,
            documentText: extractedText,
            documentName: uploadFile.file.name,
          });

          setUploadingFiles((prev) =>
            prev.map((f) =>
              f.id === uploadFile.id
                ? {
                    ...f,
                    analyzing: false,
                    analyzed: true,
                    analysis: {
                      documentType: result?.documentType || "document",
                      partiesCount: Array.isArray(result?.parties) ? result.parties.length : 0,
                      deadlinesCount: Array.isArray(result?.dates?.deadlines) ? result.dates.deadlines.length : 0,
                      riskScore: typeof result?.overallRiskScore === "number" ? result.overallRiskScore : 5,
                    },
                  }
                : f
            )
          );
        } catch (error) {
          console.error("Analysis error:", error);
          setUploadingFiles((prev) =>
            prev.map((f) => (f.id === uploadFile.id ? { ...f, analyzing: false } : f))
          );
          toast({
            title: "Analysis skipped",
            description: error instanceof Error ? error.message : "Failed to analyze document",
            variant: "default",
          });
        }
      }

      toast({
        title: "Document saved",
        description: autoAnalyze
          ? `${uploadFile.file.name} uploaded and analyzed`
          : `${uploadFile.file.name} uploaded successfully`,
      });

      setTimeout(() => {
        setUploadingFiles((prev) => prev.filter((f) => f.id !== uploadFile.id));
        onUploadComplete?.();
      }, 3000);
    } catch (error) {
      console.error("Upload error:", error);
      setUploadingFiles((prev) =>
        prev.map((f) => (f.id === uploadFile.id ? { ...f, status: "error" as const } : f))
      );
      toast({
        title: "Upload failed",
        description: "Failed to save document",
        variant: "destructive",
      });
    }
  };

  const removeUploadingFile = (fileId: string) => {
    setUploadingFiles((prev) => prev.filter((f) => f.id !== fileId));
  };

  const handleUploadAll = async () => {
    const pending = uploadingFiles.filter((f) => f.status === "pending");
    for (const f of pending) {
      await handleSaveDocument(f);
    }
  };

  const riskChip = (score: number) => {
    if (score >= 7) return { label: "High risk", bg: "rgba(239, 68, 68, 0.12)", color: "var(--color-danger)" };
    if (score >= 4) return { label: "Medium risk", bg: "rgba(245, 158, 11, 0.12)", color: "#d97706" };
    return { label: "Low risk", bg: "rgba(16, 185, 129, 0.12)", color: "var(--color-success)" };
  };

  const hasUploadingFiles = uploadingFiles.some((f) => f.status === "uploading");
  const pendingCount = uploadingFiles.filter((f) => f.status === "pending").length;

  return (
    <div className="space-y-3 max-w-4xl mx-auto">
      <div className="legal-panel legal-panel--static border-0 shadow-none overflow-hidden">
        <div className="p-0">
          <div
            className={cn(
              "relative rounded-lg p-8 sm:p-12 text-center transition-colors cursor-pointer border-2 border-dashed",
              dragActive ? "border-[var(--color-accent)]" : "hover:bg-muted/50"
            )}
            style={{ borderColor: dragActive ? undefined : "var(--color-border)", background: dragActive ? "rgba(184, 149, 42, 0.05)" : undefined }}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="relative z-10 flex flex-col items-center gap-3 sm:gap-3">
              <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-xl sm:rounded-2xl flex items-center justify-center" style={{ background: "rgba(184, 149, 42, 0.1)" }}>
                <FileUp className="h-6 w-6 sm:h-8 sm:w-8" style={{ color: "var(--color-accent)" }} />
              </div>

              <div className="space-y-3 sm:space-y-3">
                <h2 className="legal-page-title text-xl sm:text-2xl">
                  {dragActive ? "Drop files here" : "Upload documents"}
                </h2>
                <p className="max-w-xs mx-auto text-xs sm:text-sm font-medium px-4" style={{ color: "var(--color-text-secondary)" }}>
                  Drag and drop files here, or browse to select them.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-3">
                <Button
                  variant="outline"
                  size="lg"
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="legal-btn-outline"
                >
                  Browse files
                </Button>

                <div className="h-10 sm:h-12 px-3 sm:px-4 rounded-xl flex items-center gap-3 sm:gap-3" style={{ background: "var(--color-bg)", border: "1px solid var(--color-border)" }}>
                  <Label htmlFor="auto-analyze" className="text-[9px] sm:text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--color-text-secondary)" }}>Analyze on upload</Label>
                  <Switch
                    id="auto-analyze"
                    checked={autoAnalyze}
                    onCheckedChange={setAutoAnalyze}
                    className="scale-75"
                  />
                  <Sparkles className={cn("h-4 w-4", autoAnalyze ? "text-accent animate-pulse" : "")} style={!autoAnalyze ? { color: "var(--color-text-secondary)" } : {}} />
                </div>
              </div>

              <div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-[0.2em] mt-4" style={{ color: "var(--color-text-secondary)", opacity: 0.4 }}>
                <Info className="h-3 w-3" />
                Max file size 10MB
              </div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.txt"
              onChange={handleFileInput}
              className="hidden"
            />
          </div>
        </div>
      </div>

      {uploadingFiles.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-2">
            <h3 className="text-lg font-semibold tracking-tight" style={{ color: "var(--color-text-primary)" }}>Pending uploads</h3>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="rounded-full px-2 text-[10px]" style={{ borderColor: "var(--color-border)", color: "var(--color-text-secondary)" }}>{uploadingFiles.length} item{uploadingFiles.length !== 1 ? 's' : ''}</Badge>
              {pendingCount > 1 && (
                <Button
                  size="sm"
                  onClick={handleUploadAll}
                  disabled={hasUploadingFiles}
                  className="h-8 rounded-lg text-[11px] font-bold text-white border-0"
                  style={{ background: "linear-gradient(135deg, var(--color-accent), #d4af37)" }}
                >
                  <Sparkles className="h-3 w-3 mr-1.5" />
                  Upload &amp; analyze all ({pendingCount})
                </Button>
              )}
            </div>
          </div>

          <div className="grid gap-3">
            {uploadingFiles.map((uploadFile) => (
              <div key={uploadFile.id}>
                <div
                  className={cn(
                    "legal-panel legal-panel--static border-0 shadow-none relative overflow-hidden p-3",
                    uploadFile.status === "uploaded" && "bg-green-500/5"
                  )}
                  style={uploadFile.status === "uploaded" ? { borderColor: "var(--color-success)", borderWidth: "1px" } : uploadFile.status === "error" ? { borderColor: "var(--color-danger)", borderWidth: "1px" } : {}}
                >
                  <div className="flex flex-col md:flex-row gap-3">
                    <div className="flex items-start gap-3 flex-1">
                      <div className="h-12 w-12 rounded-xl flex items-center justify-center text-2xl" style={{ background: "var(--color-bg)", border: "1px solid var(--color-border)" }}>
                        {getFileIcon(uploadFile.file.type)}
                      </div>
                      <div className="space-y-0.5 min-w-0">
                        <p className="font-bold text-base leading-tight truncate" style={{ color: "var(--color-text-primary)" }}>{uploadFile.file.name}</p>
                        <p className="text-[9px] font-bold uppercase tracking-widest" style={{ color: "var(--color-text-secondary)", opacity: 0.4 }}>
                          {(uploadFile.file.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center md:items-start gap-3">
                      {uploadFile.status === "pending" && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded-lg"
                          style={{ color: "var(--color-danger)" }}
                          onClick={() => removeUploadingFile(uploadFile.id)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                      {uploadFile.status === "uploading" && (
                        <div className="flex items-center gap-1.5 font-bold uppercase text-[9px] tracking-widest px-2.5 py-1 rounded-full" style={{ color: "var(--color-accent)", background: "rgba(184, 149, 42, 0.1)" }}>
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Uploading
                        </div>
                      )}
                      {uploadFile.status === "uploaded" && (
                        <div className="flex items-center gap-1.5 font-bold uppercase text-[9px] tracking-widest px-2.5 py-1 rounded-full" style={{ color: "var(--color-success)", background: "rgba(16, 185, 129, 0.1)" }}>
                          <CheckCircle2 className="h-3 w-3" />
                          Uploaded
                        </div>
                      )}
                      {uploadFile.status === "error" && (
                        <div className="flex items-center gap-1.5 font-bold uppercase text-[9px] tracking-widest px-2.5 py-1 rounded-full" style={{ color: "var(--color-danger)", background: "rgba(239, 68, 68, 0.1)" }}>
                          <X className="h-3 w-3" />
                          Failed
                        </div>
                      )}
                    </div>
                  </div>

                  {uploadFile.status === "pending" && (
                    <div className="mt-6 pt-6 space-y-3" style={{ borderTop: "1px solid var(--color-border)" }}>
                      <div className="grid gap-3 md:grid-cols-3">
                        <div className="space-y-1.5">
                          <Label className="text-[9px] font-bold uppercase tracking-widest ml-1" style={{ color: "var(--color-text-secondary)", opacity: 0.4 }}>Matter</Label>
                          <Select
                            onValueChange={(value) =>
                              updateFileMetadata(uploadFile.id, "matterId", value === "none" ? undefined : (value as Id<"matters">))
                            }
                          >
                            <SelectTrigger className="h-10 rounded-lg text-xs" style={{ background: "var(--color-bg)" }}>
                              <SelectValue placeholder="Associate matter" />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl">
                              <SelectItem value="none">Unassigned</SelectItem>
                              {matters?.map((matter) => (
                                <SelectItem key={matter._id} value={matter._id}>{matter.title}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-[9px] font-bold uppercase tracking-widest ml-1" style={{ color: "var(--color-text-secondary)", opacity: 0.4 }}>Client</Label>
                          <Select
                            onValueChange={(value) =>
                              updateFileMetadata(uploadFile.id, "clientId", value === "none" ? undefined : (value as Id<"clients">))
                            }
                          >
                            <SelectTrigger className="h-10 rounded-lg text-xs" style={{ background: "var(--color-bg)" }}>
                              <SelectValue placeholder="Select client" />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl">
                              <SelectItem value="none">Unassigned</SelectItem>
                              {clients?.map((client) => (
                                <SelectItem key={client._id} value={client._id}>{client.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-[9px] font-bold uppercase tracking-widest ml-1" style={{ color: "var(--color-text-secondary)", opacity: 0.4 }}>Tags</Label>
                          <Input
                            placeholder="e.g. Contract, Final"
                            className="h-10 rounded-lg text-xs"
                            style={{ background: "var(--color-bg)" }}
                            onChange={(e) => {
                              const tags = e.target.value.split(",").map((t) => t.trim()).filter(Boolean);
                              updateFileMetadata(uploadFile.id, "tags", tags);
                            }}
                          />
                        </div>

                        <Button
                          onClick={() => handleSaveDocument(uploadFile)}
                          className="md:col-span-3 h-12 legal-btn-primary border-0"
                          size="lg"
                          disabled={hasUploadingFiles}
                        >
                          <Upload className="h-4 w-4 mr-2" />
                          Upload document
                        </Button>
                      </div>
                    </div>
                  )}

                  {uploadFile.status === "uploading" && (
                    <div className="mt-6 pt-6 flex flex-col items-center gap-3 py-2" style={{ borderTop: "1px solid var(--color-border)" }}>
                      <div className="flex items-center gap-3 font-bold uppercase text-[9px] tracking-widest" style={{ color: "var(--color-accent)" }}>
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Uploading...
                      </div>
                    </div>
                  )}

                  {(uploadFile.status === "uploaded" || uploadFile.status === "error") && (
                    <div className="mt-6 pt-6 space-y-3" style={{ borderTop: "1px solid var(--color-border)" }}>
                      {uploadFile.analyzing ? (
                        <div className="flex flex-col items-center gap-2">
                          <div className="flex items-center gap-3 font-bold uppercase text-[9px] tracking-widest" style={{ color: "var(--color-accent)" }}>
                            <Loader2 className="h-3 w-3 animate-spin" />
                            AI analyzing — extracting parties, deadlines, risks &amp; compliance…
                          </div>
                        </div>
                      ) : uploadFile.analysis ? (
                        <>
                          <div className="flex items-center gap-3 font-bold uppercase text-[9px] tracking-widest" style={{ color: "var(--color-success)" }}>
                            <CheckCircle2 className="h-3 w-3" />
                            Analysis complete — open the document to see full insights
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: "rgba(99, 102, 241, 0.12)", color: "#6366f1" }}>
                              {uploadFile.analysis.documentType}
                            </span>
                            {(() => {
                              const r = riskChip(uploadFile.analysis.riskScore);
                              return (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: r.bg, color: r.color }}>
                                  {r.label} · {uploadFile.analysis.riskScore}/10
                                </span>
                              );
                            })()}
                            {uploadFile.analysis.deadlinesCount > 0 && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: "rgba(245, 158, 11, 0.12)", color: "#d97706" }}>
                                {uploadFile.analysis.deadlinesCount} deadline{uploadFile.analysis.deadlinesCount === 1 ? "" : "s"} found
                              </span>
                            )}
                            {uploadFile.analysis.partiesCount > 0 && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: "rgba(16, 185, 129, 0.12)", color: "var(--color-success)" }}>
                                {uploadFile.analysis.partiesCount} part{uploadFile.analysis.partiesCount === 1 ? "y" : "ies"}
                              </span>
                            )}
                          </div>
                        </>
                      ) : uploadFile.status === "error" ? (
                        <div className="flex items-center gap-3 font-bold uppercase text-[9px] tracking-widest" style={{ color: "var(--color-danger)" }}>
                          <X className="h-3 w-3" />
                          Upload failed
                        </div>
                      ) : (
                        <div className="flex items-center gap-3 font-bold uppercase text-[9px] tracking-widest" style={{ color: "var(--color-success)" }}>
                          <CheckCircle2 className="h-3 w-3" />
                          Upload complete
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
