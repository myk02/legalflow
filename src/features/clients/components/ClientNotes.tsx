import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { StickyNote, Plus, Trash2, Edit } from "lucide-react";
import { format } from "date-fns";
import { Id } from "@convex/_generated/dataModel";
import { useToast } from "@/hooks/use-toast";

interface ClientNotesProps {
    clientId: Id<"clients">;
    initialNotes?: string;
}

export const ClientNotes = ({ clientId, initialNotes = "" }: ClientNotesProps) => {
    const { toast } = useToast();
    const [notes, setNotes] = useState(initialNotes);
    const [isEditing, setIsEditing] = useState(false);
    const updateClient = useMutation(api.clients.update);

    const handleSave = async () => {
        try {
            await updateClient({
                id: clientId,
                notes: notes.trim(),
            });
            toast({
                title: "Notes saved",
                description: "Client notes have been updated successfully.",
            });
            setIsEditing(false);
        } catch (error) {
            toast({
                title: "Error",
                description: "Could not save notes. Please try again.",
                variant: "destructive",
            });
        }
    };

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-lg font-semibold">Internal Notes</h3>
                    <p className="text-sm text-muted-foreground">Private notes about this client (not visible to client)</p>
                </div>
                {!isEditing && (
                    <Button size="sm" onClick={() => setIsEditing(true)}>
                        <Edit className="h-4 w-4 mr-2" />
                        Edit Notes
                    </Button>
                )}
            </div>

            <Card>
                <CardContent className="p-2">
                    {isEditing ? (
                        <div className="space-y-2">
                            <Textarea
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Add internal notes about this client... These notes are private and will not be shared with the client."
                                rows={12}
                                className="resize-none"
                            />
                            <div className="flex gap-2">
                                <Button onClick={handleSave}>Save Notes</Button>
                                <Button variant="outline" onClick={() => {
                                    setNotes(initialNotes);
                                    setIsEditing(false);
                                }}>
                                    Cancel
                                </Button>
                            </div>
                        </div>
                    ) : notes ? (
                        <div className="prose prose-sm max-w-none dark:prose-invert">
                            <div className="whitespace-pre-wrap text-sm text-foreground">{notes}</div>
                        </div>
                    ) : (
                        <div className="text-center py-4 text-muted-foreground">
                            <StickyNote className="h-16 w-16 mx-auto mb-4 opacity-20" />
                            <p className="text-lg font-medium">No notes yet</p>
                            <p className="text-sm mt-1">Click "Edit Notes" to add internal notes about this client</p>
                        </div>
                    )}
                </CardContent>
            </Card>

            <Card className="bg-muted/30 border-dashed">
                <CardContent className="p-2">
                    <div className="flex items-start gap-2">
                        <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                            <StickyNote className="h-4 w-4 text-primary" />
                        </div>
                        <div className="flex-1">
                            <h4 className="font-medium text-sm text-foreground mb-1">Note-Taking Tips</h4>
                            <ul className="text-xs text-muted-foreground space-y-1">
                                <li>• Document important client preferences and communication styles</li>
                                <li>• Record key dates, deadlines, and milestones</li>
                                <li>• Note any special circumstances or considerations</li>
                                <li>• Track client satisfaction and feedback</li>
                                <li>• These notes are private and only visible to your team</li>
                            </ul>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

export default ClientNotes;
