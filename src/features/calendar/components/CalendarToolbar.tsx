import { Grid, List, Search } from "lucide-react";
import { APPOINTMENT_TYPES } from "../utils/calendarHelpers";

interface CalendarToolbarProps {
  view: "calendar" | "list";
  calendarView?: "dayGridMonth" | "timeGridWeek" | "timeGridDay";
  onViewChange: (view: "calendar" | "list") => void;
  onCalendarViewChange?: (view: "dayGridMonth" | "timeGridWeek" | "timeGridDay") => void;
  search: string;
  onSearchChange: (value: string) => void;
  typeFilter: string;
  onTypeFilterChange: (value: string) => void;
}

export const CalendarToolbar = ({
  view,
  calendarView,
  onViewChange,
  onCalendarViewChange,
  search,
  onSearchChange,
  typeFilter,
  onTypeFilterChange,
}: CalendarToolbarProps) => {
  return (
    <div className="legal-panel legal-panel--static">
      <div className="flex flex-col gap-2 p-2 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {/* Main view switch */}
          <div className="legal-tabs-minimal">
            <button
              type="button"
              data-active={view === "calendar"}
              onClick={() => onViewChange("calendar")}
              aria-pressed={view === "calendar"}
              className="flex items-center gap-1.5"
            >
              <Grid className="h-4 w-4" />
              <span className="hidden sm:inline">Calendar</span>
            </button>
            <button
              type="button"
              data-active={view === "list"}
              onClick={() => onViewChange("list")}
              aria-pressed={view === "list"}
              className="flex items-center gap-1.5"
            >
              <List className="h-4 w-4" />
              <span className="hidden sm:inline">List</span>
            </button>
          </div>

          {/* Calendar granularity */}
          {view === "calendar" && calendarView && onCalendarViewChange && (
            <div className="legal-tabs-minimal">
              <button
                type="button"
                data-active={calendarView === "dayGridMonth"}
                onClick={() => onCalendarViewChange("dayGridMonth")}
                aria-pressed={calendarView === "dayGridMonth"}
              >
                Month
              </button>
              <button
                type="button"
                data-active={calendarView === "timeGridWeek"}
                onClick={() => onCalendarViewChange("timeGridWeek")}
                aria-pressed={calendarView === "timeGridWeek"}
              >
                Week
              </button>
              <button
                type="button"
                data-active={calendarView === "timeGridDay"}
                onClick={() => onCalendarViewChange("timeGridDay")}
                aria-pressed={calendarView === "timeGridDay"}
              >
                Day
              </button>
            </div>
          )}
        </div>

        {/* Shared search + filter — applies to both views */}
        <div className="grid gap-2 sm:grid-cols-2 lg:w-auto lg:min-w-[24rem] lg:max-w-md lg:flex-1">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
              style={{ color: "var(--color-text-secondary)" }}
            />
            <input
              type="search"
              aria-label="Search appointments"
              placeholder="Search title, client, matter…"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              className="min-h-[38px] w-full border border-border bg-background py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
            />
          </div>
          <select
            aria-label="Filter by type"
            className="min-h-[38px] w-full border border-border bg-background px-3 py-2 text-sm font-medium text-text-primary focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
            value={typeFilter}
            onChange={(e) => onTypeFilterChange(e.target.value)}
          >
            <option value="all">All types</option>
            {APPOINTMENT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};
