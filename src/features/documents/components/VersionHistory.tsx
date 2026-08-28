import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Clock, RotateCcw, Trash2, FileText } from "lucide-react";
import { format } from "date-fns";
import { Id } from "@convex/_generated/dataModel";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

interface VersionHistoryProps {
    documentId: Id<"documents">;
}

export const VersionHistory = ({ documentId }: VersionHistoryProps) => {
    const { toast } = useToast();
    const [restoreDialogOpen, setRestoreDialogOpen] = useState(false);
    const [selectedVersion, setSelectedVersion] = useState<number | null>(null);
    const [changeNotes, setChangeNotes] = useState("");

    const document = useQuery(api.documents.getById, { id: documentId });
    const versions = useQuery(api.documentVersions.listVersions, { documentId });
    const restoreVersion = useMutation(api.documentVersions.restoreVersion);
    const deleteVersion = useMutation(api.documentVersions.deleteVersion);

    const handleRestoreVersion = async () => {
        if (selectedVersion === null) return;

        try {
            const result = await restoreVersion({
                documentId,
                versionNumber: selectedVersion,
            });
            toast({
                title: "Version restored",
                description: `Version ${selectedVersion} has been restored as version ${result.newVersion}.`,
            });
            setRestoreDialogOpen(false);
            setSelectedVersion(null);
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to restore version. Please try again.",
                variant: "destructive",
            });
        }
    };

    const handleDeleteVersion = async (versionId: Id<"documentVersions">, versionNumber: number) => {
        if (!confirm(`Are you sure you want to delete version ${versionNumber}?`)) {
            return;
        }

        try {
            await deleteVersion({ versionId });
            toast({
                title: "Version deleted",
                description: `Version ${versionNumber} has been deleted.`,
            });
        } catch (error) {
            toast({
                title: "Error",
                description: error instanceof Error ? error.message : "Failed to delete version.",
                variant: "destructive",
            });
        }
    };

    if (!document) {
        return <div className="text-center py-4" style={{ color: "var(--color-text-secondary)" }}>Loading...</div>;
    }

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-lg font-semibold" style={{ color: "var(--color-text-primary)" }}>Version History</h3>
                    <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
                      Current version: {document.version}
                    </p>
                </div>
            </div>

            {!versions || versions.length === 0 ? (
                <Card>
                <CardContent className="py-4 text-center" style={{ color: "var(--color-text-secondary)" }}>
                  <Clock className="h-12 w-12 mx-auto mb-3" style={{ opacity: 0.2, color: "var(--color-text-secondary)" }} />
                  <p>No version history yet</p>
                  <p className="text-sm mt-1">Upload a new version to see history</p>
                </CardContent>
                </Card>
            ) : (
                <div className="space-y-2">
                    {versions.map((version) => {
                        const isCurrentVersion = version.version === document.version;
                        return (
                            <Card key={version._id} className={isCurrentVersion ? "border-accent" : ""}>
                                <CardContent className="p-2">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex items-start gap-2 flex-1">
                                            <div className="h-10 w-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: "rgba(184, 149, 42, 0.1)" }}>
                                                <FileText className="h-5 w-5" style={{ color: "var(--color-accent)" }} />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <h4 className="font-medium text-sm" style={{ color: "var(--color-text-primary)" }}>Version {version.version}</h4>
                                                    {isCurrentVersion && (
                                                        <Badge variant="default" className="text-xs" style={{ background: "var(--color-accent)" }}>
                                                            Current
                                                        </Badge>
                                                    )}
                                                </div>
                                                <p className="text-xs mt-1" style={{ color: "var(--color-text-secondary)" }}>
                                                    {version.content || "No content URL"}
                                                </p>
                                                <div className="flex items-center gap-2 mt-2 text-xs" style={{ color: "var(--color-text-secondary)" }}>
                                                    <span className="flex items-center gap-1">
                                                        <Clock className="h-3 w-3" />
                                                        {format(new Date(version.createdAt), "MMM d, yyyy 'at' h:mm a")}
                                                    </span>
                                                    <span>·</span>
                                                    <span>{version.createdBy}</span>
                                                </div>
                                                {version.changes && (
                                                    <p className="text-xs mt-2 italic" style={{ color: "var(--color-text-secondary)" }}>
                                                        "{version.changes}"
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex gap-2">
                                            {!isCurrentVersion && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => {
                                                        setSelectedVersion(version.version);
                                                        setRestoreDialogOpen(true);
                                                    }}
                                                    className="h-8"
                                                >
                                                    <RotateCcw className="h-3 w-3 mr-2" />
                                                    Restore
                                                </Button>
                                            )}
                                            {versions.length > 1 && (
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    onClick={() => handleDeleteVersion(version._id, version.version)}
                                                    className="h-8"
                                                >
                                                    <Trash2 className="h-3 w-3" style={{ color: "var(--color-danger)" }} />
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}

            {/* Restore Version Dialog */}
            <Dialog open={restoreDialogOpen} onOpenChange={setRestoreDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Restore Version {selectedVersion}</DialogTitle>
                        <DialogDescription>
                            This will create a new version from version {selectedVersion}. The current version will be preserved in history.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-2 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="change-notes">Change Notes (Optional)</Label>
                            <Textarea
                                id="change-notes"
                                value={changeNotes}
                                onChange={(e) => setChangeNotes(e.target.value)}
                                placeholder="Describe why you're restoring this version..."
                                rows={3}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setRestoreDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleRestoreVersion}>
                            <RotateCcw className="h-4 w-4 mr-2" />
                            Restore Version
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default VersionHistory;
