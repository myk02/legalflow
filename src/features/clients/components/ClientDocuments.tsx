import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileText, Download, Eye, Upload, Folder, File, Star } from "lucide-react";
import { format } from "date-fns";
import { Id } from "@convex/_generated/dataModel";

interface ClientDocumentsProps {
    clientId: Id<"clients">;
}

export const ClientDocuments = ({ clientId }: ClientDocumentsProps) => {
    const documents = useQuery(api.documents.list);
    const matters = useQuery(api.matters.getByClient, { clientId });

    // Filter documents for this client
    const clientDocuments = documents?.filter((doc) => doc.clientId === clientId) || [];

    // Group documents by matter
    const documentsByMatter = matters?.map((matter) => ({
        matter,
        documents: documents?.filter((doc) => doc.matterId === matter._id) || [],
    })) || [];

    const getFileIcon = (fileType: string) => {
        if (fileType.includes('pdf')) return <FileText className="h-4 w-4 text-red-500" />;
        if (fileType.includes('word') || fileType.includes('doc')) return <FileText className="h-4 w-4 text-blue-500" />;
        if (fileType.includes('image')) return <File className="h-4 w-4 text-green-500" />;
        return <File className="h-4 w-4 text-muted-foreground" />;
    };

    const formatFileSize = (bytes: number) => {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    };

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-lg font-semibold">Documents</h3>
                    <p className="text-sm text-muted-foreground">
                        {clientDocuments.length} client document{clientDocuments.length !== 1 ? 's' : ''} ·
                        {' '}{documentsByMatter.reduce((sum, m) => sum + m.documents.length, 0)} matter document{documentsByMatter.reduce((sum, m) => sum + m.documents.length, 0) !== 1 ? 's' : ''}
                    </p>
                </div>
                <Button size="sm">
                    <Upload className="h-4 w-4 mr-2" />
                    Upload Document
                </Button>
            </div>

            {/* Client Documents */}
            {clientDocuments.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Client Documents</CardTitle>
                        <CardDescription>Documents directly associated with this client</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2">
                            {clientDocuments.map((doc) => (
                                <div key={doc._id} className="flex items-center justify-between p-2 rounded-lg border border-border/50 hover:bg-muted/30 transition-colors group">
                                    <div className="flex items-center gap-2 flex-1 min-w-0">
                                        {getFileIcon(doc.fileType)}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <h4 className="font-medium text-sm text-foreground truncate">
                                                    {doc.title || doc.fileName}
                                                </h4>
                                                {doc.isFavorite && <Star className="h-3 w-3 text-amber-500 fill-amber-500 flex-shrink-0" />}
                                            </div>
                                            <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                                                <span>{format(new Date(doc.uploadDate), "MMM d, yyyy")}</span>
                                                {doc.documentType && (
                                                    <>
                                                        <span>·</span>
                                                        <Badge variant="outline" className="text-[10px] capitalize">
                                                            {doc.documentType.replace(/_/g, ' ')}
                                                        </Badge>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
                                            <Eye className="h-4 w-4" />
                                        </Button>
                                        <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
                                            <Download className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Documents by Matter */}
            {documentsByMatter.map(({ matter, documents: matterDocs }) => (
                matterDocs.length > 0 && (
                    <Card key={matter._id}>
                        <CardHeader>
                            <div className="flex items-center gap-2">
                                <Folder className="h-4 w-4 text-primary" />
                                <div>
                                    <CardTitle className="text-base">{matter.title}</CardTitle>
                                    <CardDescription>{matterDocs.length} document{matterDocs.length !== 1 ? 's' : ''}</CardDescription>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-2">
                                {matterDocs.map((doc) => (
                                    <div key={doc._id} className="flex items-center justify-between p-2 rounded-lg border border-border/50 hover:bg-muted/30 transition-colors group">
                                        <div className="flex items-center gap-2 flex-1 min-w-0">
                                            {getFileIcon(doc.fileType)}
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <h4 className="font-medium text-sm text-foreground truncate">
                                                        {doc.title || doc.fileName}
                                                    </h4>
                                                    {doc.isFavorite && <Star className="h-3 w-3 text-amber-500 fill-amber-500 flex-shrink-0" />}
                                                </div>
                                                <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                                                    <span>{format(new Date(doc.uploadDate), "MMM d, yyyy")}</span>
                                                    {doc.documentType && (
                                                        <>
                                                            <span>·</span>
                                                            <Badge variant="outline" className="text-[10px] capitalize">
                                                                {doc.documentType.replace(/_/g, ' ')}
                                                            </Badge>
                                                        </>
                                                    )}
                                                    {doc.version > 1 && (
                                                        <>
                                                            <span>·</span>
                                                            <span>v{doc.version}</span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
                                                <Eye className="h-4 w-4" />
                                            </Button>
                                            <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
                                                <Download className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                )
            ))}

            {/* Empty State */}
            {clientDocuments.length === 0 && documentsByMatter.every((m) => m.documents.length === 0) && (
                <Card>
                    <CardContent className="py-4 text-center text-muted-foreground">
                        <FileText className="h-16 w-16 mx-auto mb-4 opacity-20" />
                        <p className="text-lg font-medium">No documents yet</p>
                        <p className="text-sm mt-1">Upload documents to get started</p>
                        <Button className="mt-4" size="sm">
                            <Upload className="h-4 w-4 mr-2" />
                            Upload First Document
                        </Button>
                    </CardContent>
                </Card>
            )}
        </div>
    );
};

export default ClientDocuments;
