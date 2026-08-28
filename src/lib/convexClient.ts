import { ConvexReactClient } from "convex/react";
import { convexUrl } from "./config";

let client: ConvexReactClient | null = null;

export const getConvexClient = (): ConvexReactClient | null => {
  if (!client && convexUrl) {
    client = new ConvexReactClient(convexUrl);
  }
  return client;
};
