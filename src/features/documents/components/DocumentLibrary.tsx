import { useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Brain,
  Briefcase,
  Calendar,
  Download,
  Eye,
  File,
  FileImage,
  FileSpreadsheet,
  FileText,
  Search,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { format } from "date-fns";
import { Doc, Id } from "@convex/_generated/dataModel";
import { cn } from "@/lib/utils";

interface DocumentLibraryProps {
  documents?: Doc<"documents">[];
  matters?: Doc<"matters">[];
  clients?: Doc<"clients">[];
  onPreview: (doc: Doc<"documents">) => void;
  onDelete: (docId: Id<"documents">, fileName: string) => void;
  onAnalyze: (docId: Id<"documents">) => void;
  onUploadClick?: () => void;
  onToggleFavorite?: (docId: Id<"documents">) => void;
  getMatterTitle: (matterId: string) => string;
  getClientName: (clientId: string) => string;
  reviewFilter: ReviewFilter;
  onReviewFilterChange: (filter: ReviewFilter) => void;
}

export type ReviewFilter = "all" | "unassigned" | "analyzed" | "favorites";

const FILE_TYPES = [
  { value: "all", label: "All types" },
  { value: "pdf", label: "PDF" },
  { value: "word", label: "Word" },
  { value: "excel", label: "Excel" },
  { value: "image", label: "Image" },
];

const REVIEW_FILTERS: { value: ReviewFilter; label: string }[] = [
  { value: "all", label: "All files" },
  { value: "unassigned", label: "Needs matter" },
  { value: "analyzed", label: "Analyzed" },
  { value: "favorites", label: "Favorites" },
];

const getFileTypeLabel = (fileType = "") => {
  if (fileType.includes("pdf")) return "PDF";
  if (fileType.includes("word") || fileType.includes("document")) return "Word";
  if (fileType.includes("excel") || fileType.includes("sheet")) return "Excel";
  if (fileType.includes("image")) return "Image";
  if (fileType.includes("text")) return "Text";
  return "File";
};

const FileTypeIcon = ({ fileType }: { fileType?: string }) => {
  if (fileType?.includes("image")) return <FileImage className="h-5 w-5" />;
  if (fileType?.includes("excel") || fileType?.includes("sheet")) return <FileSpreadsheet className="h-5 w-5" />;
  if (fileType?.includes("pdf") || fileType?.includes("word") || fileType?.includes("document")) {
    return <FileText className="h-5 w-5" />;
  }
  return <File className="h-5 w-5" />;
};

export const DocumentLibrary = ({
  documents,
  matters,
  clients,
  onPreview,
  onDelete,
  onAnalyze,
  onUploadClick,
  onToggleFavorite,
  getMatterTitle,
  getClientName,
  reviewFilter,
  onReviewFilterChange,
}: DocumentLibraryProps) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterMatter, setFilterMatter] = useState("all");
  const [filterType, setFilterType] = useState("all");
  const [sortBy, setSortBy] = useState("date-desc");
  const [visibleCount, setVisibleCount] = useState(50);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const filteredDocuments = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return (documents ?? [])
      .filter((doc) => {
        if (doc.isFolder) return false;

        const fileName = doc.fileName ?? "Untitled document";
        const fileType = doc.fileType ?? "";
        const matterTitle = doc.matterId ? getMatterTitle(doc.matterId).toLowerCase() : "";
        const clientName = doc.clientId ? getClientName(doc.clientId).toLowerCase() : "";
        const tags = doc.tags ?? [];

        const matchesSearch =
          !normalizedSearch ||
          fileName.toLowerCase().includes(normalizedSearch) ||
          matterTitle.includes(normalizedSearch) ||
          clientName.includes(normalizedSearch) ||
          tags.some((tag) => tag.toLowerCase().includes(normalizedSearch));

        const matchesMatter = filterMatter === "all" || doc.matterId === filterMatter;
        const matchesType =
          filterType === "all" ||
          (filterType === "pdf" && fileType.includes("pdf")) ||
          (filterType === "word" && (fileType.includes("word") || fileType.includes("document"))) ||
          (filterType === "excel" && (fileType.includes("excel") || fileType.includes("sheet"))) ||
          (filterType === "image" && fileType.includes("image"));
        const matchesReview =
          reviewFilter === "all" ||
          (reviewFilter === "unassigned" && !doc.matterId) ||
          (reviewFilter === "analyzed" && tags.includes("analyzed")) ||
          (reviewFilter === "favorites" && Boolean(doc.isFavorite));

        return matchesSearch && matchesMatter && matchesType && matchesReview;
      })
      .sort((a, b) => {
        const aName = a.fileName ?? "";
        const bName = b.fileName ?? "";

        switch (sortBy) {
          case "date-asc":
            return a.uploadDate - b.uploadDate;
          case "name-asc":
            return aName.localeCompare(bName);
          case "name-desc":
            return bName.localeCompare(aName);
          default:
            return b.uploadDate - a.uploadDate;
        }
      });
  }, [documents, filterMatter, filterType, getClientName, getMatterTitle, reviewFilter, searchTerm, sortBy]);

  const documentsToRender = useMemo(
    () => filteredDocuments.slice(0, visibleCount),
    [filteredDocuments, visibleCount]
  );

  useEffect(() => {
    setVisibleCount(50);
  }, [searchTerm, filterMatter, filterType, reviewFilter, sortBy]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisibleCount((prev) => Math.min(prev + 50, filteredDocuments.length));
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(node);
    return () => observer.unobserve(node);
  }, [filteredDocuments.length]);

  const handleDownload = (doc: Doc<"documents">, event: React.MouseEvent) => {
    event.stopPropagation();
    if (!doc.storageUrl) return;

    const link = document.createElement("a");
    link.href = doc.storageUrl;
    link.download = doc.fileName || "document";
    link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resetFilters = () => {
    setSearchTerm("");
    setFilterMatter("all");
    setFilterType("all");
    onReviewFilterChange("all");
    setSortBy("date-desc");
  };

  const documentCount = documents?.filter((doc) => !doc.isFolder).length ?? 0;

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 gap-2 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: "var(--color-text-secondary)" }} />
          <Input
            placeholder="Search documents, matters, clients, or tags"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            className="pl-9"
          />
        </div>
        <div className="md:col-span-2">
          <Select value={filterMatter} onValueChange={setFilterMatter}>
            <SelectTrigger>
              <SelectValue placeholder="Matter" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All matters</SelectItem>
              {matters?.map((matter) => (
                <SelectItem key={matter._id} value={matter._id}>
                  {matter.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="md:col-span-2">
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger>
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              {FILE_TYPES.map((type) => (
                <SelectItem key={type.value} value={type.value}>
                  {type.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="md:col-span-2">
          <Select value={reviewFilter} onValueChange={(value) => onReviewFilterChange(value as ReviewFilter)}>
            <SelectTrigger>
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              {REVIEW_FILTERS.map((filter) => (
                <SelectItem key={filter.value} value={filter.value}>
                  {filter.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="md:col-span-1">
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger>
              <SelectValue placeholder="Sort" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="date-desc">Newest</SelectItem>
              <SelectItem value="date-asc">Oldest</SelectItem>
              <SelectItem value="name-asc">A-Z</SelectItem>
              <SelectItem value="name-desc">Z-A</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {!documents ? (
        <div className="flex justify-center py-4">
          <FileText className="h-6 w-6 animate-pulse" style={{ color: "var(--color-accent)" }} />
        </div>
      ) : documentCount === 0 ? (
        <div className="rounded-lg p-10 text-center" style={{ border: "1px dashed var(--color-border)" }}>
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-lg" style={{ background: "rgba(184, 149, 42, 0.1)" }}>
            <FileText className="h-7 w-7" style={{ color: "var(--color-accent)" }} />
          </div>
          <h3 className="mb-2 text-lg font-semibold" style={{ color: "var(--color-text-primary)" }}>No documents yet</h3>
          <p className="mx-auto mb-6 max-w-sm text-sm" style={{ color: "var(--color-text-secondary)" }}>
            Upload the first matter file to start building the library.
          </p>
          <Button className="legal-btn-primary border-0" onClick={onUploadClick}>
            <Upload className="h-4 w-4 mr-2" />
            Upload document
          </Button>
        </div>
      ) : filteredDocuments.length === 0 ? (
        <div className="rounded-lg p-10 text-center" style={{ border: "1px dashed var(--color-border)" }}>
          <Search className="mx-auto mb-4 h-8 w-8" style={{ color: "var(--color-text-secondary)", opacity: 0.4 }} />
          <p className="mb-5 text-sm font-medium" style={{ color: "var(--color-text-secondary)" }}>No matching documents</p>
          <Button variant="outline" className="legal-btn-outline" onClick={resetFilters}>
            Reset filters
          </Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg" style={{ border: "1px solid var(--color-border)" }}>
          <div className="hidden grid-cols-[minmax(0,1.7fr)_minmax(10rem,1fr)_8rem_7rem_10rem] gap-2 px-4 py-3 text-[10px] font-bold uppercase tracking-widest md:grid" style={{ background: "var(--color-bg)", color: "var(--color-text-secondary)" }}>
            <span>Document</span>
            <span>Matter</span>
            <span>Type</span>
            <span>Version</span>
            <span className="text-right">Actions</span>
          </div>

          <div className="divide-y" style={{ borderColor: "var(--color-border)" }}>
            {documentsToRender.map((doc) => {
              const fileName = doc.fileName || "Untitled document";
              const tags = doc.tags ?? [];
              const isAnalyzed = tags.includes("analyzed");

              return (
                <div
                  key={doc._id}
                  className="grid w-full gap-2 px-4 py-4 text-left transition-colors hover:bg-muted/40 md:grid-cols-[minmax(0,1.7fr)_minmax(10rem,1fr)_8rem_7rem_10rem] md:items-center"
                >
                  <div className="flex min-w-0 items-start gap-2">
                    <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg" style={{ background: "var(--color-bg)", border: "1px solid var(--color-border)", color: "var(--color-accent)" }}>
                      <FileTypeIcon fileType={doc.fileType} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>
                        {fileName}
                      </span>
                      <span className="mt-1 flex flex-wrap items-center gap-2 text-xs" style={{ color: "var(--color-text-secondary)" }}>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {format(new Date(doc.uploadDate), "MMM d, yyyy")}
                        </span>
                        {doc.clientId && <span className="truncate">{getClientName(doc.clientId)}</span>}
                        {isAnalyzed && (
                          <Badge variant="outline" className="h-5 px-1.5 text-[10px]">
                            Analyzed
                          </Badge>
                        )}
                      </span>
                    </span>
                  </div>

                  <div className="min-w-0 text-sm">
                    {doc.matterId ? (
                      <span className="inline-flex max-w-full items-center gap-1.5 truncate font-medium" style={{ color: "var(--color-text-primary)" }}>
                        <Briefcase className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--color-accent)" }} />
                        <span className="truncate">{getMatterTitle(doc.matterId)}</span>
                      </span>
                    ) : (
                      <Badge variant="outline" className="h-6 text-[10px]">
                        Needs matter
                      </Badge>
                    )}
                  </div>

                  <div className="text-xs font-medium" style={{ color: "var(--color-text-secondary)" }}>
                    {getFileTypeLabel(doc.fileType)}
                  </div>

                  <div className="text-xs font-medium" style={{ color: "var(--color-text-secondary)" }}>
                    v{doc.version}
                  </div>

                  <div className="flex items-center justify-start gap-1 md:justify-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-lg"
                      title={doc.isFavorite ? "Remove favorite" : "Favorite"}
                      onClick={() => onToggleFavorite?.(doc._id)}
                    >
                      <Star className={cn("h-4 w-4", doc.isFavorite && "fill-[var(--color-accent)]")} style={{ color: doc.isFavorite ? "var(--color-accent)" : undefined }} />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-lg"
                      title="Preview"
                      onClick={() => onPreview(doc)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-lg"
                      title="Download"
                      onClick={(event) => handleDownload(doc, event)}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-lg"
                      title="Analyze"
                      onClick={() => onAnalyze(doc._id)}
                    >
                      <Brain className="h-4 w-4" style={{ color: "#7c3aed" }} />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-lg"
                      title="Delete"
                      onClick={() => onDelete(doc._id, fileName)}
                    >
                      <Trash2 className="h-4 w-4" style={{ color: "var(--color-danger)" }} />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {visibleCount < filteredDocuments.length && <div ref={sentinelRef} className="h-8" />}
    </div>
  );
};
