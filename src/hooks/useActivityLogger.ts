import { useEffect, useRef, useCallback } from "react";
import { useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { useAuth } from "@clerk/clerk-react";
// Generate or retrieve session ID
const getSessionId = () => {
  let sessionId = sessionStorage.getItem("ai-agent-session-id");
  if (!sessionId) {
    // Generate a simple UUID-like string
    sessionId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem("ai-agent-session-id", sessionId);
  }
  return sessionId;
};

export function useActivityLogger(pageName: string) {
  const { userId } = useAuth();
  const logActivity = useMutation(api.activityLogs.logActivity);
  const pageStartTime = useRef<number>(Date.now());
  const sessionId = useRef<string>(getSessionId());

  // Log page view on mount
  useEffect(() => {
    if (!userId) return;

    const sid = sessionId.current;
    pageStartTime.current = Date.now();

    logActivity({
      sessionId: sid,
      activityType: "page_view",
      page: pageName,
      action: "Viewed",
      metadata: {
        userAgent: navigator.userAgent,
        screenSize: `${window.innerWidth}x${window.innerHeight}`,
      },
    }).catch(console.error);

    // Log page exit with duration
    return () => {
      const duration = Date.now() - pageStartTime.current;
      logActivity({
          sessionId: sid,
        activityType: "page_view",
        page: pageName,
        action: "Exited",
        duration,
      }).catch(console.error);
    };
  }, [userId, pageName, logActivity]);

  // Helper to log data creation
  const logCreate = useCallback(
    (entityType: string, entityId: string, entityName: string, metadata?: Record<string, unknown>) => {
      if (!userId) return;
      
      logActivity({
          sessionId: sessionId.current,
        activityType: "data_create",
        entityType,
        entityId,
        entityName,
        page: pageName,
        action: `Created ${entityType}`,
        metadata,
      }).catch(console.error);
    },
    [userId, pageName, logActivity]
  );

  // Helper to log data update
  const logUpdate = useCallback(
    (entityType: string, entityId: string, entityName: string, metadata?: Record<string, unknown>) => {
      if (!userId) return;
      
      logActivity({
          sessionId: sessionId.current,
        activityType: "data_update",
        entityType,
        entityId,
        entityName,
        page: pageName,
        action: `Updated ${entityType}`,
        metadata,
      }).catch(console.error);
    },
    [userId, pageName, logActivity]
  );

  // Helper to log data deletion
  const logDelete = useCallback(
    (entityType: string, entityId: string, entityName: string, metadata?: Record<string, unknown>) => {
      if (!userId) return;
      
      logActivity({
          sessionId: sessionId.current,
        activityType: "data_delete",
        entityType,
        entityId,
        entityName,
        page: pageName,
        action: `Deleted ${entityType}`,
        metadata,
      }).catch(console.error);
    },
    [userId, pageName, logActivity]
  );

  // Helper to log custom action
  const logAction = useCallback(
    (action: string, metadata?: Record<string, unknown>) => {
      if (!userId) return;
      
      logActivity({
          sessionId: sessionId.current,
        activityType: "action",
        page: pageName,
        action,
        metadata,
      }).catch(console.error);
    },
    [userId, pageName, logActivity]
  );

  // Helper to log search
  const logSearch = useCallback(
    (searchQuery: string, resultsCount?: number) => {
      if (!userId) return;
      
      logActivity({
          sessionId: sessionId.current,
        activityType: "search",
        page: pageName,
        action: "Searched",
        metadata: { query: searchQuery, resultsCount },
      }).catch(console.error);
    },
    [userId, pageName, logActivity]
  );

  // Helper to log filter
  const logFilter = useCallback(
    (filterName: string, filterValue: unknown) => {
      if (!userId) return;
      
      logActivity({
          sessionId: sessionId.current,
        activityType: "filter",
        page: pageName,
        action: "Applied Filter",
        metadata: { filter: filterName, value: filterValue },
      }).catch(console.error);
    },
    [userId, pageName, logActivity]
  );

  return {
    logCreate,
    logUpdate,
    logDelete,
    logAction,
    logSearch,
    logFilter,
  };
}
