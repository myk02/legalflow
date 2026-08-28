import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { StickyNote, Plus, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

interface MatterNotesTabProps {
  matterId: Id<"matters">;
}

export function MatterNotesTab({ matterId }: MatterNotesTabProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [newNoteTitle, setNewNoteTitle] = useState("");
  const [newNoteContent, setNewNoteContent] = useState("");
  
  const notes = useQuery(api.caseNotes.listByMatter, { matterId });
  const createNote = useMutation(api.caseNotes.addNote);
  const deleteNote = useMutation(api.caseNotes.deleteNote);
  const { toast } = useToast();

  const handleCreateNote = async () => {
    if (!newNoteContent.trim()) {
      toast({
        title: "Error",
        description: "Note content is required",
        variant: "destructive",
      });
      return;
    }

    try {
      await createNote({
        matterId,
        noteContent: newNoteContent,
        notifyClient: false,
      });
      
      setNewNoteTitle("");
      setNewNoteContent("");
      setIsAdding(false);
      
      toast({
        title: "Success",
        description: "Note created successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create note",
        variant: "destructive",
      });
    }
  };

  const handleDeleteNote = async (noteId: Id<"caseUpdates">) => {
    try {
      await deleteNote({ id: noteId });
      toast({
        title: "Success",
        description: "Note deleted successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete note",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-2">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Notes</h3>
          <p className="text-sm text-muted-foreground">
            {notes?.length || 0} notes
          </p>
        </div>
        <Button onClick={() => setIsAdding(true)} disabled={isAdding}>
          <Plus className="h-4 w-4 mr-2" />
          Add Note
        </Button>
      </div>

      {/* Add Note Form */}
      {isAdding && (
        <Card className="border-primary">
          <CardHeader>
            <CardTitle className="text-base">New Note</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Textarea
              placeholder="Write your note..."
              value={newNoteContent}
              onChange={(e) => setNewNoteContent(e.target.value)}
              rows={5}
            />
            <div className="flex gap-2">
              <Button onClick={handleCreateNote}>Save Note</Button>
              <Button 
                variant="outline" 
                onClick={() => {
                  setIsAdding(false);
                  setNewNoteTitle("");
                  setNewNoteContent("");
                }}
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Notes List */}
      <div className="space-y-2">
        {notes?.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-4">
              <StickyNote className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No notes yet</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Add your first note to keep track of important information
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {notes.map((note) => (
              <Card key={note._id}>
                <CardContent className="p-2">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex-1">
                      <p className="text-sm whitespace-pre-wrap">{note.description}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteNote(note._id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-3">
                    {format(note.updatedAt, "MMM dd, yyyy 'at' h:mm a")}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
