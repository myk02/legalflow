import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireStaff, requireActiveStaff, getAuthUserId } from "./auth";
import { encrypt, isEncrypted } from "./lib/encryption";

async function getUserSettings(ctx: any) {
  const userId = await getAuthUserId(ctx);
  if (!userId) return null;
  return await ctx.db
    .query("settings")
    .withIndex("by_user", (q: any) => q.eq("userId", userId))
    .first();
}

export const get = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const settings = await getUserSettings(ctx);
    if (!settings) return null;
    const { gmailAppPassword, gmailAccessToken, gmailRefreshToken, bankAccountNumber, bankRoutingNumber, ...safe } = settings;
    return {
      ...safe,
      hasGmailPassword: !!gmailAppPassword,
      hasGmailTokens: !!gmailAccessToken,
      hasBankAccount: !!bankAccountNumber,
    };
  },
});

/** Alias for `get`, used by OnboardingChecklist. */
export const getSettings = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const settings = await getUserSettings(ctx);
    if (!settings) return null;
    const { gmailAppPassword, gmailAccessToken, gmailRefreshToken, bankAccountNumber, bankRoutingNumber, ...safe } = settings;
    return {
      ...safe,
      hasGmailPassword: !!gmailAppPassword,
      hasGmailTokens: !!gmailAccessToken,
      hasBankAccount: !!bankAccountNumber,
    };
  },
});

export const getGmailStatus = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const settings = await getUserSettings(ctx);
    return {
      connected: settings?.gmailConnected ?? false,
      gmailUser: settings?.gmailUser ?? null,
      connectedAt: settings?.gmailConnectedAt ?? null,
      connectionMethod: settings?.gmailConnectionMethod ?? null,
      viaClerk: settings?.gmailConnectionMethod === "clerk",
    };
  },
});

/** Link Gmail using the signed-in user's Clerk Google OAuth token */
export const connectGmailViaClerk = mutation({
  args: {
    gmailUser: v.string(),
    clerkUserId: v.string(),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const callerClerkId =
      identity.subject || identity.tokenIdentifier?.split("|")[1] || identity.tokenIdentifier;
    if (callerClerkId !== args.clerkUserId) {
      throw new Error("You can only connect Gmail for your own signed-in account.");
    }

    const existing = await getUserSettings(ctx);
    const gmailData = {
      userId: callerClerkId,
      gmailUser: args.gmailUser,
      gmailAppPassword: undefined,
      gmailAccessToken: undefined,
      gmailRefreshToken: undefined,
      gmailTokenExpiresAt: undefined,
      gmailClerkUserId: args.clerkUserId,
      gmailConnectionMethod: "clerk",
      gmailConnected: true,
      gmailConnectedAt: Date.now(),
      updatedAt: Date.now(),
    };

    if (existing) {
      await ctx.db.patch(existing._id, gmailData);
      return existing._id;
    }
    return await ctx.db.insert("settings", gmailData);
  },
});

export const upsert = mutation({
  args: {
    firmName: v.optional(v.string()),
    firmAddress: v.optional(v.string()),
    firmPhone: v.optional(v.string()),
    firmEmail: v.optional(v.string()),
    firmWebsite: v.optional(v.string()),
    practiceAreas: v.optional(v.array(v.string())),
    defaultHourlyRate: v.optional(v.number()),
    taxRate: v.optional(v.number()),
    currency: v.optional(v.string()),
    invoicePrefix: v.optional(v.string()),
    paymentTerms: v.optional(v.number()),
    emailNotifications: v.optional(v.boolean()),
    taskReminders: v.optional(v.boolean()),
    appointmentReminders: v.optional(v.boolean()),
    invoiceReminders: v.optional(v.boolean()),
    weeklyReports: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const existing = await getUserSettings(ctx);

    if (existing) {
      await ctx.db.patch(existing._id, { ...args, updatedAt: Date.now() });
      return existing._id;
    } else {
      const settingsId = await ctx.db.insert("settings", {
        userId,
        ...args,
        updatedAt: Date.now(),
      });
      return settingsId;
    }
  },
});

/** Alias for `upsert`, used by OnboardingWizard. Accepts the same arg shape. */
export const updateSettings = mutation({
  args: {
    firmName: v.optional(v.string()),
    firmAddress: v.optional(v.string()),
    firmPhone: v.optional(v.string()),
    firmEmail: v.optional(v.string()),
    firmWebsite: v.optional(v.string()),
    practiceAreas: v.optional(v.array(v.string())),
    defaultHourlyRate: v.optional(v.number()),
    taxRate: v.optional(v.number()),
    currency: v.optional(v.string()),
    invoicePrefix: v.optional(v.string()),
    paymentTerms: v.optional(v.number()),
    emailNotifications: v.optional(v.boolean()),
    taskReminders: v.optional(v.boolean()),
    appointmentReminders: v.optional(v.boolean()),
    invoiceReminders: v.optional(v.boolean()),
    weeklyReports: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const existing = await getUserSettings(ctx);

    if (existing) {
      await ctx.db.patch(existing._id, { ...args, updatedAt: Date.now() });
      return existing._id;
    }
    return await ctx.db.insert("settings", {
      userId,
      ...args,
      updatedAt: Date.now(),
    });
  },
});

