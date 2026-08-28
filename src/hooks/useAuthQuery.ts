import { useAuth } from "@clerk/clerk-react";
import { useQuery } from "convex/react";
import type { FunctionReference } from "convex/server";

export function useAuthQuery<Args extends Record<string, unknown>, ReturnType>(
  query: FunctionReference<"query", "public", Args, ReturnType>,
  buildArgs: (userId: string) => Args
) {
  const { userId } = useAuth();
  // Erase generics at the call site so Convex's conditional rest-args tuple
  // resolves monomorphically; "skip" keeps auth-scoped queries idle when
  // signed out.
  const result = useQuery(
    query as FunctionReference<"query", "public", Record<string, unknown>, ReturnType>,
    userId ? buildArgs(userId) : ("skip" as const)
  );
  return result;
}
