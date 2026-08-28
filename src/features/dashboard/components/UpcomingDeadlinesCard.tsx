import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Calendar, Clock, Briefcase, Gavel, FileText, User } from "lucide-react";
import { Link } from "react-router-dom";
import { format } from "date-fns";

export const UpcomingDeadlinesCard = () => {
  const tasks = useQuery(api.tasks.list);
  const matters = useQuery(api.matters.getAll);
  const appointments = useQuery(api.appointments.list);

  const now = new Date();
  const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const upcomingDeadlines = [
    ...(tasks?.filter((task) => {
      if (task.status === "completed") return false;
      const dueDate = new Date(task.dueDate);
      return dueDate >= now && dueDate <= sevenDaysFromNow;
    }).map((task) => ({
      id: task._id,
      title: task.title,
      date: task.dueDate,
      type: "task" as const,
      priority: task.priority,
      matterId: task.matterId,
    })) || []),
    ...(appointments?.filter((apt) => {
      const aptDate = new Date(apt.start);
      return aptDate >= now && aptDate <= sevenDaysFromNow;
    }).map((apt) => ({
      id: apt._id,
      title: apt.title,
      date: apt.start,
      type: "appointment" as const,
      appointmentType: apt.type,
      isHearing: (apt as { isHearing?: boolean }).isHearing === true,
      matterId: apt.matterId,
    })) || []),
  ]
    .sort((a, b) => a.date - b.date)
    .slice(0, 8);

  const getMatterTitle = (matterId?: string) => {
    if (!matterId) return null;
    return matters?.find((m) => m._id === matterId)?.title;
  };

  const eventIcon = (deadline: (typeof upcomingDeadlines)[0]) => {
    if (deadline.type === "task") {
      return { Icon: FileText, className: "legal-event-icon legal-event-icon--deadline" };
    }
    const aptType = deadline.type === "appointment" ? deadline.appointmentType : "";
    if (
      deadline.isHearing ||
      aptType?.toLowerCase().includes("hearing")
    ) {
      return { Icon: Gavel, className: "legal-event-icon legal-event-icon--hearing" };
    }
    return { Icon: User, className: "legal-event-icon legal-event-icon--meeting" };
  };

  return (
    <section className="legal-panel h-full flex flex-col">
      <header className="legal-panel-header">
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5" style={{ color: "var(--color-accent)" }} />
          <h2 className="legal-panel-title">Upcoming Events</h2>
        </div>
        <Link to="/calendar" className="legal-link-gold">
          View all
        </Link>
      </header>

      <div className="legal-panel-body flex-1">
        {upcomingDeadlines.length === 0 ? (
          <div className="text-center py-4" style={{ color: "var(--color-text-secondary)" }}>
            <Calendar className="h-10 w-10 mx-auto mb-2 opacity-25" />
            <p className="text-sm">No events in the next 7 days</p>
            <p className="text-xs mt-1">You&apos;re all caught up!</p>
          </div>
        ) : (
          upcomingDeadlines.map((deadline) => {
            const matterTitle = getMatterTitle(deadline.matterId);
            const { Icon, className } = eventIcon(deadline);

            return (
              <article key={deadline.id} className="legal-event-row">
                <div className={className}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate" style={{ color: "var(--color-text-primary)" }}>
                    {deadline.title}
                  </p>
                  {matterTitle && (
                    <p
                      className="text-xs truncate flex items-center gap-1 mt-0.5"
                      style={{ color: "var(--color-text-secondary)" }}
                    >
                      <Briefcase className="h-3 w-3 shrink-0" />
                      {matterTitle}
                    </p>
                  )}
                  <p
                    className="text-xs mt-0.5 flex items-center gap-1"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    <Clock className="h-3 w-3 shrink-0" />
                    {format(new Date(deadline.date), "MMM d, h:mm a")}
                  </p>
                  {deadline.type === "task" && deadline.priority === "high" && (
                    <span className="legal-badge legal-badge--overdue mt-1">High Priority</span>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>

      <footer className="legal-panel-footer">
        <Link to="/calendar" className="legal-link-gold">
          View Calendar ?
        </Link>
      </footer>
    </section>
  );
};


