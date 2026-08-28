import { useEffect } from "react";
import { useMutation } from "convex/react";
import { api } from "@convex/_generated/api";

/**
 * Hook to automatically track recently accessed items
 * Call this in detail pages (e.g., MatterDetail, ClientDetail)
 */
export const useTrackRecentItem = (
  itemType: "matter" | "client" | "document",
  itemId: string | undefined,
  itemTitle: string | undefined
) => {
  const trackRecentItem = useMutation(api.userPreferences.trackRecentItem);

  useEffect(() => {
    if (itemId && itemTitle) {
      // Debounce the tracking to avoid excessive calls
      const timeoutId = setTimeout(() => {
        trackRecentItem({
          itemType,
          itemId,
          itemTitle,
        }).catch((error) => {
          console.error("Failed to track recent item:", error);
        });
      }, 1000);

      return () => clearTimeout(timeoutId);
    }
  }, [itemId, itemTitle, itemType, trackRecentItem]);
};
