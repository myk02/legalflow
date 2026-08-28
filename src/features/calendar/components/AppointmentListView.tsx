import { useMemo } from "react";
import { CalendarClock, ChevronRight, Clock, MapPin, User, Briefcase } from "lucide-react";
import { CalendarEvent, getTypeColor, getTypeLabel, getUpcomingEvents } from "../utils/calendarHelpers";

interface AppointmentListViewProps {
  events: CalendarEvent[];
  onSelectEvent: (eventId: string) => void;
}

export const AppointmentListView = ({ events, onSelectEvent }: AppointmentListViewProps) => {
  const upcoming = useMemo(() => getUpcomingEvents(events, 50), [events]);

  const grouped = useMemo(() => {
    const groups = new Map<string, CalendarEvent[]>();
    for (const event of upcoming) {
      const key = event.start.toDateString();
      const list = groups.get(key);
      if (list) {
        list.push(event);
      } else {
        groups.set(key, [event]);
      }
    }
    return [...groups.entries()];
  }, [upcoming]);

  const formatDayLabel = (dateKey: string) => {
    const date = new Date(dateKey);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const target = new Date(date);
    target.setHours(0, 0, 0, 0);

    if (target.getTime() === today.getTime()) return "Today";
    if (target.getTime() === tomorrow.getTime()) return "Tomorrow";
    return date.toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <div className="legal-panel legal-panel--static legal-list-panel">
      <div className="flex items-center justify-between border-b px-3 py-2" style={{ borderColor: "var(--color-border)" }}>
        <h3 className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>
          Upcoming appointments
        </h3>
        <span className="text-xs tabular-nums" style={{ color: "var(--color-text-secondary)" }}>
          {upcoming.length} shown
        </span>
      </div>

      {grouped.length === 0 ? (
        <div className="legal-empty">
          <CalendarClock className="mx-auto mb-2 h-6 w-6 opacity-40" aria-hidden />
          <p>No upcoming appointments match.</p>
        </div>
      ) : (
        <div>
          {grouped.map(([dayKey, dayEvents]) => (
            <section key={dayKey}>
              <div
                className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider"
                style={{ background: "var(--color-bg)", color: "var(--color-text-secondary)" }}
              >
                {formatDayLabel(dayKey)}
              </div>
              <ul className="legal-list">
                {dayEvents.map((event) => {
                  const typeColor = event.resource?.customColor || getTypeColor(event.resource?.type);

                  return (
                    <li key={event.id}>
                      <button
                        type="button"
                        onClick={() => onSelectEvent(event.id)}
                        className="legal-event-row w-full cursor-pointer text-left transition-colors hover:bg-[var(--color-bg)]"
                        style={{ borderLeft: `3px solid ${typeColor}`, paddingLeft: "0.875rem" }}
                      >
                        <div className="min-w-0 flex-1">
                          {/* Title + type */}
                          <div className="mb-1 flex flex-wrap items-center gap-2">
                            <span className="legal-list-row-title">{event.title}</span>
                            <span
                              className="legal-badge"
                              style={{ backgroundColor: typeColor, color: "#FFFFFF" }}
                            >
                              {getTypeLabel(event.resource?.type)}
                            </span>
                          </div>

                          {/* Time */}
                          <div className="flex items-center gap-1.5 text-xs" style={{ color: "var(--color-text-secondary)" }}>
                            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden />
                            {event.start.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: true })}
                            {" – "}
                            {event.end.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: true })}
                          </div>

                          {/* Client / matter / location */}
                          {(event.resource?.clientName || event.resource?.matterTitle || event.resource?.location) && (
                            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs" style={{ color: "var(--color-text-secondary)" }}>
                              {event.resource?.clientName && (
                                <span className="inline-flex min-w-0 items-center gap-1">
                                  <User className="h-3 w-3 shrink-0" style={{ color: "var(--color-accent)" }} aria-hidden />
                                  <span className="truncate">{event.resource.clientName}</span>
                                </span>
                              )}
                              {event.resource?.matterTitle && (
                                <span className="inline-flex min-w-0 items-center gap-1">
                                  <Briefcase className="h-3 w-3 shrink-0" style={{ color: "var(--color-accent)" }} aria-hidden />
                                  <span className="truncate">{event.resource.matterTitle}</span>
                                </span>
                              )}
                              {event.resource?.location && (
                                <span className="inline-flex min-w-0 items-center gap-1">
                                  <MapPin className="h-3 w-3 shrink-0" aria-hidden />
                                  <span className="truncate">{event.resource.location}</span>
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                        <ChevronRight className="mt-1 h-4 w-4 shrink-0" style={{ color: "var(--color-text-secondary)" }} aria-hidden />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
