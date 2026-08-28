import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Trash2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Doc, Id } from "@convex/_generated/dataModel";
import { APPOINTMENT_TYPES, addMinutesToTime, toDateInputValue, toTimeInputValue } from "../utils/calendarHelpers";
import { AppointmentFormData } from "../hooks/useAppointments";

interface AppointmentDialogProps {
  isOpen: boolean;
  onClose: () => void;
  editingAppointment?: Doc<"appointments"> | null;
  preselectedDate?: Date | null;
  clients?: Doc<"clients">[];
  matters?: Doc<"matters">[];
  onSubmit: (data: AppointmentFormData) => Promise<void>;
  onDelete?: (id: Id<"appointments">) => Promise<void>;
}

const emptyForm = (date: Date): AppointmentFormData => ({
  title: "",
  type: "client_meeting",
  clientId: "",
  matterId: "",
  date: toDateInputValue(date),
  startTime: "09:00",
  endTime: "10:00",
  location: "",
  attendees: "",
  notes: "",
});

/** Sensible defaults for a clicked slot: round to the next half hour, or 09:00 for all-day cells. */
const defaultsForClickedSlot = (clicked: Date): { startTime: string; endTime: string } => {
  const isMidnight = clicked.getHours() === 0 && clicked.getMinutes() === 0;
  if (isMidnight) return { startTime: "09:00", endTime: "10:00" };

  const rounded = new Date(clicked);
  if (rounded.getMinutes() < 30) {
    rounded.setMinutes(30);
  } else {
    rounded.setMinutes(0);
    rounded.setHours(rounded.getHours() + 1);
  }

  const startTime = toTimeInputValue(rounded);
  // addMinutesToTime clamps at 23:59 so late-day clicks stay valid time values.
  return { startTime, endTime: addMinutesToTime(startTime, 60) };
};

