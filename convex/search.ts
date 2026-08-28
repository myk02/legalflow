import { v } from "convex/values";
import { query } from "./_generated/server";
import { getAuthUserId } from "./auth";

// Global search across all entities
export const globalSearch = query({
  args: {
    query: v.string(),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const searchQuery = args.query.toLowerCase();
    const limit = args.limit || 20;

    if (!searchQuery || searchQuery.length < 2) {
      return [];
    }

    const results: Array<{
      id: string;
      type: string;
      title: string;
      subtitle: string;
      url: string;
      relevance: number;
    }> = [];

    // Search matters
    const matters = await ctx.db.query("matters").withIndex("by_user", (q) => q.eq("userId", userId)).take(500);
    matters.forEach((matter) => {
      const title = matter.title?.toLowerCase() || "";
      const caseNumber = matter.caseNumber?.toLowerCase() || "";
      const description = matter.description?.toLowerCase() || "";
      
      if (
        title.includes(searchQuery) ||
        caseNumber.includes(searchQuery) ||
        description.includes(searchQuery)
      ) {
        const relevance = title.includes(searchQuery) ? 3 : caseNumber.includes(searchQuery) ? 2 : 1;
        results.push({
          id: matter._id,
          type: "matter",
          title: matter.title || matter.caseNumber || "Untitled Matter",
          subtitle: `${matter.status} • ${matter.practiceArea}`,
          url: `/matters/${matter._id}`,
          relevance,
        });
      }
    });

    // Search clients
    const clients = await ctx.db.query("clients").withIndex("by_user", (q) => q.eq("userId", userId)).take(500);
    clients.forEach((client) => {
      const name = client.name?.toLowerCase() || "";
      const email = client.email?.toLowerCase() || "";
      const company = client.company?.toLowerCase() || "";
      
      if (
        name.includes(searchQuery) ||
        email.includes(searchQuery) ||
        company.includes(searchQuery)
      ) {
        const relevance = name.includes(searchQuery) ? 3 : email.includes(searchQuery) ? 2 : 1;
        results.push({
          id: client._id,
          type: "client",
          title: client.name,
          subtitle: client.email || client.company || "",
          url: `/clients/${client._id}`,
          relevance,
        });
      }
    });

    // Search documents
    const documents = await ctx.db.query("documents").withIndex("by_user", (q) => q.eq("userId", userId)).take(500);
    documents.forEach((doc) => {
      const name = ((doc.title ?? "") || (doc.fileName ?? "")).toLowerCase();
      const description = doc.description?.toLowerCase() || "";
      
      if (name.includes(searchQuery) || description.includes(searchQuery)) {
        const relevance = name.includes(searchQuery) ? 3 : 1;
        results.push({
          id: doc._id,
          type: "document",
          title: doc.title || doc.fileName || "Untitled Document",
          subtitle: doc.fileType || "Document",
          url: `/documents`,
          relevance,
        });
      }
    });

    // Search tasks
    const tasks = await ctx.db.query("tasks").withIndex("by_user", (q) => q.eq("userId", userId)).take(500);
    tasks.forEach((task) => {
      const title = task.title?.toLowerCase() || "";
      const description = task.description?.toLowerCase() || "";
      
      if (title.includes(searchQuery) || description.includes(searchQuery)) {
        const relevance = title.includes(searchQuery) ? 3 : 1;
        results.push({
          id: task._id,
          type: "task",
          title: task.title || "Untitled Task",
          subtitle: task.status || "Task",
          url: task.matterId ? `/matters/${task.matterId}` : "/matters?tab=tasks",
          relevance,
        });
      }
    });

    // Sort by relevance and limit results
    return results
      .sort((a, b) => b.relevance - a.relevance)
      .slice(0, limit);
  },
});

// Quick navigation suggestions
export const navigationSuggestions = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    // Get recent items for quick access
    const recentItems = await ctx.db
      .query("recentItems")
      .withIndex("by_user_viewed", (q) => q.eq("userId", userId))
      .order("desc")
      .take(5);

    // Get favorites
    const favorites = await ctx.db
      .query("favorites")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(5);

    return {
      recent: recentItems,
      favorites: favorites,
    };
  },
});
