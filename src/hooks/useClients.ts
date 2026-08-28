import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";

export function useClients() {
  const clients = useQuery(api.clients.list);
  return { clients: clients ?? [], isLoading: clients === undefined };
}

export function useClient(id: Id<"clients"> | undefined) {
  const client = useQuery(api.clients.getById, id ? { id } : "skip");
  return { client, isLoading: client === undefined };
}

export function useClientMutations() {
  const create = useMutation(api.clients.create);
  const update = useMutation(api.clients.update);
  const deleteClient = useMutation(api.clients.deleteClient);
  return { create, update, deleteClient };
}
