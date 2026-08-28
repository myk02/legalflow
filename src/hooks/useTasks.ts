import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";

export function useTasks() {
  const tasks = useQuery(api.tasks.list);
  return { tasks: tasks ?? [], isLoading: tasks === undefined };
}

export function useTasksByMatter(matterId: Id<"matters"> | undefined) {
  const tasks = useQuery(
    api.tasks.listByMatter,
    matterId ? { matterId } : "skip"
  );
  return { tasks: tasks ?? [], isLoading: tasks === undefined };
}

export function useTaskMutations() {
  const create = useMutation(api.tasks.create);
  const update = useMutation(api.tasks.update);
  return { create, update };
}
