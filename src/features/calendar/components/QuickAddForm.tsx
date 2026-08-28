import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Plus, Calendar as CalendarIcon, Clock } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Doc, Id } from "@convex/_generated/dataModel";
import { APPOINTMENT_TYPES, addMinutesToTime, toDateInputValue } from "../utils/calendarHelpers";

interface QuickAddFormProps {
  clients?: Doc<"clients">[];
  matters?: Doc<"matters">[];
  onAdd: (data: {
    title: string;
    date: string;
    startTime: string;
    endTime: string;
    type: string;
    clientId?: string;
    matterId?: string;
  }) => Promise<void | Id<"appointments">>;
}

const TIME_OPTIONS = Array.from({ length: 48 }, (_, i) => {
  const h = Math.floor(i / 2);
  const m = i % 2 === 0 ? "00" : "30";
  const value = `${`${h}`.padStart(2, "0")}:${m}`;
  const label = `${h % 12 === 0 ? 12 : h % 12}:${m} ${h < 12 ? "AM" : "PM"}`;
  return { value, label };
});

export const QuickAddForm = ({ clients = [], matters = [], onAdd }: QuickAddFormProps) => {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState<Date>(new Date());
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [type, setType] = useState<string>(APPOINTMENT_TYPES[0]?.value ?? "client_meeting");
  const [clientId, setClientId] = useState<string>("none");
  const [matterId, setMatterId] = useState<string>("none");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const reset = () => {
    setTitle("");
    setDate(new Date());
    setStartTime("09:00");
    setEndTime("10:00");
    setType(APPOINTMENT_TYPES[0]?.value ?? "client_meeting");
    setClientId("none");
    setMatterId("none");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;

    setIsSubmitting(true);
    try {
      await onAdd({
        title: title.trim(),
        date: toDateInputValue(date),
        startTime,
        endTime,
        type,
        clientId: clientId !== "none" ? clientId : undefined,
        matterId: matterId !== "none" ? matterId : undefined,
      });
      reset();
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectClass =
    "min-h-[44px] w-full rounded-md border border-border bg-background px-3 py-2 font-medium text-text-primary focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";

  return (
    <div className="legal-panel legal-panel--static">
      <div className="legal-panel-header">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-md" style={{ background: "var(--color-accent-subtle)" }}>
            <Plus className="h-4 w-4" style={{ color: "var(--color-accent)" }} />
          </div>
          <h3 className="legal-panel-title">Quick add</h3>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 text-sm"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
        >
          {expanded ? "Hide" : "Show"}
        </Button>
      </div>
      {expanded && (
        <div className="legal-panel-footer">
          <form onSubmit={handleSubmit} className="w-full space-y-2">
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-2">
                <Label htmlFor="quick-title" className="text-label">
                  Title
                </Label>
                <Input
                  id="quick-title"
                  placeholder="Appointment title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="min-h-[44px]"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="quick-date" className="text-label">
                  Date
                </Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      id="quick-date"
                      type="button"
                      variant="outline"
                      className={cn(
                        "w-full min-h-[44px] justify-start text-left font-normal border-border",
                        !date && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4 shrink-0" />
                      {date ? format(date, "PPP") : <span>Pick a date</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={date}
                      onSelect={(d) => d && setDate(d)}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label htmlFor="quick-start" className="text-label">
                  Start Time
                </Label>
                <div className="relative">
                  <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none z-10" />
                  <select
                    id="quick-start"
                    className={cn(selectClass, "appearance-none pl-9")}
                    value={startTime}
                    onChange={(e) => {
                      const nextStart = e.target.value;
                      setStartTime(nextStart);
                      // Keep the end after the new start.
                      if (nextStart >= endTime) {
                        setEndTime(addMinutesToTime(nextStart, 30));
                      }
                    }}
                    required
                  >
                    {TIME_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="quick-end" className="text-label">
                  End Time
                </Label>
                <div className="relative">
                  <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none z-10" />
                  <select
                    id="quick-end"
                    className={cn(selectClass, "appearance-none pl-9")}
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    required
                  >
                    {TIME_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value} disabled={opt.value <= startTime}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="quick-type" className="text-label">
                  Type
                </Label>
                <select
                  id="quick-type"
                  className={selectClass}
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  required
                >
                  {APPOINTMENT_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              {clients.length > 0 && (
                <div className="space-y-2">
                  <Label htmlFor="quick-client" className="text-label">
                    Client
                  </Label>
                  <select
                    id="quick-client"
                    className={selectClass}
                    value={clientId}
                    onChange={(e) => {
                      const nextClientId = e.target.value;
                      setClientId(nextClientId);
                      // Keep the selected matter consistent with the client.
                      if (
                        matterId !== "none" &&
                        !matters.some((m) => m._id === matterId && m.clientId === nextClientId)
                      ) {
                        setMatterId("none");
                      }
                    }}
                  >
                    <option value="none">None</option>
                    {clients.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {matters.length > 0 && (
                <div className="space-y-2">
                  <Label htmlFor="quick-matter" className="text-label">
                    Matter
                  </Label>
                  <select
                    id="quick-matter"
                    className={selectClass}
                    value={matterId}
                    onChange={(e) => setMatterId(e.target.value)}
                  >
                    <option value="none">None</option>
                    {matters
                      .filter((m) => !clientId || clientId === "none" || m.clientId === clientId)
                      .map((m) => (
                        <option key={m._id} value={m._id}>
                          {m.title}
                        </option>
                      ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                disabled={isSubmitting}
                className="legal-btn-primary border-0 h-9"
              >
                <Plus className="h-4 w-4 mr-1.5" />
                {isSubmitting ? "Adding..." : "Quick Add"}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
