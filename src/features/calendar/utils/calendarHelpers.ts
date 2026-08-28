import { Doc } from "@convex/_generated/dataModel";

export interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  resource?: {
    type: string;
    clientId?: string;
    matterId?: string;
    clientName?: string;
    matterTitle?: string;
    location?: string;
    attendees?: string;
    notes?: string;
    customColor?: string;
  };
}

export const APPOINTMENT_TYPES = [
  { label: "Client Meeting", value: "client_meeting", color: "#b8952a" },
  { label: "Court Hearing", value: "court_hearing", color: "#1a2744" },
  { label: "Deposition", value: "deposition", color: "#d4af55" },
  { label: "Internal Meeting", value: "internal_meeting", color: "#2e7d32" },
  { label: "Phone Call", value: "phone_call", color: "#6b7280" },
  { label: "Document Review", value: "document_review", color: "#c0392b" },
  { label: "Consultation", value: "consultation", color: "#1a2744" },
  { label: "Other", value: "other", color: "#6b7280" },
] as const;

export const EVENT_TYPE_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  court_hearing: { bg: "#1a2744", border: "#0f172a", text: "#ffffff" }, // Navy
  client_meeting: { bg: "#b8952a", border: "#9a7b1f", text: "#ffffff" }, // Gold
  deposition: { bg: "#d4af55", border: "#b8952a", text: "#ffffff" }, // Light gold
  internal_meeting: { bg: "#2e7d32", border: "#1b5e20", text: "#ffffff" }, // Green
  phone_call: { bg: "#6b7280", border: "#4b5563", text: "#ffffff" }, // Gray
  document_review: { bg: "#c0392b", border: "#a93226", text: "#ffffff" }, // Red
  consultation: { bg: "#1a2744", border: "#0f172a", text: "#ffffff" }, // Navy
  other: { bg: "#6b7280", border: "#4b5563", text: "#ffffff" }, // Gray
};

export const getTypeColor = (type?: string) =>
  APPOINTMENT_TYPES.find((t) => t.value === type)?.color || EVENT_TYPE_COLORS.other.bg;

export const getTypeLabel = (type?: string) =>
  APPOINTMENT_TYPES.find((t) => t.value === type)?.label || "Other";

export const transformAppointmentToEvent = (
  appointment: Doc<"appointments">,
  clients?: Doc<"clients">[],
  matters?: Doc<"matters">[]
): CalendarEvent => {
  const client = clients?.find((c) => c._id === appointment.clientId);
  const matter = matters?.find((m) => m._id === appointment.matterId);

  return {
    id: appointment._id,
    title: appointment.title ?? "Untitled",
    start: new Date(appointment.start),
    end: new Date(appointment.end),
    resource: {
      type: appointment.type ?? "other",
      clientId: appointment.clientId,
      matterId: appointment.matterId,
      clientName: client?.name,
      matterTitle: matter?.title,
      location: appointment.location,
      attendees: appointment.attendees.join(", "),
      notes: appointment.notes,
      customColor: appointment.color,
    },
  };
};

/* ------------------------------ date helpers ----------------------------- */

/** Local-timezone yyyy-MM-dd for <input type="date"> (toISOString would shift the day). */
export const toDateInputValue = (date: Date): string => {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/** Local-timezone HH:mm for <input type="time">. */
export const toTimeInputValue = (date: Date): string =>
  `${`${date.getHours()}`.padStart(2, "0")}:${`${date.getMinutes()}`.padStart(2, "0")}`;

/** Add minutes to an HH:mm string, clamped to 23:59 so it stays a valid time value. */
export const addMinutesToTime = (time: string, minutesToAdd: number): string => {
  const [hours, mins] = time.split(":").map(Number);
  const total = Math.min(hours * 60 + mins + minutesToAdd, 23 * 60 + 59);
  return `${Math.floor(total / 60)}`.padStart(2, "0") + `:${total % 60}`.padStart(2, "0");
};

/* --------------------------- filtering / lists ---------------------------- */

export const detectConflicts = (
  events: CalendarEvent[]
): Array<{ first: CalendarEvent; second: CalendarEvent }> => {
  const conflicts: Array<{ first: CalendarEvent; second: CalendarEvent }> = [];
  const sorted = [...events].sort((a, b) => a.start.getTime() - b.start.getTime());
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      if (sorted[j].start >= sorted[i].end) break; // sorted by start — no further overlap
      if (sorted[i].start < sorted[j].end) {
        conflicts.push({ first: sorted[i], second: sorted[j] });
      }
    }
  }
  return conflicts;
};

export const getUpcomingEvents = (
  events: CalendarEvent[],
  limit: number = 20
): CalendarEvent[] => {
  const now = new Date();
  return [...events]
    .filter((e) => e.end >= now)
    .sort((a, b) => a.start.getTime() - b.start.getTime())
    .slice(0, limit);
};

export const filterEvents = (
  events: CalendarEvent[],
  searchQuery: string,
  typeFilter: string
): CalendarEvent[] => {
  return events.filter((event) => {
    if (typeFilter !== "all" && event.resource?.type !== typeFilter) {
      return false;
    }

    if (searchQuery) {
      const query = searchQuery.trim().toLowerCase();
      if (!query) return true;
      const title = event.title?.toLowerCase() || "";
      const client = event.resource?.clientName?.toLowerCase() || "";
      const matter = event.resource?.matterTitle?.toLowerCase() || "";
      const location = event.resource?.location?.toLowerCase() || "";
      return (
        title.includes(query) ||
        client.includes(query) ||
        matter.includes(query) ||
        location.includes(query)
      );
    }

    return true;
  });
};
