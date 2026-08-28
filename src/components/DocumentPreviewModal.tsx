/**
 * Document Preview Modal
 * Displays document preview with metadata and AI analysis
 */

import { useState, useRef, lazy, Suspense } from "react";
import { useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { Doc, Id } from "@convex/_generated/dataModel";
import { DocumentMetadataViewer } from "../features/documents/DocumentIntelligence";
import { format } from "date-fns";
import {
  Eye,
  Download,
  Share2,
  Trash2,
  ExternalLink,
  Brain,
  FileText,
  History,
  Loader2,
} from "lucide-react";
import { AIFeatureGuard } from "@/components/AIFeatureGuard";

interface DocumentPreviewModalProps {
  document: Doc<"documents"> | null;
  open: boolean;
  onClose: () => void;
  onDelete?: (docId: Id<"documents">) => void;
  onAnalyze?: (docId: Id<"documents">) => void;
  matterTitle?: string;
  clientName?: string;
}

const VersionHistory = lazy(() =>
  import("@/features/documents/components/VersionHistory").then((m) => ({ default: m.VersionHistory }))
);

export const DocumentPreviewModal = ({
  document,
  open,
  onClose,
  onDelete,
  onAnalyze,
  matterTitle,
  clientName,
}: DocumentPreviewModalProps) => {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("preview");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [changeNotes, setChangeNotes] = useState("");
  const [uploadingVersion, setUploadingVersion] = useState(false);

  const generateUploadUrl = useMutation(api.upload.generateUploadUrl);
  const createVersion = useMutation(api.documentVersions.createVersion);

  if (!document) return null;

  const handleVersionFilePicked = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (file) setPendingFile(file);
    event.target.value = "";
  };

  const handleUploadNewVersion = async () => {
    if (!pendingFile) return;
    setUploadingVersion(true);
    try {
      const postUrl = await generateUploadUrl();
      const res = await fetch(postUrl, {
        method: "POST",
        headers: { "Content-Type": pendingFile.type || "application/octet-stream" },
        body: pendingFile,
      });
      if (!res.ok) throw new Error(`Upload failed (${res.status})`);
      const { storageId } = (await res.json()) as { storageId: string };

      await createVersion({
        documentId: document._id,
        storageId,
        fileSize: pendingFile.size,
        changeNotes: changeNotes.trim() || undefined,
      });

      toast({
        title: "New version uploaded",
        description: `${pendingFile.name} saved as v${document.version + 1}`,
      });
      setPendingFile(null);
      setChangeNotes("");
    } catch (error) {
      console.error("Failed to upload new version:", error);
      toast({
        title: "Failed to upload version",
        description: error instanceof Error ? error.message : undefined,
        variant: "destructive",
      });
    } finally {
      setUploadingVersion(false);
    }
  };

  const handleDownload = () => {
    if (document.storageUrl) {
      // Create a temporary link and trigger download
      const link = window.document.createElement('a');
      link.href = document.storageUrl;
      link.download = document.fileName;
      link.click();
      toast({ title: "Download started", description: document.fileName });
    } else {
      toast({ title: "Error", description: "File URL not available", variant: "destructive" });
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(document.storageUrl);
      toast({ title: "Link copied", description: "Document link copied to clipboard" });
    } catch (error) {
      toast({ title: "Failed to copy link", variant: "destructive" });
    }
  };

  const handleDelete = () => {
    if (window.confirm(`Delete "${document.fileName}"? This cannot be undone.`)) {
      onDelete?.(document._id);
      onClose();
    }
  };

  const getFileIcon = (fileType: string) => {
    if (fileType.includes("pdf")) return "??";
    if (fileType.includes("word") || fileType.includes("document")) return "??";
    if (fileType.includes("excel") || fileType.includes("sheet")) return "??";
    if (fileType.includes("image")) return "???";
    return "??";
  };

  const isPDF = document.fileType.includes("pdf");
  const isImage = document.fileType.includes("image");

  return (
    <Dialog open={open} onOpenChange={(value) => !value && onClose()}>
      <DialogContent className="max-w-5xl max-h-[90vh]">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-3xl">{getFileIcon(document.fileType)}</span>
              <div>
                <DialogTitle className="text-xl">{document.fileName}</DialogTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  Uploaded {format(new Date(document.uploadDate), "MMM d, yyyy")} by {document.uploadedBy}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {onAnalyze && (
                <AIFeatureGuard showWarning={false}>
                  <Button size="sm" variant="outline" onClick={() => onAnalyze(document._id)}>
                    <Brain className="h-4 w-4 mr-2" />
                    Analyze
                  </Button>
                </AIFeatureGuard>
              )}
              <Button size="sm" variant="outline" onClick={handleDownload}>
                <Download className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="outline" onClick={handleShare}>
                <Share2 className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="outline" onClick={handleDelete}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-2">
          {/* Document Metadata */}
          <div className="flex flex-wrap gap-2">
            {matterTitle && (
              <Badge variant="outline" className="flex items-center gap-1">
                <FileText className="h-3 w-3" />
                {matterTitle}
              </Badge>
            )}
            {clientName && (
              <Badge variant="outline" className="flex items-center gap-1">
                <FileText className="h-3 w-3" />
                {clientName}
              </Badge>
            )}
            {document.tags.map((tag) => (
              <Badge key={tag} variant="secondary">
                {tag}
              </Badge>
            ))}
            <Badge variant="outline">v{document.version}</Badge>
          </div>

          {/* Tabbed Content */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="preview">
                <Eye className="h-4 w-4 mr-2" />
                Preview
              </TabsTrigger>
              <TabsTrigger value="analysis">
                <Brain className="h-4 w-4 mr-2" />
                AI Analysis
              </TabsTrigger>
              <TabsTrigger value="versions">
                <FileText className="h-4 w-4 mr-2" />
                Versions
              </TabsTrigger>
              <TabsTrigger value="details">
                <FileText className="h-4 w-4 mr-2" />
                Details
              </TabsTrigger>
            </TabsList>

            <TabsContent value="preview" className="mt-4">
              <ScrollArea className="h-[500px] border rounded-lg">
                <div className="p-6">
                  {isPDF ? (
                    <div className="w-full h-full">
                      <iframe
                        src={document.storageUrl}
                        className="w-full h-[450px] rounded-lg border"
                        title={document.fileName}
                      />
                      <div className="mt-2 text-center">
                        <Button variant="outline" onClick={handleDownload} size="sm">
                          <Download className="h-4 w-4 mr-2" />
                          Download PDF
                        </Button>
                      </div>
                    </div>
                  ) : isImage ? (
                    <div className="flex items-center justify-center">
                      <img
                        src={document.storageUrl}
                        alt={document.fileName}
                        className="max-w-full h-auto rounded-lg"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          toast({
                            title: "Image load failed",
                            description: "Unable to display image preview",
                            variant: "destructive"
                          });
                        }}
                      />
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center space-y-2 py-12">
                      <FileText className="h-16 w-16 text-muted-foreground" />
                      <p className="text-center text-muted-foreground">
                        Preview not available for this file type
                        <br />
                        <Button variant="link" onClick={handleDownload} className="mt-2">
                          Download to view
                        </Button>
                      </p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="analysis" className="mt-4">
              <ScrollArea className="h-[500px]">
                <DocumentMetadataViewer
                  documentId={document._id}
                  onAnalyze={() => onAnalyze?.(document._id)}
                />
              </ScrollArea>
            </TabsContent>

            <TabsContent value="versions" className="mt-4">
              <div className="mb-3 rounded-lg border p-2">
                <p className="text-sm font-medium mb-2 flex items-center gap-1.5">
                  <History className="h-4 w-4" /> Upload a new version
                </p>
                {pendingFile ? (
                  <div className="flex flex-col sm:flex-row items-stretch gap-2">
                    <Input
                      value={changeNotes}
                      onChange={(e) => setChangeNotes(e.target.value)}
                      placeholder={`Change notes for ${pendingFile.name} (optional)`}
                      className="h-8 text-xs"
                    />
                    <div className="flex gap-2 shrink-0">
                      <Button
                        size="sm"
                        className="h-8 text-xs"
                        onClick={handleUploadNewVersion}
                        disabled={uploadingVersion}
                      >
                        {uploadingVersion && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
                        Save as v{document.version + 1}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs"
                        onClick={() => setPendingFile(null)}
                        disabled={uploadingVersion}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <input
                      ref={fileInputRef}
                      type="file"
                      className="hidden"
                      onChange={handleVersionFilePicked}
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Choose file…
                    </Button>
                    <span className="text-xs text-muted-foreground ml-2">
                      The current v{document.version} is kept in history automatically.
                    </span>
                  </>
                )}
              </div>
              <ScrollArea className="h-[420px]">
                <Suspense fallback={<div className="flex justify-center py-4">Loading versions...</div>}>
                  <VersionHistory documentId={document._id} />
                </Suspense>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="details" className="mt-4">
              <ScrollArea className="h-[500px]">
                <div className="space-y-2 p-2">
                  <div className="grid gap-2 md:grid-cols-2">
                    <div>
                      <p className="text-sm font-medium mb-1">File Name</p>
                      <p className="text-sm text-muted-foreground">{document.fileName}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium mb-1">File Type</p>
                      <p className="text-sm text-muted-foreground">{document.fileType}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium mb-1">Upload Date</p>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(document.uploadDate), "MMMM d, yyyy 'at' h:mm a")}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium mb-1">Uploaded By</p>
                      <p className="text-sm text-muted-foreground">{document.uploadedBy}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium mb-1">Version</p>
                      <p className="text-sm text-muted-foreground">v{document.version}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium mb-1">Storage URL</p>
                      <a
                        href={document.storageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-primary hover:underline flex items-center gap-1"
                      >
                        View <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>

                  {document.matterId && (
                    <div>
                      <p className="text-sm font-medium mb-1">Linked Matter</p>
                      <Badge variant="outline">{matterTitle || document.matterId}</Badge>
                    </div>
                  )}

                  {document.clientId && (
                    <div>
                      <p className="text-sm font-medium mb-1">Linked Client</p>
                      <Badge variant="outline">{clientName || document.clientId}</Badge>
                    </div>
                  )}

                  {document.tags.length > 0 && (
                    <div>
                      <p className="text-sm font-medium mb-2">Tags</p>
                      <div className="flex flex-wrap gap-2">
                        {document.tags.map((tag) => (
                          <Badge key={tag} variant="secondary">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
};
