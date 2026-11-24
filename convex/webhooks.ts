import { v } from "convex/values";
import { mutation, query, action } from "./_generated/server";
import { api } from "./_generated/api";
import { Doc, Id } from "./_generated/dataModel";
import { requireStaff, getAuthUserId } from "./auth";
import { getOwnedRecord, requireOwnedRecord } from "./lib/ownership";
import { assertSafeWebhookUrl } from "./lib/webhookValidation";

/** HMAC-SHA256 over "timestamp.body" — receivers verify with their secret. */
async function signWebhookPayload(
  secret: string,
  timestamp: string,
  body: string
): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(`${timestamp}.${body}`)
  );
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Register a new webhook
 */
export const register = mutation({
  args: {
    name: v.string(),
    url: v.string(),
    events: v.array(v.string()),
    secret: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");

    assertSafeWebhookUrl(args.url);

    return await ctx.db.insert("webhooks", {
      name: args.name,
      url: args.url,
      events: args.events,
      secret: args.secret,
      isActive: true,
      lastTriggered: undefined,
      failureCount: 0,
      userId,
      createdAt: Date.now(),
    });
  },
});

/**
 * List webhooks for user
 */
export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    return await ctx.db
      .query("webhooks")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
  },
});

/**
 * Get webhook by ID
 */
export const get = query({
  args: { id: v.id("webhooks") },
  handler: async (ctx, args) => {
    const webhook = await ctx.db.get(args.id);
    return await getOwnedRecord(ctx, webhook);
  },
});

/**
 * Update webhook
 */
export const update = mutation({
  args: {
    id: v.id("webhooks"),
    name: v.optional(v.string()),
    url: v.optional(v.string()),
    events: v.optional(v.array(v.string())),
    secret: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const { id, ...updates } = args;
    const webhook = await ctx.db.get(id);
    await requireOwnedRecord(ctx, webhook, "Webhook");

    if (updates.url) {
      assertSafeWebhookUrl(updates.url);
    }

    await ctx.db.patch(id, updates);
  },
});

/**
 * Delete webhook
 */
export const remove = mutation({
  args: { id: v.id("webhooks") },
  handler: async (ctx, args) => {
    const webhook = await ctx.db.get(args.id);
    await requireOwnedRecord(ctx, webhook, "Webhook");
    await ctx.db.delete(args.id);
  },
});

/**
 * Webhook type for type safety
 */
interface WebhookResult {
  webhookId: Id<"webhooks">;
  success: boolean;
  error?: string;
}

/**
 * Trigger webhooks for an event
 */
export const triggerWebhooks = action({
  args: {
    event: v.string(),
    data: v.any(),
  },
  handler: async (ctx, args): Promise<WebhookResult[]> => {
    await ctx.runQuery(api.auth.requireStaffInternal);
    const userId = (await ctx.auth.getUserIdentity())?.subject;
    if (!userId) throw new Error("Unauthorized");

    const allWebhooks = await ctx.runQuery(api.webhooks.listForUser, { userId });
    const webhooks = (allWebhooks ?? []).filter(
      (w: Doc<"webhooks">) => w.isActive && w.events.includes(args.event)
    );

    const results: WebhookResult[] = [];

    for (const webhook of webhooks) {
      try {
        const timestamp = Date.now();
        const payload = JSON.stringify({
          event: args.event,
          data: args.data,
          timestamp,
        });

        // Proper HMAC-SHA256 signature over "timestamp.body" so receivers
        // can verify authenticity and reject replays.
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
          "X-Webhook-Event": args.event,
          "X-Webhook-Timestamp": timestamp.toString(),
        };

        if (webhook.secret) {
          headers["X-Webhook-Signature"] = await signWebhookPayload(
            webhook.secret,
            timestamp.toString(),
            payload
          );
        }

        if (!webhook.url) continue;

        // Revalidate at send time as older records may predate URL validation.
        const target = assertSafeWebhookUrl(webhook.url);

        const response = await fetch(target, {
          method: "POST",
          headers,
          body: payload,
          // Do not allow a public webhook to redirect the server into a
          // private network or an unrelated destination.
          redirect: "manual",
        });

        if (response.ok) {
          await ctx.runMutation(api.webhooks.updateLastTriggered, {
            id: webhook._id,
          });
          results.push({ webhookId: webhook._id, success: true });
        } else {
          await ctx.runMutation(api.webhooks.incrementFailureCount, {
            id: webhook._id,
          });
          results.push({
            webhookId: webhook._id,
            success: false,
            error: `HTTP ${response.status}`,
          });
        }
      } catch (error) {
        await ctx.runMutation(api.webhooks.incrementFailureCount, {
          id: webhook._id,
        });
        results.push({
          webhookId: webhook._id,
          success: false,
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }

    return results;
  },
});

/** List webhooks for the authenticated user (used by triggerWebhooks action). */
export const listForUser = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const authUserId = await getAuthUserId(ctx);
    if (!authUserId || authUserId !== args.userId) {
      throw new Error("Forbidden");
    }

    return await ctx.db
      .query("webhooks")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();
  },
});

/**
 * Update last triggered timestamp
 */
export const updateLastTriggered = mutation({
  args: { id: v.id("webhooks") },
  handler: async (ctx, args) => {
    const webhook = await ctx.db.get(args.id);
    const ownedWebhook = await getOwnedRecord(ctx, webhook);
    if (ownedWebhook) {
      await ctx.db.patch(args.id, {
        lastTriggered: Date.now(),
        failureCount: 0, // Reset failure count on success
      });
    }
  },
});

/**
 * Increment failure count
 */
export const incrementFailureCount = mutation({
  args: { id: v.id("webhooks") },
  handler: async (ctx, args) => {
    const webhook = await ctx.db.get(args.id);
    const ownedWebhook = await getOwnedRecord(ctx, webhook);
    if (ownedWebhook) {
      const newFailureCount = ownedWebhook.failureCount + 1;

      // Disable webhook after 5 consecutive failures
      const updates: { failureCount: number; isActive?: boolean } = {
        failureCount: newFailureCount,
      };

      if (newFailureCount >= 5) {
        updates.isActive = false;
      }

      await ctx.db.patch(args.id, updates);
    }
  },
});
