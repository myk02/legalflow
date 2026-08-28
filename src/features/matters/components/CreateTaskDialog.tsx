import { useEffect, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useUser } from "@clerk/clerk-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

interface CreateTaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  matterId?: Id<"matters">;
  matters?: Array<{ _id: Id<"matters">; title: string }>;
  onCreated?: () => void;
}

const PRIORITIES = ["low", "medium", "high", "urgent"] as const;

export default function CreateTaskDialog({
  open,
  onOpenChange,
  matterId,
  matters = [],
  onCreated,
}: CreateTaskDialogProps) {
  const createTask = useMutation(api.tasks.create);
  const { toast } = useToast();
  const { user } = useUser();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<string>("medium");
  const [assignedTo, setAssignedTo] = useState("");
  const [selectedMatterId, setSelectedMatterId] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setTitle("");
      setDescription("");
      setDueDate("");
      setPriority("medium");
      setSelectedMatterId(matterId ?? "");
      setAssignedTo(user?.fullName || user?.firstName || "");
      setSubmitting(false);
    }
  }, [open, matterId, user]);

  const handleSubmit = async () => {
    if (!title.trim()) {
      toast({
        title: "Title required",
        description: "Give the task a short title.",
        variant: "destructive",
      });
      return;
    }
    const dueTs = dueDate ? new Date(`${dueDate}T09:00:00`).getTime() : Date.now();
    setSubmitting(true);
    try {
      await createTask({
        title: title.trim(),
        description: description.trim() || undefined,
        dueDate: dueTs,
        priority,
        assignedTo: assignedTo.trim() || "Unassigned",
        matterId: (selectedMatterId || undefined) as Id<"matters"> | undefined,
      });
      toast({ title: "Task created", description: `"${title.trim()}" was added.` });
      onOpenChange(false);
      onCreated?.();
    } catch (error) {
      console.error("Failed to create task:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create task.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New Task</DialogTitle>
          <DialogDescription>
            {matterId
              ? "Add a task to this matter."
              : "Create a task. You can link it to a matter below."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="task-title">Title</Label>
            <Input
              id="task-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Draft engagement letter"
              autoFocus
            />
          </div>

          {!matterId && (
            <div className="space-y-1.5">
              <Label>Matter (optional)</Label>
              <Select
                value={selectedMatterId}
                onValueChange={setSelectedMatterId}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="No linked matter" />
                </SelectTrigger>
                <SelectContent>
                  {matters.map((m) => (
                    <SelectItem key={m._id} value={m._id}>
                      {m.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label htmlFor="task-due">Due date</Label>
              <Input
                id="task-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((p) => (
                    <SelectItem key={p} value={p} className="capitalize">
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="task-assigned">Assigned to</Label>
            <Input
              id="task-assigned"
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              placeholder="Who is responsible?"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="task-description">Notes (optional)</Label>
            <Textarea
              id="task-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Any details or context…"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Creating…" : "Create Task"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
