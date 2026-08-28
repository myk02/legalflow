import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";

export function useInvoices() {
  const invoices = useQuery(api.invoices.list);
  return { invoices: invoices ?? [], isLoading: invoices === undefined };
}

export function useTimeEntries() {
  const timeEntries = useQuery(api.timeEntries.list);
  return { timeEntries: timeEntries ?? [], isLoading: timeEntries === undefined };
}

export function useTimeEntriesByMatter(matterId: Id<"matters"> | undefined) {
  const entries = useQuery(
    api.timeEntries.getByMatter,
    matterId ? { matterId } : "skip"
  );
  return { entries: entries ?? [], isLoading: entries === undefined };
}

export function useInvoiceMutations() {
  const create = useMutation(api.invoices.create);
  return { create };
}

export function useTimeEntryMutations() {
  const create = useMutation(api.timeEntries.create);
  return { create };
}
