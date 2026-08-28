import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId, requireActiveStaff, requireStaff } from "./auth";

function normalize(name: string): string {
  return name
    .toLowerCase()
    .replace(/ltd|limited|inc|incorporated|llc|plc|corp|corporation|llp/g, "")
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function nameSimilarity(a: string, b: string): number {
  const na = normalize(a);
  const nb = normalize(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  if (na.includes(nb) || nb.includes(na)) return 0.9;
  const wordsA = na.split(" ");
  const wordsB = nb.split(" ");
  const common = wordsA.filter((w) => wordsB.includes(w)).length;
  return common / Math.max(wordsA.length, wordsB.length);
}

function levenshtein(a: string, b: string): number {
  const na = normalize(a);
  const nb = normalize(b);
  const m = na.length;
  const n = nb.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = na[i - 1] === nb[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

function fuzzyMatch(a: string, b: string): boolean {
  const na = normalize(a);
  const nb = normalize(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  if (na.includes(nb) || nb.includes(na)) return true;
  const maxLen = Math.max(na.length, nb.length);
  if (maxLen === 0) return false;
  const dist = levenshtein(na, nb);
  if (dist <= 2) return true;
  if (dist / maxLen <= 0.25) return true;
  const sim = nameSimilarity(a, b);
  return sim >= 0.6;
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    return await ctx.db.query("conflictChecks").withIndex("by_user", (q) => q.eq("userId", userId!)).order("desc").collect();
  },
});

export const getByClient = query({
  args: { clientId: v.id("clients") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    return await ctx.db
      .query("conflictChecks")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .filter((q) => q.eq(q.field("clientId"), args.clientId))
      .collect();
  },
});

export const getByMatter = query({
  args: { matterId: v.id("matters") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    return await ctx.db
      .query("conflictChecks")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .filter((q) => q.eq(q.field("matterId"), args.matterId))
      .collect();
  },
});

export const performCheck = mutation({
  args: {
    clientId: v.optional(v.id("clients")),
    matterId: v.optional(v.id("matters")),
    checkType: v.string(),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const allClients = await ctx.db.query("clients").withIndex("by_user", (q) => q.eq("userId", userId!)).collect();
    const allMatters = await ctx.db.query("matters").withIndex("by_user", (q) => q.eq("userId", userId!)).collect();

    const conflictsFound: Array<{
      type: string;
      description: string;
      relatedClientId?: any;
      relatedMatterId?: any;
      severity: string;
    }> = [];

    if (args.clientId) {
      const currentClient = await ctx.db.get(args.clientId);
      if (currentClient && currentClient.userId === userId) {
        const currentName = currentClient.name;

        for (const other of allClients) {
          if (other._id === args.clientId) continue;
          if (fuzzyMatch(currentName, other.name)) {
            conflictsFound.push({
              type: "similar_name",
              description: `Potential name match: "${other.name}" conflicts with "${currentName}"`,
              relatedClientId: other._id as any,
              severity: levenshtein(currentName, other.name) <= 1 ? "high" : "medium",
            });
          }
        }
      }
    }

    if (args.matterId) {
      const currentMatter = await ctx.db.get(args.matterId);
      if (currentMatter?.opposingParty) {
        const opp = currentMatter.opposingParty;
        for (const other of allMatters) {
          if (other._id === args.matterId) continue;
          if (other.opposingParty && fuzzyMatch(opp, other.opposingParty)) {
            const otherClient = allClients.find((c) => c._id === other.clientId);
            conflictsFound.push({
              type: "opposing_party",
              description: `Opposing party "${opp}" conflicts with matter "${other.title}" (client: ${otherClient?.name ?? "unknown"})`,
              relatedClientId: other.clientId as any,
              relatedMatterId: other._id as any,
              severity: "high",
            });
          }
        }
      }
    }

    let status = "clear";
    if (conflictsFound.length > 0) {
      const hasCritical = conflictsFound.some((c) => c.severity === "high");
      status = hasCritical ? "conflict_found" : "potential_conflict";
    }

    const checkId = await ctx.db.insert("conflictChecks", {
      userId: userId!,
      clientId: args.clientId,
      matterId: args.matterId,
      checkType: args.checkType,
      status,
      conflictsFound,
      performedBy: userId!,
      performedDate: Date.now(),
    });

    // Keep the client's rollup status in sync so badges stay accurate.
    if (args.clientId && status !== "clear") {
      await ctx.db.patch(args.clientId, { conflictCheckStatus: status });
    }

    return checkId;
  },
});

export const updateResolution = mutation({
  args: {
    id: v.id("conflictChecks"),
    resolution: v.string(),
    status: v.string(),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const check = await ctx.db.get(args.id);
    if (!check || check.userId !== userId) {
      throw new Error("Not authorized to update this conflict check");
    }
    await ctx.db.patch(args.id, {
      resolution: args.resolution,
      status: args.status,
    });
  },
});

export const remove = mutation({
  args: { id: v.id("conflictChecks") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const check = await ctx.db.get(args.id);
    if (!check || check.userId !== userId) {
      throw new Error("Not authorized to delete this conflict check");
    }
    await ctx.db.delete(args.id);
  },
});
