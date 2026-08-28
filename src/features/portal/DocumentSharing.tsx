import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import {
  FileText,
  Upload,
  Download,
  Eye,
  Search,
  FolderOpen,
  CheckCircle,
  Clock,
  Trash2,
} from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import LoadingSpinner from "@/components/LoadingSpinner";
import { Textarea } from "@/components/ui/textarea";

interface DocumentSharingProps {
  clientId: Id<"clients">;
  matterId?: Id<"matters">;
}

export default function DocumentSharing({ clientId, matterId }: DocumentSharingProps) {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [uploadCategory, setUploadCategory] = useState("");
  const [uploadDescription, setUploadDescription] = useState("");

  // Queries
  const portalData = useQuery(api.portalEnhanced.getEnhancedPortalData, { clientId });
  const sharedDocuments = portalData?.sharedDocuments || [];
  const documents = portalData?.documents || [];

  // Mutations
  const uploadDocument = useMutation(api.portalEnhanced.uploadClientDocument);
  const generateUploadUrl = useMutation(api.portalEnhanced.generatePortalUploadUrl);

  // Filter documents
  const filteredDocuments = documents.filter((doc) => {
    const matchesSearch = doc.fileName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || doc.tags.includes(selectedCategory);
    const matchesMatter = !matterId || doc.matterId === matterId;
    return matchesSearch && matchesCategory && matchesMatter;
  });

  // Separate shared vs uploaded
  const sharedDocs = filteredDocuments.filter((doc) =>
    sharedDocuments.some((sd) => sd.documentId === doc._id)
  );
  const uploadedDocs = filteredDocuments.filter(
    (doc) => !sharedDocuments.some((sd) => sd.documentId === doc._id)
  );

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setUploadFiles(Array.from(e.target.files));
    }
  };

  const handleUpload = async () => {
    if (uploadFiles.length === 0) {
      toast({
        title: "No files selected",
        description: "Please select files to upload.",
        variant: "destructive",
      });
      return;
    }

    try {
      for (const file of uploadFiles) {
        const uploadUrl = await generateUploadUrl();
        const response = await fetch(uploadUrl, {
          method: "POST",
          body: file,
        });
        if (!response.ok) throw new Error("Upload failed");
        const { storageId } = await response.json();

        await uploadDocument({
          clientId,
          matterId,
          fileName: file.name,
          fileType: file.type,
          storageId,
          description: uploadDescription,
          category: uploadCategory,
        });
      }

      setUploadDialogOpen(false);
      setUploadFiles([]);
      setUploadCategory("");
      setUploadDescription("");

      toast({
        title: "Upload successful",
        description: `${uploadFiles.length} file(s) uploaded successfully.`,
      });
    } catch (error) {
      toast({
        title: "Upload failed",
        description: "Failed to upload documents. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDownload = (doc: any) => {
    window.open(doc.storageUrl, "_blank");
  };

  const handlePreview = (doc: any) => {
    window.open(doc.storageUrl, "_blank");
  };

  if (!portalData) {
    return <LoadingSpinner />;
  }

  return (
    <div className="legal-page space-y-2">
      {/* Header with Search and Upload */}
      <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center justify-between">
        <div>
          <h2 className="legal-page-title text-xl">Documents</h2>
          <p className="legal-page-desc">View and manage your case documents</p>
        </div>
        <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
          <DialogTrigger asChild>
            <Button className="legal-btn-primary border-0">
              <Upload className="h-4 w-4 mr-2" />
              Upload Documents
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Upload Documents</DialogTitle>
              <DialogDescription>
                Upload documents for your attorney to review
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              {/* File Upload Area */}
              <div className="border-2 border-dashed rounded-lg p-8 text-center hover:border-primary transition-colors cursor-pointer">
                <input
                  type="file"
                  multiple
                  onChange={handleFileSelect}
                  className="hidden"
                  id="file-upload"
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                />
                <label htmlFor="file-upload" className="cursor-pointer">
                  <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="font-medium mb-2">
                    Drag files here or click to browse
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Accepted formats: PDF, DOC, DOCX, JPG, PNG
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Max file size: 25 MB per file
                  </p>
                </label>
              </div>

              {/* Selected Files */}
              {uploadFiles.length > 0 && (
                <div className="space-y-2">
                  <p className="font-medium">Files to Upload:</p>
                  {uploadFiles.map((file, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2 border rounded"
                    >
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        <span className="text-sm">{file.name}</span>
                        <span className="text-xs text-muted-foreground">
                          ({Math.round(file.size / 1024)} KB)
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setUploadFiles(uploadFiles.filter((_, i) => i !== idx))
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {/* Category Selection */}
              <div>
                <label className="text-sm font-medium">Category</label>
                <Select value={uploadCategory} onValueChange={setUploadCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="medical">Medical Records</SelectItem>
                    <SelectItem value="financial">Financial Documents</SelectItem>
                    <SelectItem value="evidence">Evidence</SelectItem>
                    <SelectItem value="correspondence">Correspondence</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Description */}
              <div>
                <label className="text-sm font-medium">
                  Description (Optional)
                </label>
                <Textarea
                  value={uploadDescription}
                  onChange={(e) => setUploadDescription(e.target.value)}
                  placeholder="Add any notes about these documents..."
                  rows={3}
                />
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setUploadDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button onClick={handleUpload} disabled={uploadFiles.length === 0}>
                  Upload {uploadFiles.length > 0 && `(${uploadFiles.length})`}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search documents..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <SelectValue placeholder="Filter by category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            <SelectItem value="medical">Medical Records</SelectItem>
            <SelectItem value="financial">Financial Documents</SelectItem>
            <SelectItem value="evidence">Evidence</SelectItem>
            <SelectItem value="correspondence">Correspondence</SelectItem>
            <SelectItem value="other">Other</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Shared Documents Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FolderOpen className="h-5 w-5" />
            Shared with You
          </CardTitle>
        </CardHeader>
        <CardContent>
          {sharedDocs.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">
              No shared documents yet
            </p>
          ) : (
            <div className="space-y-2">
              {sharedDocs.map((doc) => {
                const sharedInfo = sharedDocuments.find(
                  (sd) => sd.documentId === doc._id
                );
                return (
                  <div
                    key={doc._id}
                    className="flex items-center justify-between p-2 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <div className="h-10 w-10 bg-blue-100 dark:bg-blue-900 rounded flex items-center justify-center flex-shrink-0">
                        <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{doc.fileName}</p>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <span>
                            Shared {format(sharedInfo?.sharedAt || doc.uploadDate, "MMM d, yyyy")}
                          </span>
                          <span>
                            {doc.fileType}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePreview(doc)}
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        View
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownload(doc)}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Your Uploaded Documents Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Your Uploaded Documents
          </CardTitle>
        </CardHeader>
        <CardContent>
          {uploadedDocs.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">
              No uploaded documents yet
            </p>
          ) : (
            <div className="space-y-2">
              {uploadedDocs.map((doc) => (
                <div
                  key={doc._id}
                  className="flex items-center justify-between p-2 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <div className="h-10 w-10 bg-green-100 dark:bg-green-900 rounded flex items-center justify-center flex-shrink-0">
                      <FileText className="h-5 w-5 text-green-600 dark:text-green-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{doc.fileName}</p>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>
                          Uploaded {format(doc.uploadDate, "MMM d, yyyy")}
                        </span>
                        {doc.tags.length > 0 && (
                          <Badge variant="secondary">{doc.tags[0]}</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="gap-1">
                      <CheckCircle className="h-3 w-3" />
                      Received
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