export const updateFirmProfile = mutation({
  args: {
    firmName: v.string(),
    firmAddress: v.optional(v.string()),
    firmPhone: v.optional(v.string()),
    firmEmail: v.string(),
    firmWebsite: v.optional(v.string()),
    practiceAreas: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const existing = await getUserSettings(ctx);

    if (existing) {
      await ctx.db.patch(existing._id, { ...args, updatedAt: Date.now() });
      return existing._id;
    } else {
      const settingsId = await ctx.db.insert("settings", {
        userId,
        ...args,
        updatedAt: Date.now(),
      });
      return settingsId;
    }
  },
});

export const updatePracticeAreas = mutation({
  args: {
    practiceAreas: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const existing = await getUserSettings(ctx);

    if (existing) {
      await ctx.db.patch(existing._id, { practiceAreas: args.practiceAreas, updatedAt: Date.now() });
      return existing._id;
    } else {
      const settingsId = await ctx.db.insert("settings", {
        userId,
        practiceAreas: args.practiceAreas,
        updatedAt: Date.now(),
      });
      return settingsId;
    }
  },
});

export const updateBillingSettings = mutation({
  args: {
    defaultHourlyRate: v.number(),
    taxRate: v.number(),
    currency: v.string(),
    invoicePrefix: v.string(),
    paymentTerms: v.number(),
    bankName: v.optional(v.string()),
    bankAccountNumber: v.optional(v.string()),
    bankRoutingNumber: v.optional(v.string()),
    bankAccountName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const existing = await getUserSettings(ctx);

    if (existing) {
      await ctx.db.patch(existing._id, { ...args, updatedAt: Date.now() });
      return existing._id;
    } else {
      const settingsId = await ctx.db.insert("settings", {
        userId,
        ...args,
        updatedAt: Date.now(),
      });
      return settingsId;
    }
  },
});

export const updateNotificationSettings = mutation({
  args: {
    emailNotifications: v.boolean(),
    taskReminders: v.boolean(),
    appointmentReminders: v.boolean(),
    invoiceReminders: v.boolean(),
    weeklyReports: v.boolean(),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const existing = await getUserSettings(ctx);

    if (existing) {
      await ctx.db.patch(existing._id, { ...args, updatedAt: Date.now() });
      return existing._id;
    } else {
      const settingsId = await ctx.db.insert("settings", {
        userId,
        ...args,
        updatedAt: Date.now(),
      });
      return settingsId;
    }
  },
});

// Widget system functions
export const getFirmAnnouncements = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    return [];
  },
});

export const getUserWidgetPreferences = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    return null;
  },
});

export const saveUserWidgetPreferences = mutation({
  args: {
    widgetOrder: v.array(v.string()),
    hiddenWidgets: v.array(v.string()),
    refreshIntervals: v.optional(v.object({})),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    return { success: true };
  },
});

export const getWeatherData = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    return {
      temperature: 72,
      condition: "Sunny",
      high: 78,
      low: 65,
      location: "Current Location"
    };
  },
});

// Gmail Integration Functions
export const connectGmail = mutation({
  args: {
    gmailUser: v.string(),
    gmailAppPassword: v.string(),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const existing = await getUserSettings(ctx);

    // Encrypt the app password before storing
    const encryptedPassword = await encrypt(args.gmailAppPassword);

    const gmailData = {
      userId,
      gmailUser: args.gmailUser,
      gmailAppPassword: encryptedPassword,
      gmailClerkUserId: undefined,
      gmailConnectionMethod: "app_password",
      gmailAccessToken: undefined,
      gmailRefreshToken: undefined,
      gmailTokenExpiresAt: undefined,
      gmailConnected: true,
      gmailConnectedAt: Date.now(),
      updatedAt: Date.now(),
    };

    if (existing) {
      await ctx.db.patch(existing._id, gmailData);
      return existing._id;
    } else {
      const settingsId = await ctx.db.insert("settings", gmailData);
      return settingsId;
    }
  },
});

export const disconnectGmail = mutation({
  args: {},
  handler: async (ctx) => {
    await requireActiveStaff(ctx);
    const existing = await getUserSettings(ctx);

    if (existing) {
      await ctx.db.patch(existing._id, {
        gmailUser: undefined,
        gmailAppPassword: undefined,
        gmailConnected: false,
        gmailConnectedAt: undefined,
        gmailAccessToken: undefined,
        gmailRefreshToken: undefined,
        gmailTokenExpiresAt: undefined,
        gmailClerkUserId: undefined,
        gmailConnectionMethod: undefined,
        updatedAt: Date.now(),
      });
      return existing._id;
    }

    return null;
  },
});

// OAuth2 mutation - called by the action after successful token exchange
export const saveGmailTokens = mutation({
  args: {
    accessToken: v.string(),
    refreshToken: v.string(),
    expiresIn: v.number(),
    gmailUser: v.string(),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const existing = await getUserSettings(ctx);

    // Encrypt tokens before storing at rest
    const [encryptedAccess, encryptedRefresh] = await Promise.all([
      encrypt(args.accessToken),
      encrypt(args.refreshToken),
    ]);

    const gmailData = {
      userId,
      gmailAccessToken: encryptedAccess,
      gmailRefreshToken: encryptedRefresh,
      gmailTokenExpiresAt: Date.now() + (args.expiresIn * 1000),
      gmailUser: args.gmailUser,
      gmailConnected: true,
      gmailConnectedAt: Date.now(),
      updatedAt: Date.now(),
      gmailConnectionMethod: "oauth",
    };

    if (existing) {
      await ctx.db.patch(existing._id, gmailData);
      return existing._id;
    } else {
      const settingsId = await ctx.db.insert("settings", gmailData);
      return settingsId;
    }
  },
});
