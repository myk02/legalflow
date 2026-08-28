import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
// Using native selects for simpler UX and test stability
const APPOINTMENT_TYPES = [
  { value: "client_meeting", label: "Client Meeting" },
  { value: "court_hearing", label: "Court Hearing" },
  { value: "mediation", label: "Mediation" },
  { value: "deposition", label: "Deposition" },
  { value: "deadline", label: "Deadline" },
  { value: "internal", label: "Internal Meeting" },
  { value: "other", label: "Other" },
];

interface SimpleEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  resource?: any;
}

interface QuickAddInput {
  title: string;
  date: string;
  startTime: string;
  durationMins: number;
  type: string;
}

interface SimpleCalendarProps {
  events: SimpleEvent[];
  onQuickAdd: (input: QuickAddInput & { clientId?: string; matterId?: string }) => Promise<void> | void;
  onSelectEvent: (eventId: string) => void;
  clients?: Array<{ id: string; name: string }>;
  matters?: Array<{ id: string; title: string }>;
}

export const SimpleCalendar = ({ events, onQuickAdd, onSelectEvent, clients = [], matters = [] }: SimpleCalendarProps) => {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState("09:00");
  const [durationMins, setDurationMins] = useState(30);
  const [type, setType] = useState<string>(APPOINTMENT_TYPES[0]?.value ?? "client_meeting");
  const [clientId, setClientId] = useState<string>("none");
  const [matterId, setMatterId] = useState<string>("none");

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  const upcoming = useMemo(() => {
    const now = new Date();
    return [...events]
      .filter(e => e.end >= now)
      .filter(e => typeFilter === 'all' ? true : (e.resource?.type === typeFilter))
      .filter(e => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        const title = e.title?.toLowerCase() || "";
        const client = e.resource?.clientName?.toLowerCase() || "";
        const matter = e.resource?.matterTitle?.toLowerCase() || "";
        return title.includes(q) || client.includes(q) || matter.includes(q);
      })
      .sort((a, b) => a.start.getTime() - b.start.getTime())
      .slice(0, 20);
  }, [events, search, typeFilter]);

  const handleQuickAdd = async () => {
    if (!title.trim()) return;
    await onQuickAdd({ title: title.trim(), date, startTime, durationMins, type, clientId: clientId !== 'none' ? clientId : undefined, matterId: matterId !== 'none' ? matterId : undefined });
    setTitle("");
  };

  return (
    <div className="compact-section">
      <Card>
        <CardContent className="p-2 grid gap-2 sm:grid-cols-5">
          <label className="sr-only" htmlFor="quick-title">Title</label>
          <Input id="quick-title" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} className="min-h-[44px]" />
          <label className="sr-only" htmlFor="quick-date">Date</label>
          <Input id="quick-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="min-h-[44px]" />
          <label className="sr-only" htmlFor="quick-time">Start Time</label>
          <Input id="quick-time" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="min-h-[44px]" />
          <label className="sr-only" htmlFor="quick-duration">Duration (mins)</label>
          <Input id="quick-duration" type="number" min={5} step={5} value={durationMins} onChange={(e) => setDurationMins(parseInt(e.target.value || "30", 10))} className="min-h-[44px]" />
          <div>
            <label className="sr-only" htmlFor="quick-type">Type</label>
            <select id="quick-type" aria-label="Type" className="min-h-[44px] border rounded px-2 py-2 w-full bg-background text-foreground" value={type} onChange={(e) => setType(e.target.value)}>
              {APPOINTMENT_TYPES.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>
          {/* Optional client/matter pickers when provided */}
          {clients.length > 0 && (
            <div>
              <label className="sr-only" htmlFor="quick-client">Client (optional)</label>
              <select id="quick-client" aria-label="Client (optional)" className="min-h-[44px] border rounded px-2 py-2 w-full bg-background text-foreground" value={clientId} onChange={(e) => setClientId(e.target.value)}>
                <option value="none">None</option>
                {clients.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          )}
          {matters.length > 0 && (
            <div>
              <label className="sr-only" htmlFor="quick-matter">Matter (optional)</label>
              <select id="quick-matter" aria-label="Matter (optional)" className="min-h-[44px] border rounded px-2 py-2 w-full bg-background text-foreground" value={matterId} onChange={(e) => setMatterId(e.target.value)}>
                <option value="none">None</option>
                {matters.map(m => (
                  <option key={m.id} value={m.id}>{m.title}</option>
                ))}
              </select>
            </div>
          )}

          <div className="sm:col-span-5 flex justify-end">
            <Button onClick={handleQuickAdd} className="min-h-[44px]">Add</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-2 grid gap-2 sm:grid-cols-3">
          <Input aria-label="Search appointments" placeholder="Search title, client, matter" value={search} onChange={(e) => setSearch(e.target.value)} className="min-h-[44px]" />
          <div>
            <label className="sr-only" htmlFor="filter-type">Filter by type</label>
            <select id="filter-type" aria-label="Filter by type" className="min-h-[44px] border rounded px-2 py-2 w-full bg-background text-foreground" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
              <option value="all">All types</option>
              {APPOINTMENT_TYPES.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      <div className="compact-list">
        {upcoming.length === 0 && (
          <p className="text-sm text-muted-foreground">No upcoming appointments.</p>
        )}
        {upcoming.map(ev => (
          <Card key={ev.id} className="cursor-pointer compact-interactive" onClick={() => onSelectEvent(ev.id)}>
            <CardContent className="p-2 flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <div className="font-medium text-sm truncate">{ev.title}</div>
                <div className="text-xs text-muted-foreground">
                  {ev.start.toLocaleDateString()} • {ev.start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {ev.end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
              <div className="text-xs text-muted-foreground flex-shrink-0">{ev.resource?.type ?? ''}</div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export default SimpleCalendar;
