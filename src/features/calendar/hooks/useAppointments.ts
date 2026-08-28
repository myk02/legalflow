import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Id } from "@convex/_generated/dataModel";
import { useToast } from "@/hooks/use-toast";
import { useActivityLogger } from "@/hooks/useActivityLogger";

export interface AppointmentFormData {
  title: string;
  type: string;
  clientId?: string;
  matterId?: string;
  date: string;
  startTime: string;
  endTime: string;
  location?: string;
  attendees?: string;
  notes?: string;
  sendConfirmation?: boolean;
  sendUpdateNotification?: boolean;
}

const toTimestamp = (date: string, time: string) => new Date(`${date}T${time}`).getTime();

const parseAttendees = (attendees?: string) =>
  attendees
    ?.split(",")
    .map((attendee) => attendee.trim())
    .filter(Boolean) ?? [];

export const useAppointments = () => {
  const { toast } = useToast();
  const { logCreate, logUpdate, logDelete } = useActivityLogger("Calendar");

  // Queries
  const appointments = useQuery(api.appointments.list);
  const clients = useQuery(api.clients.list);
  const matters = useQuery(api.matters.getAll);

  // Mutations
  const createAppointmentMutation = useMutation(api.appointments.create);
  const updateAppointmentMutation = useMutation(api.appointments.update);
  const deleteAppointmentMutation = useMutation(api.appointments.delete_);

  const buildBasePayload = (data: AppointmentFormData) => ({
    title: data.title,
    type: data.type,
    clientId: data.clientId as Id<"clients"> | undefined,
    matterId: data.matterId as Id<"matters"> | undefined,
    start: toTimestamp(data.date, data.startTime),
    end: toTimestamp(data.date, data.endTime),
    location: data.location || undefined,
    attendees: parseAttendees(data.attendees),
    notes: data.notes || undefined,
  });

  // The backend exposes the email flag on create as `sendConfirmation` and
  // on update as `sendUpdateNotification` — keep the payloads strict.
  const handleCreate = async (data: AppointmentFormData) => {
    try {
      const id = await createAppointmentMutation({
        ...buildBasePayload(data),
        sendConfirmation: data.sendConfirmation ?? false,
      });

      logCreate("appointment", id, data.title);
      toast({
        title: "Success",
        description: "Appointment created successfully",
      });
      return id;
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create appointment",
        variant: "destructive",
      });
      throw error;
    }
  };

  const handleUpdate = async (id: Id<"appointments">, data: AppointmentFormData) => {
    try {
      await updateAppointmentMutation({
        id,
        ...buildBasePayload(data),
        sendUpdateNotification: data.sendUpdateNotification ?? false,
      });

      logUpdate("appointment", id, data.title);
      toast({
        title: "Success",
        description: "Appointment updated successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update appointment",
        variant: "destructive",
      });
      throw error;
    }
  };

  /** Move/resize an appointment from drag & drop — partial timestamp update only. */
  const rescheduleAppointment = async (
    id: Id<"appointments">,
    start: Date,
    end: Date
  ) => {
    try {
      await updateAppointmentMutation({
        id,
        start: start.getTime(),
        end: end.getTime(),
      });

      logUpdate("appointment", id, "Rescheduled");
      toast({ title: "Appointment rescheduled" });
    } catch (error) {
      toast({
        title: "Could not reschedule",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive",
      });
      throw error;
    }
  };

  const handleDelete = async (id: Id<"appointments">) => {
    try {
      await deleteAppointmentMutation({ id });
      logDelete("appointment", id, "Appointment");
      toast({
        title: "Success",
        description: "Appointment deleted successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete appointment",
        variant: "destructive",
      });
      throw error;
    }
  };

  return {
    appointments,
    clients,
    matters,
    createAppointment: handleCreate,
    updateAppointment: handleUpdate,
    rescheduleAppointment,
    deleteAppointment: handleDelete,
  };
};
