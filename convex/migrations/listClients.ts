import { query } from "../_generated/server";

export const listAllClients = query({
  args: {},
  handler: async (ctx) => {
    const clients = await ctx.db.query("clients").collect();
    return clients.map(c => ({
      _id: c._id,
      name: c.name,
      email: c.email,
      hasUserId: "userId" in c && c.userId !== undefined && c.userId !== null && c.userId !== "",
      userId: c.userId,
    }));
  },
});