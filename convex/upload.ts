import { v } from "convex/values";
import { mutation } from "./_generated/server";
import { requireActiveStaff } from "./auth";

export const generateUploadUrl = mutation({
  handler: async (ctx) => {
    await requireActiveStaff(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});
