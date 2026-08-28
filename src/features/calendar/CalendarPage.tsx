import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Calendar as CalendarIcon, Plus } from "lucide-react";
import { Id } from "@convex/_generated/dataModel";
import { motion, MotionConfig, type Variants } from "framer-motion";
import { LegalPageShell } from "@/components/layout/LegalPageShell";
import { useAppointments } from "./hooks/useAppointments";
import type { AppointmentFormData } from "./hooks/useAppointments";
import { transformAppointmentToEvent, filterEvents, getUpcomingEvents } from "./utils/calendarHelpers";
import { CalendarToolbar } from "./components/CalendarToolbar";
import { QuickAddForm } from "./components/QuickAddForm";
import { AppointmentListView } from "./components/AppointmentListView";
import { AppointmentCalendarView } from "./components/AppointmentCalendarView";
import { AppointmentDialog } from "./components/AppointmentDialog";
import { useIsMobile } from "@/hooks/use-mobile";
import "./calendar.css";

const containerVariants: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.08, delayChildren: 0.05 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.21, 0.47, 0.32, 0.98] },
  },
};

const CalendarPage = () => {
  const isMobile = useIsMobile();

  const [mainView, setMainView] = useState<"calendar" | "list">(isMobile ? "list" : "calendar");
  const [calendarView, setCalendarView] = useState<"dayGridMonth" | "timeGridWeek" | "timeGridDay">("dayGridMonth");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<Id<"appointments"> | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const {
    appointments,
    clients,
    matters,
    createAppointment,
    updateAppointment,
    rescheduleAppointment,
    deleteAppointment,
  } = useAppointments();

  const events = useMemo(() => {
    if (!appointments) return [];
    return appointments.map((apt) => transformAppointmentToEvent(apt, clients, matters));
  }, [appointments, clients, matters]);

  // Shared search/type filter applies to both the calendar and the list.
  const filteredEvents = useMemo(
    () => filterEvents(events, search, typeFilter),
    [events, search, typeFilter]
  );

  const upcomingCount = useMemo(
    () => getUpcomingEvents(filteredEvents).length,
    [filteredEvents]
  );

  const selectedAppointment = useMemo(() => {
    if (!selectedAppointmentId || !appointments) return null;
    return appointments.find((apt) => apt._id === selectedAppointmentId) || null;
  }, [selectedAppointmentId, appointments]);

  const handleSelectEvent = (eventId: string) => {
    setSelectedAppointmentId(eventId as Id<"appointments">);
    setDialogOpen(true);
  };

  const handleDialogSubmit = async (data: AppointmentFormData) => {
    if (selectedAppointmentId) {
      await updateAppointment(selectedAppointmentId, data);
    } else {
      await createAppointment(data);
    }
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setSelectedAppointmentId(null);
  };

  const handleNewAppointment = () => {
    setSelectedAppointmentId(null);
    setSelectedDate(null);
    setDialogOpen(true);
  };

  const handleDateClick = (date: Date) => {
    setSelectedAppointmentId(null);
    setSelectedDate(date);
    setDialogOpen(true);
  };

  return (
    <LegalPageShell
      className="legal-emerald"
      title="Calendar"
      description={`${upcomingCount} upcoming appointment${upcomingCount === 1 ? "" : "s"} · ${events.length} total`}
      icon={CalendarIcon}
      headerActions={
        <Button type="button" className="legal-btn-primary border-0 h-9" onClick={handleNewAppointment}>
          <Plus className="h-4 w-4 mr-2" />
          New appointment
        </Button>
      }
    >
      <MotionConfig reducedMotion="user">
        <motion.div variants={containerVariants} initial="hidden" animate="show">
          <motion.div variants={itemVariants}>
            <QuickAddForm clients={clients} matters={matters} onAdd={createAppointment} />
          </motion.div>

          <motion.div variants={itemVariants}>
            <CalendarToolbar
              view={mainView}
              calendarView={calendarView}
              onViewChange={setMainView}
              onCalendarViewChange={setCalendarView}
              search={search}
              onSearchChange={setSearch}
              typeFilter={typeFilter}
              onTypeFilterChange={setTypeFilter}
            />
          </motion.div>

          <motion.section variants={itemVariants} className="legal-panel legal-panel--static">
            {mainView === "list" ? (
              <div className="p-2">
                <AppointmentListView events={filteredEvents} onSelectEvent={handleSelectEvent} />
              </div>
            ) : (
              <div className="p-2">
                <AppointmentCalendarView
                  events={filteredEvents}
                  view={calendarView}
                  onSelectEvent={handleSelectEvent}
                  onDateClick={handleDateClick}
                  onEventDrop={rescheduleAppointment}
                  onEventResize={rescheduleAppointment}
                />
              </div>
            )}
          </motion.section>
        </motion.div>
      </MotionConfig>

      <AppointmentDialog
        isOpen={dialogOpen}
        onClose={handleDialogClose}
        editingAppointment={selectedAppointment}
        preselectedDate={selectedDate}
        clients={clients}
        matters={matters}
        onSubmit={handleDialogSubmit}
        onDelete={selectedAppointmentId ? deleteAppointment : undefined}
      />
    </LegalPageShell>
  );
};

export default CalendarPage;
