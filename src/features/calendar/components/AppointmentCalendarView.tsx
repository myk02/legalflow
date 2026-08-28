import { useEffect, useMemo, useRef } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import type { EventClickArg, DateSelectArg, EventContentArg, EventDropArg } from "@fullcalendar/core";
import type { DateClickArg } from "@fullcalendar/interaction";
import type { EventResizeDoneArg } from "@fullcalendar/interaction";
import { AlertTriangle } from "lucide-react";
import { CalendarEvent, EVENT_TYPE_COLORS, detectConflicts } from "../utils/calendarHelpers";

interface AppointmentCalendarViewProps {
  events: CalendarEvent[];
  view: "dayGridMonth" | "timeGridWeek" | "timeGridDay";
  onSelectEvent: (eventId: string) => void;
  onDateClick: (date: Date) => void;
  /** Return a promise; rejecting it reverts the calendar to the pre-drag state. */
  onEventDrop?: (eventId: string, start: Date, end: Date) => Promise<unknown>;
  onEventResize?: (eventId: string, start: Date, end: Date) => Promise<unknown>;
}

export const AppointmentCalendarView = ({
  events,
  view,
  onSelectEvent,
  onDateClick,
  onEventDrop,
  onEventResize,
}: AppointmentCalendarViewProps) => {
  const calendarRef = useRef<FullCalendar>(null);

  // FullCalendar only reads initialView at mount — apply later changes imperatively.
  useEffect(() => {
    const api = calendarRef.current?.getApi();
    if (api && api.view.type !== view) {
      api.changeView(view);
    }
  }, [view]);

  const calendarEvents = useMemo(() => {
    return events.map((event) => {
      const eventType = event.resource?.type || "other";
      const defaultColors = EVENT_TYPE_COLORS[eventType] || EVENT_TYPE_COLORS.other;

      const customColor = event.resource?.customColor;
      const colors = customColor
        ? {
            bg: customColor,
            border: customColor,
            text: "#FFFFFF",
          }
        : defaultColors;

      const timeString = event.start.toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });

      return {
        id: event.id,
        title: event.title,
        start: event.start,
        end: event.end,
        backgroundColor: colors.bg,
        borderColor: colors.border,
        textColor: colors.text,
        extendedProps: {
          ...event.resource,
          timeString,
          eventTypeLabel: eventType.replace(/_/g, " "),
        },
      };
    });
  }, [events]);

  // Only flag conflicts between appointments still ahead of us.
  const conflicts = useMemo(() => {
    const now = new Date();
    return detectConflicts(events.filter((e) => e.end >= now));
  }, [events]);

  const handleEventClick = (info: EventClickArg) => {
    onSelectEvent(info.event.id);
  };

  const handleDateClick = (info: DateClickArg) => {
    onDateClick(info.date);
  };

  const handleDateSelect = (selectInfo: DateSelectArg) => {
    onDateClick(selectInfo.start);
  };

  const persistMove = async (
    info: EventDropArg | EventResizeDoneArg,
    eventId: string,
    start: Date,
    end: Date,
    handler?: (eventId: string, start: Date, end: Date) => Promise<unknown>
  ) => {
    if (!handler) return;
    try {
      await handler(eventId, start, end);
    } catch {
      // Mutation failed (e.g. validation or auth) — restore original placement.
      info.revert();
    }
  };

  const renderEventContent = (eventInfo: EventContentArg) => {
    const { event } = eventInfo;
    const props = event.extendedProps as {
      timeString?: string;
      clientName?: string;
      location?: string;
    };

    return (
      <div className="fc-event-content-custom">
        <div className="fc-event-title-custom font-semibold">{event.title}</div>
        <div className="fc-event-details">
          {props.timeString && (
            <div className="fc-event-time-custom text-xs opacity-90">{props.timeString}</div>
          )}
          {props.clientName && eventInfo.view.type !== "dayGridMonth" && (
            <div className="fc-event-client text-xs opacity-90">{props.clientName}</div>
          )}
          {props.location && eventInfo.view.type === "timeGridDay" && (
            <div className="fc-event-location text-xs opacity-90">{props.location}</div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-2">
      {/* Conflict Alert */}
      {conflicts.length > 0 && (
        <div
          className="legal-panel legal-panel--static"
          style={{ borderColor: "var(--color-warning)", background: "rgba(184, 149, 42, 0.06)" }}
        >
          <div className="legal-panel-body py-2">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "var(--color-warning)" }} />
              <p className="text-sm" style={{ color: "var(--color-text-primary)" }}>
                <span className="font-semibold">
                  {conflicts.length} scheduling conflict{conflicts.length > 1 ? "s" : ""}:
                </span>{" "}
                {conflicts
                  .slice(0, 3)
                  .map(({ first, second }) => `"${first.title}" & "${second.title}"`)
                  .join("; ")}
                {conflicts.length > 3 && ` +${conflicts.length - 3} more`}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* FullCalendar */}
      <div className="legal-panel legal-panel--static">
        <div className="p-1 sm:p-2">
          <div className="calendar-container">
            <FullCalendar
              ref={calendarRef}
              plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
              initialView={view}
              headerToolbar={{
                left: "prev,next today",
                center: "title",
                right: "",
              }}
              events={calendarEvents}
              editable={true}
              selectable={true}
              selectMirror={true}
              dayMaxEvents={3}
              weekends={true}
              eventClick={handleEventClick}
              dateClick={handleDateClick}
              select={handleDateSelect}
              eventDrop={(info) => {
                void persistMove(info, info.event.id, info.event.start!, info.event.end ?? info.event.start!, onEventDrop);
              }}
              eventResize={(info) => {
                void persistMove(info, info.event.id, info.event.start!, info.event.end ?? info.event.start!, onEventResize);
              }}
              height="auto"
              slotMinTime="07:00:00"
              slotMaxTime="20:00:00"
              allDaySlot={false}
              nowIndicator={true}
              eventTimeFormat={{
                hour: "2-digit",
                minute: "2-digit",
                meridiem: true,
                hour12: true,
              }}
              slotLabelFormat={{
                hour: "2-digit",
                minute: "2-digit",
                meridiem: true,
                hour12: true,
              }}
              dayHeaderFormat={{
                weekday: "short",
                day: "numeric",
              }}
              titleFormat={{
                year: "numeric",
                month: "long",
              }}
              eventDisplay="block"
              displayEventTime={true}
              displayEventEnd={false}
              eventContent={renderEventContent}
            />
          </div>

          {/* Type legend */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t px-2 py-2" style={{ borderColor: "var(--color-border)" }}>
            {Object.entries(EVENT_TYPE_COLORS).map(([type, colors]) => (
              <span key={type} className="flex items-center gap-1.5 text-xs capitalize" style={{ color: "var(--color-text-secondary)" }}>
                <span className="h-2.5 w-2.5" style={{ backgroundColor: colors.bg }} aria-hidden />
                {type.replace(/_/g, " ")}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
