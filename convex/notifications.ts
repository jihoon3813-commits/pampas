import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const registerPushToken = mutation({
  args: {
    email: v.string(),
    token: v.string(),
    platform: v.string(),
  },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    const existing = await ctx.db
      .query("pushTokens")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .unique();

    const now = new Date().toISOString();
    if (existing) {
      await ctx.db.patch(existing._id, {
        email,
        platform: args.platform,
        updatedAt: now,
      });
      return { success: true, id: existing._id };
    }

    const id = await ctx.db.insert("pushTokens", {
      email,
      token: args.token,
      platform: args.platform,
      updatedAt: now,
    });
    return { success: true, id };
  },
});

export const create = mutation({
  args: {
    email: v.string(),
    title: v.string(),
    body: v.string(),
    type: v.string(),
  },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    const id = await ctx.db.insert("notifications", {
      email,
      title: args.title,
      body: args.body,
      type: args.type,
      isRead: false,
      createdAt: new Date().toISOString(),
    });
    return { success: true, id };
  },
});

export const listByEmail = query({
  args: {
    email: v.string(),
  },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    return await ctx.db
      .query("notifications")
      .withIndex("by_email", (q) => q.eq("email", email))
      .order("desc")
      .take(50);
  },
});

export const markAsRead = mutation({
  args: {
    id: v.id("notifications"),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, { isRead: true });
    return { success: true };
  },
});

export const markAllAsRead = mutation({
  args: {
    email: v.string(),
  },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    const items = await ctx.db
      .query("notifications")
      .withIndex("by_email", (q) => q.eq("email", email))
      .collect();
    for (const item of items) {
      if (!item.isRead) {
        await ctx.db.patch(item._id, { isRead: true });
      }
    }
    return { success: true };
  },
});