export const AppointmentDialog = ({
  isOpen,
  onClose,
  editingAppointment,
  preselectedDate,
  clients = [],
  matters = [],
  onSubmit,
  onDelete,
}: AppointmentDialogProps) => {
  const [formData, setFormData] = useState<AppointmentFormData>(() => emptyForm(new Date()));
  const [notifyOnSave, setNotifyOnSave] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof AppointmentFormData, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setNotifyOnSave(false);

    if (editingAppointment) {
      const start = new Date(editingAppointment.start);
      const end = new Date(editingAppointment.end);
      setFormData({
        title: editingAppointment.title ?? "",
        type: editingAppointment.type ?? "other",
        clientId: editingAppointment.clientId || "",
        matterId: editingAppointment.matterId || "",
        date: toDateInputValue(start),
        startTime: toTimeInputValue(start),
        endTime: toTimeInputValue(end),
        location: editingAppointment.location || "",
        attendees: editingAppointment.attendees.join(", "),
        notes: editingAppointment.notes || "",
      });
    } else if (preselectedDate) {
      setFormData({
        ...emptyForm(preselectedDate),
        ...defaultsForClickedSlot(preselectedDate),
      });
    } else {
      setFormData(emptyForm(new Date()));
    }
    setErrors({});
  }, [editingAppointment, preselectedDate, isOpen]);

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof AppointmentFormData, string>> = {};

    if (!formData.title.trim()) {
      newErrors.title = "Title is required";
    }
    if (!formData.type) {
      newErrors.type = "Type is required";
    }
    if (!formData.date) {
      newErrors.date = "Date is required";
    }
    if (!formData.startTime) {
      newErrors.startTime = "Start time is required";
    }
    if (!formData.endTime) {
      newErrors.endTime = "End time is required";
    }
    if (formData.startTime && formData.endTime && formData.startTime >= formData.endTime) {
      newErrors.endTime = "End time must be after start time";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await onSubmit(
        editingAppointment ? { ...formData, sendUpdateNotification: notifyOnSave } : formData
      );
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!editingAppointment || !onDelete) return;
    if (!confirm("Are you sure you want to delete this appointment?")) return;

    setIsSubmitting(true);
    try {
      await onDelete(editingAppointment._id);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateField = <K extends keyof AppointmentFormData>(field: K, value: AppointmentFormData[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const errorStyle = { color: "var(--color-danger)" };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[95vw] sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">
            {editingAppointment ? "Edit appointment" : "New appointment"}
          </DialogTitle>
          <DialogDescription className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
            {editingAppointment
              ? "Update the details and save your changes."
              : "Schedule an appointment with a client or team member."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="space-y-2">
              <Label htmlFor="title" className="text-label">Title</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => updateField("title", e.target.value)}
                placeholder="Meeting with client..."
                className="min-h-[44px]"
              />
              {errors.title && <p className="text-xs" style={errorStyle}>{errors.title}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="type" className="text-label">Type</Label>
              <Select value={formData.type} onValueChange={(value) => updateField("type", value)}>
                <SelectTrigger className="min-h-[44px]">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {APPOINTMENT_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.type && <p className="text-xs" style={errorStyle}>{errors.type}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="space-y-2">
              <Label htmlFor="client" className="text-label">Client</Label>
              <Select
                value={formData.clientId || "none"}
                onValueChange={(value) => {
                  const clientId = value === "none" ? "" : value;
                  setFormData((prev) => ({
                    ...prev,
                    clientId,
                    // Keep matter consistent with the selected client.
                    matterId:
                      prev.matterId &&
                      !matters.some((m) => m._id === prev.matterId && m.clientId === clientId)
                        ? ""
                        : prev.matterId,
                  }));
                }}
              >
                <SelectTrigger className="min-h-[44px]">
                  <SelectValue placeholder="Select client (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {clients.map((client) => (
                    <SelectItem key={client._id} value={client._id}>
                      {client.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="matter" className="text-label">Matter</Label>
              <Select value={formData.matterId || "none"} onValueChange={(value) => updateField("matterId", value === "none" ? "" : value)}>
                <SelectTrigger className="min-h-[44px]">
                  <SelectValue placeholder="Select matter (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {matters
                    .filter((matter) => !formData.clientId || matter.clientId === formData.clientId)
                    .map((matter) => (
                      <SelectItem key={matter._id} value={matter._id}>
                        {matter.title}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="space-y-2">
              <Label htmlFor="date" className="text-label">Date</Label>
              <Input
                id="date"
                type="date"
                value={formData.date}
                onChange={(e) => updateField("date", e.target.value)}
                className="min-h-[44px]"
              />
              {errors.date && <p className="text-xs" style={errorStyle}>{errors.date}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="startTime" className="text-label">Start Time</Label>
              <Input
                id="startTime"
                type="time"
                step={300}
                value={formData.startTime}
                onChange={(e) => {
                  const startTime = e.target.value;
                  setFormData((prev) => ({
                    ...prev,
                    startTime,
                    // Keep end after start as the user moves it.
                    endTime:
                      prev.endTime && startTime >= prev.endTime
                        ? addMinutesToTime(startTime, 30)
                        : prev.endTime,
                  }));
                  if (errors.startTime) setErrors((prev) => ({ ...prev, startTime: undefined }));
                }}
                className="min-h-[44px]"
              />
              {errors.startTime && <p className="text-xs" style={errorStyle}>{errors.startTime}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="endTime" className="text-label">End Time</Label>
              <Input
                id="endTime"
                type="time"
                step={300}
                min={formData.startTime || undefined}
                value={formData.endTime}
                onChange={(e) => updateField("endTime", e.target.value)}
                className="min-h-[44px]"
              />
              {errors.endTime && <p className="text-xs" style={errorStyle}>{errors.endTime}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="location" className="text-label">Location</Label>
            <Input
              id="location"
              value={formData.location}
              onChange={(e) => updateField("location", e.target.value)}
              placeholder="Conference Room A, Zoom, etc."
              className="min-h-[44px]"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="attendees" className="text-label">Attendees</Label>
            <Input
              id="attendees"
              value={formData.attendees}
              onChange={(e) => updateField("attendees", e.target.value)}
              placeholder="john@example.com, jane@example.com"
              className="min-h-[44px]"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes" className="text-label">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => updateField("notes", e.target.value)}
              placeholder="Additional notes or agenda items..."
              rows={3}
              className="min-h-[88px]"
            />
          </div>

          {!editingAppointment && (
            <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
              <Checkbox
                checked={formData.sendConfirmation ?? false}
                onCheckedChange={(checked) => updateField("sendConfirmation", Boolean(checked))}
              />
              Send confirmation email to the client
            </label>
          )}
          {editingAppointment && (
            <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
              <Checkbox
                checked={notifyOnSave}
                onCheckedChange={(checked) => setNotifyOnSave(Boolean(checked))}
              />
              Email the client about this change
            </label>
          )}

          <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="w-full sm:w-auto min-h-[44px]"
            >
              Cancel
            </Button>
            {editingAppointment && onDelete && (
              <Button
                type="button"
                variant="destructive"
                onClick={handleDelete}
                disabled={isSubmitting}
                className="w-full sm:w-auto min-h-[44px]"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
            )}
            <Button type="submit" disabled={isSubmitting} className="legal-btn-primary border-0 w-full sm:w-auto min-h-[44px]">
              {isSubmitting ? "Saving..." : editingAppointment ? "Save changes" : "Create appointment"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
