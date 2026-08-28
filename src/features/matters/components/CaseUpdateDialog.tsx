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

interface CaseUpdateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  matterId: Id<"matters">;
  currentStatus: string;
}

export const CaseUpdateDialog = ({ open, onOpenChange, matterId, currentStatus }: CaseUpdateDialogProps) => {
  const { toast } = useToast();
  const addStatusUpdate = useMutation(api.caseUpdates.addStatusUpdate);

  const matter = useQuery(api.matters.getById, { id: matterId });
  const client = useQuery(api.clients.getById, matter ? { id: matter.clientId } : "skip");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [pendingSubmit, setPendingSubmit] = useState(false);

  const [formData, setFormData] = useState({
    status: currentStatus,
    description: "",
    nextSteps: "",
    notifyClient: true,
  });

  const [actionItems, setActionItems] = useState<string[]>([]);
  const [newActionItem, setNewActionItem] = useState("");

  const emailDefaults = useMemo(() => {
    if (!client?.email) return undefined;
    const subject = `Case Update: ${matter?.title ?? "Matter"} (${formData.status})`;
    const html = `
      <p>Hello ${client.firstName || client.name || "Client"},</p>
      <p>Here is an update on your matter <strong>${matter?.title ?? ""}</strong>:</p>
      <p><strong>Status:</strong> ${formData.status}</p>
      <p>${formData.description.replace(/\n/g, "<br/>")}</p>
      ${formData.nextSteps ? `<p><strong>Next steps:</strong><br/>${formData.nextSteps.replace(/\n/g, "<br/>")}</p>` : ""}
      ${actionItems.length ? `<p><strong>Action items:</strong></p><ul>${actionItems.map((a) => `<li>${a}</li>`).join("")}</ul>` : ""}
      <p>Regards,<br/>Your legal team</p>
    `;
    return { to: client.email, subject, html };
  }, [client, matter, formData.status, formData.description, formData.nextSteps, actionItems]);

  const addActionItem = () => {
    if (newActionItem.trim()) {
      setActionItems([...actionItems, newActionItem.trim()]);
      setNewActionItem("");
    }
  };

  const removeActionItem = (index: number) => {
    setActionItems(actionItems.filter((_, i) => i !== index));
  };

  const actuallySaveUpdate = async () => {
    await addStatusUpdate({
      matterId,
      status: formData.status,
      description: formData.description,
      // IMPORTANT: manual workflow handles sending; prevent backend auto-send.
      notifyClient: false,
      nextSteps: formData.nextSteps || undefined,
      actionItems: actionItems.length > 0 ? actionItems : undefined,
    });
  };

  const handleSubmit = async () => {
    if (!formData.description.trim()) {
      toast({
        title: "Description required",
        description: "Please provide update details",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsSubmitting(true);

      if (formData.notifyClient) {
        // Open guided email flow; save will happen after send confirmation.
        setPendingSubmit(true);
        setEmailOpen(true);
        return;
      }

      await actuallySaveUpdate();

      toast({
        title: "Case updated successfully! ?",
        description: "Update saved to case history",
      });

      // Reset form
      setFormData({
        status: currentStatus,
        description: "",
        nextSteps: "",
        notifyClient: true,
      });
      setActionItems([]);
      onOpenChange(false);
    } catch (error) {
      toast({
        title: "Failed to update case",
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
      title="Send Case Update Email"
      description="Review the email to the client, then confirm to send."
      defaults={emailDefaults}
      context={{ clientId: matter?.clientId as any, matterId: matterId as any }}
      onSent={async () => {
        // After email is sent, save update (without triggering backend auto-send)
        if (!pendingSubmit) return;
        await actuallySaveUpdate();
        toast({ title: "Email sent and update saved" });
        setPendingSubmit(false);
        onOpenChange(false);
      }}
    />

    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Case Update</DialogTitle>
        </DialogHeader>

        <div className="space-y-2">
          {/* Status */}
          <div>
            <Label htmlFor="status">Case Status</Label>
            <select
              id="status"
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="w-full mt-1 px-3 py-2 border border-input rounded-md bg-background"
            >
              <option value="filed">Filed</option>
              <option value="discovery">Discovery</option>
              <option value="motion_pending">Motion Pending</option>
              <option value="trial">Trial</option>
              <option value="settlement_negotiation">Settlement Negotiation</option>
              <option value="awaiting_judgment">Awaiting Judgment</option>
              <option value="settled">Settled</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          {/* Description */}
          <div>
            <Label htmlFor="description">Update Details *</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe the case update or note..."
              className="min-h-[120px] mt-1"
            />
            <p className="text-xs text-muted-foreground mt-1">
              This will be included in the email to the client
            </p>
          </div>

          {/* Next Steps */}
          <div>
            <Label htmlFor="nextSteps">Next Steps (Optional)</Label>
            <Textarea
              id="nextSteps"
              value={formData.nextSteps}
              onChange={(e) => setFormData({ ...formData, nextSteps: e.target.value })}
              placeholder="What happens next in this case..."
              className="min-h-[80px] mt-1"
            />
          </div>

          {/* Action Items */}
          <div>
            <Label>Action Items (Optional)</Label>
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

          {/* Notify Client */}
          <div className="flex items-center justify-between p-2 border rounded-md">
            <div>
              <Label htmlFor="notifyClient" className="font-medium">
                Send Email Notification to Client
              </Label>
              <p className="text-xs text-muted-foreground mt-1">
                Client will receive a detailed email with this update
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
            {isSubmitting ? "Saving..." : "Save Update"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </>
  );
};
