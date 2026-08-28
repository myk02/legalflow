import { query } from "./_generated/server";
import { getAuthInfo } from "./auth";

export const getSessionInfo = query({
  args: {},
  handler: async (ctx) => {
    const auth = await getAuthInfo(ctx);

    if (!auth) {
      return {
        authenticated: false,
        role: "guest" as const,
        clientId: null,
        portalAccess: false,
      };
    }

    return {
      authenticated: true,
      role: auth.role,
      clientId: auth.client?._id ?? null,
      portalAccess: auth.role === "client",
    };
  },
});
