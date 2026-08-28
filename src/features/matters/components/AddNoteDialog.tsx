import { useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { GuidedEmailComposerDialog } from "@/features/integrations/components/email/GuidedEmailComposerDialog";
import { api } from "@convex/_generated/api";
import { Id } from "@convex/_generated/dataModel";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Plus, X } from "lucide-react";

interface AddNoteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  matterId: Id<"matters">;
}

export const AddNoteDialog = ({ open, onOpenChange, matterId }: AddNoteDialogProps) => {
  const { toast } = useToast();
  const addNote = useMutation(api.caseNotes.addNote);

  const matter = useQuery(api.matters.getById, { id: matterId });
  const client = useQuery(api.clients.getById, matter ? { id: matter.clientId } : "skip");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [pendingSubmit, setPendingSubmit] = useState(false);

  const [formData, setFormData] = useState({
    noteContent: "",
    nextSteps: "",
    notifyClient: false,
    isImportant: false,
  });

  const [actionItems, setActionItems] = useState<string[]>([]);
  const [newActionItem, setNewActionItem] = useState("");

  const emailDefaults = useMemo(() => {
    if (!client?.email) return undefined;
    const subject = `Case Note: ${matter?.title ?? "Matter"}`;
    const html = `
      <p>Hello ${client.firstName || client.name || "Client"},</p>
      <p>A new note was added to your matter <strong>${matter?.title ?? ""}</strong>:</p>
      <p>${formData.noteContent.replace(/\n/g, "<br/>")}</p>
      ${formData.nextSteps ? `<p><strong>Next steps:</strong><br/>${formData.nextSteps.replace(/\n/g, "<br/>")}</p>` : ""}
      ${actionItems.length ? `<p><strong>Action items:</strong></p><ul>${actionItems.map((a) => `<li>${a}</li>`).join("")}</ul>` : ""}
      <p>Regards,<br/>Your legal team</p>
    `;
    return { to: client.email, subject, html };
  }, [client, matter, formData.noteContent, formData.nextSteps, actionItems]);

  const addActionItem = () => {
    if (newActionItem.trim()) {
      setActionItems([...actionItems, newActionItem.trim()]);
      setNewActionItem("");
    }
  };

  const removeActionItem = (index: number) => {
    setActionItems(actionItems.filter((_, i) => i !== index));
  };

  const actuallySaveNote = async () => {
    await addNote({
      matterId,
      noteContent: formData.noteContent,
      // IMPORTANT: manual workflow handles sending; prevent backend auto-send.
      notifyClient: false,
      isImportant: formData.isImportant || undefined,
      nextSteps: formData.nextSteps || undefined,
      actionItems: actionItems.length > 0 ? actionItems : undefined,
    });
  };

  const handleSubmit = async () => {
    if (!formData.noteContent.trim()) {
      toast({
        title: "Note content required",
        description: "Please enter your note",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsSubmitting(true);

      if (formData.notifyClient) {
        setPendingSubmit(true);
        setEmailOpen(true);
        return;
      }

      await actuallySaveNote();

      toast({
        title: "Note added successfully! ?",
        description: "Note saved to case history",
      });

      // Reset form
      setFormData({
        noteContent: "",
        nextSteps: "",
        notifyClient: false,
        isImportant: false,
      });
      setActionItems([]);
      onOpenChange(false);
    } catch (error) {
      toast({
        title: "Failed to add note",
        description: "Please try again",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
    <GuidedEmailComposerDialog
      open={emailOpen}
      onOpenChange={(o) => {
        setEmailOpen(o);
        if (!o) setPendingSubmit(false);
      }}
      title="Send Case Note Email"
      description="Review the email to the client, then confirm to send."
      defaults={emailDefaults}
      context={{ clientId: matter?.clientId as any, matterId: matterId as any }}
      onSent={async () => {
        if (!pendingSubmit) return;
        await actuallySaveNote();
        toast({ title: "Email sent and note saved" });
        setPendingSubmit(false);
        onOpenChange(false);
      }}
    />

    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Case Note</DialogTitle>
        </DialogHeader>

        <div className="space-y-2">
          {/* Note Content */}
          <div>
            <Label htmlFor="noteContent">Note *</Label>
            <Textarea
              id="noteContent"
              value={formData.noteContent}
              onChange={(e) => setFormData({ ...formData, noteContent: e.target.value })}
              placeholder="Enter your case note..."
              className="min-h-[120px] mt-1"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Add any important information, observations, or updates
            </p>
          </div>

          {/* Next Steps */}
          <div>
            <Label htmlFor="nextSteps">Next Steps (Optional)</Label>
            <Textarea
              id="nextSteps"
              value={formData.nextSteps}
              onChange={(e) => setFormData({ ...formData, nextSteps: e.target.value })}
              placeholder="What needs to happen next..."
              className="min-h-[80px] mt-1"
            />
          </div>

          {/* Action Items */}
          <div>
            <Label>Client Action Items (Optional)</Label>
            <p className="text-xs text-muted-foreground mb-2">
              Things the client needs to do
            </p>

            <div className="space-y-2">
              {actionItems.map((item, index) => (
                <div key={index} className="flex items-center gap-2 p-2 bg-muted rounded-md">
                  <span className="flex-1 text-sm">{item}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeActionItem(index)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}

              <div className="flex gap-2">
                <Input
                  value={newActionItem}
                  onChange={(e) => setNewActionItem(e.target.value)}
                  placeholder="Add an action item..."
                  onKeyPress={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addActionItem();
                    }
                  }}
                />
                <Button type="button" variant="outline" onClick={addActionItem}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Important Flag */}
          <div className="flex items-center justify-between p-2 border rounded-md">
            <div>
              <Label htmlFor="isImportant" className="font-medium">
                Mark as Important
              </Label>
              <p className="text-xs text-muted-foreground mt-1">
                Flag this note as important for quick reference
              </p>
            </div>
            <Switch
              id="isImportant"
              checked={formData.isImportant}
              onCheckedChange={(checked) => setFormData({ ...formData, isImportant: checked })}
            />
          </div>

          {/* Notify Client */}
          <div className="flex items-center justify-between p-2 border rounded-md">
            <div>
              <Label htmlFor="notifyClient" className="font-medium">
                Send Email Notification to Client
              </Label>
              <p className="text-xs text-muted-foreground mt-1">
                Client will receive a detailed email with this note
              </p>
            </div>
            <Switch
              id="notifyClient"
              checked={formData.notifyClient}
              onCheckedChange={(checked) => setFormData({ ...formData, notifyClient: checked })}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : "Add Note"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </>
  );
};
