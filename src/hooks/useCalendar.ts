import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";

export function useAppointments() {
  const appointments = useQuery(api.appointments.list);
  return { appointments: appointments ?? [], isLoading: appointments === undefined };
}
