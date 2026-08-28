import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";

export function useMatters() {
  const matters = useQuery(api.matters.getAll);
  return { matters: matters ?? [], isLoading: matters === undefined };
}

export function useMatter(id: Id<"matters"> | undefined) {
  const matter = useQuery(api.matters.getById, id ? { id } : "skip");
  return { matter, isLoading: matter === undefined };
}

export function useMattersByClient(clientId: Id<"clients"> | undefined) {
  const matters = useQuery(
    api.matters.getByClient,
    clientId ? { clientId } : "skip"
  );
  return { matters: matters ?? [], isLoading: matters === undefined };
}

export function useMatterMutations() {
  const create = useMutation(api.matters.create);
  const update = useMutation(api.matters.update);
  const close = useMutation(api.matters.close);
  const deleteMatter = useMutation(api.matters.deleteMatter);
  return { create, update, close, deleteMatter };
}
