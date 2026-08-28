import { query } from "./_generated/server";
import { Doc, Id } from "./_generated/dataModel";
import { requireAuth } from "./auth";

type PortalSuccess = {
  status: "ok";
  client: Doc<"clients">;
  matters: Doc<"matters">[];
  documents: Doc<"documents">[];
  invoices: Doc<"invoices">[];
  appointments: Doc<"appointments">[];
};

type PortalUnauthorized = { status: "unauthorized"; email: string | null };
type PortalMissingEmail = { status: "missingEmail" };

export type ClientPortalData = PortalSuccess | PortalUnauthorized | PortalMissingEmail;

export const getClientPortalData = query({
  args: {},
  handler: async (ctx): Promise<ClientPortalData> => {
    const auth = await requireAuth(ctx);

    const email = auth.identity.email?.toLowerCase() ?? null;
    if (!email) {
      return { status: "missingEmail" };
    }

    if (auth.role !== "client" || !auth.client || !auth.client.portalAccess) {
      return { status: "unauthorized", email };
    }

    const clientId: Id<"clients"> = auth.client._id;

    const matters = await ctx.db
      .query("matters")
      .filter((q) => q.eq(q.field("clientId"), clientId))
      .collect();

    const matterIds = new Set(matters.map((matter) => matter._id));

    const clientDocs = await ctx.db
      .query("documents")
      .withIndex("by_clientId", (q) => q.eq("clientId", clientId))
      .collect();

    const matterDocs = await Promise.all(
      Array.from(matterIds).map((mid) =>
        ctx.db
          .query("documents")
          .withIndex("by_matterId", (q) => q.eq("matterId", mid))
          .collect()
      )
    );

    const seen = new Set<string>();
    const documents = [...clientDocs, ...matterDocs.flat()].filter((doc) => {
      if (seen.has(doc._id)) return false;
      seen.add(doc._id);
      return true;
    });

    const invoices = await ctx.db
      .query("invoices")
      .filter((q) => q.eq(q.field("clientId"), clientId))
      .collect();

    const appointments = await ctx.db
      .query("appointments")
      .filter((q) => q.eq(q.field("clientId"), clientId))
      .collect();

    return {
      status: "ok",
      client: auth.client,
      matters,
      documents,
      invoices,
      appointments,
    };
  },
});
