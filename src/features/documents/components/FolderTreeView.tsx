import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Folder, FolderPlus, ChevronRight, ChevronDown, MoreVertical, Edit, Trash2 } from "lucide-react";
import { Id } from "@convex/_generated/dataModel";
import { useToast } from "@/hooks/use-toast";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface FolderTreeViewProps {
    onFolderSelect?: (folderId: Id<"documents"> | null) => void;
    currentFolderId?: Id<"documents"> | null;
}

export const FolderTreeView = ({ onFolderSelect, currentFolderId }: FolderTreeViewProps) => {
    const { toast } = useToast();
    const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
    const [createDialogOpen, setCreateDialogOpen] = useState(false);
    const [renameDialogOpen, setRenameDialogOpen] = useState(false);
    const [selectedFolder, setSelectedFolder] = useState<Id<"documents"> | null>(null);
    const [folderName, setFolderName] = useState("");

    const documents = useQuery(api.documents.list);
    const createFolder = useMutation(api.folders.createFolder);
    const renameFolder = useMutation(api.folders.renameFolder);
    const deleteFolder = useMutation(api.folders.deleteFolder);

    // Filter to get only folders
    const folders = documents?.filter((doc) => doc.isFolder) || [];

    const toggleFolder = (folderId: string) => {
        const newExpanded = new Set(expandedFolders);
        if (newExpanded.has(folderId)) {
            newExpanded.delete(folderId);
        } else {
            newExpanded.add(folderId);
        }
        setExpandedFolders(newExpanded);
    };

    const handleCreateFolder = async () => {
        if (!folderName.trim()) return;

        try {
            await createFolder({
                name: folderName,
                parentFolderId: currentFolderId || undefined,
            });
            toast({
                title: "Folder created",
                description: `"${folderName}" has been created successfully.`,
            });
            setFolderName("");
            setCreateDialogOpen(false);
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to create folder. Please try again.",
                variant: "destructive",
            });
        }
    };

    const handleRenameFolder = async () => {
        if (!selectedFolder || !folderName.trim()) return;

        try {
            await renameFolder({
                folderId: selectedFolder,
                newName: folderName,
            });
            toast({
                title: "Folder renamed",
                description: `Folder has been renamed to "${folderName}".`,
            });
            setFolderName("");
            setRenameDialogOpen(false);
            setSelectedFolder(null);
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to rename folder. Please try again.",
                variant: "destructive",
            });
        }
    };

    const handleDeleteFolder = async (folderId: Id<"documents">, folderName: string) => {
        if (!confirm(`Are you sure you want to delete "${folderName}"? Contents will be moved to parent folder.`)) {
            return;
        }

        try {
            await deleteFolder({
                folderId,
                deleteContents: false, // Move contents to parent
            });
            toast({
                title: "Folder deleted",
                description: `"${folderName}" has been deleted.`,
            });
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to delete folder. Please try again.",
                variant: "destructive",
            });
        }
    };

    const renderFolder = (folder: any, level: number = 0) => {
        const isExpanded = expandedFolders.has(folder._id);
        const isSelected = currentFolderId === folder._id;
        const childFolders = folders.filter((f) => f.parentFolderId === folder._id);

        return (
            <div key={folder._id}>
                <div
                className={`flex items-center gap-2 py-2 px-3 rounded-lg cursor-pointer transition-colors ${isSelected ? "text-accent" : "hover:bg-accent/5"}`}
                style={{ paddingLeft: `${level * 20 + 12}px`, background: isSelected ? "rgba(184, 149, 42, 0.05)" : undefined }}
                >
                    <button
                        onClick={() => toggleFolder(folder._id)}
                        className="p-0 h-4 w-4 flex items-center justify-center"
                    >
                        {childFolders.length > 0 ? (
                            isExpanded ? (
                                <ChevronDown className="h-4 w-4" />
                            ) : (
                                <ChevronRight className="h-4 w-4" />
                            )
                        ) : (
                            <div className="w-4" />
                        )}
                    </button>
                    <Folder className="h-4 w-4 flex-shrink-0" />
                    <span
                        className="flex-1 text-sm truncate"
                        onClick={() => onFolderSelect?.(folder._id)}
                    >
                        {folder.fileName}
                    </span>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                                <MoreVertical className="h-3 w-3" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem
                                onClick={() => {
                                    setSelectedFolder(folder._id);
                                    setFolderName(folder.fileName);
                                    setRenameDialogOpen(true);
                                }}
                            >
                                <Edit className="h-4 w-4 mr-2" />
                                Rename
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                onClick={() => handleDeleteFolder(folder._id, folder.fileName)}
                                className="text-destructive"
                                style={{ color: "var(--color-danger)" }}
                            >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
                {isExpanded && childFolders.map((child) => renderFolder(child, level + 1))}
            </div>
        );
    };

    // Get root folders (no parent)
    const rootFolders = folders.filter((f) => !f.parentFolderId);

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-sm" style={{ color: "var(--color-text-primary)" }}>Folders</h3>
                <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setCreateDialogOpen(true)}
                    className="h-8"
                >
                    <FolderPlus className="h-4 w-4 mr-2" />
                    New Folder
                </Button>
            </div>

            {/* Root level */}
            <div
                className={`flex items-center gap-2 py-2 px-3 rounded-lg cursor-pointer transition-colors ${currentFolderId === null ? "text-accent" : "hover:bg-accent/5"}`}
                style={{ background: currentFolderId === null ? "rgba(184, 149, 42, 0.05)" : undefined }}
                onClick={() => onFolderSelect?.(null)}
            >
                <Folder className="h-4 w-4" />
                <span className="text-sm font-medium">All Documents</span>
            </div>

            {/* Folder tree */}
            <div className="space-y-1">
                {rootFolders.map((folder) => renderFolder(folder))}
            </div>

            {/* Create Folder Dialog */}
            <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Create New Folder</DialogTitle>
                        <DialogDescription>
                            Create a new folder to organize your documents.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-2 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="folder-name">Folder Name</Label>
                            <Input
                                id="folder-name"
                                value={folderName}
                                onChange={(e) => setFolderName(e.target.value)}
                                placeholder="Enter folder name"
                                onKeyDown={(e) => e.key === "Enter" && handleCreateFolder()}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleCreateFolder}>Create Folder</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Rename Folder Dialog */}
            <Dialog open={renameDialogOpen} onOpenChange={setRenameDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Rename Folder</DialogTitle>
                        <DialogDescription>
                            Enter a new name for this folder.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-2 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="rename-folder">Folder Name</Label>
                            <Input
                                id="rename-folder"
                                value={folderName}
                                onChange={(e) => setFolderName(e.target.value)}
                                placeholder="Enter new folder name"
                                onKeyDown={(e) => e.key === "Enter" && handleRenameFolder()}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setRenameDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleRenameFolder}>Rename</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default FolderTreeView;
