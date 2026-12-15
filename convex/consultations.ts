import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const create = mutation({
  args: {
    userName: v.string(),
    userPhone: v.string(),
    interestBenefit: v.string(),
    consultTime: v.string(),
    status: v.optional(v.string()),
    date: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("consultations", {
      userName: args.userName,
      userPhone: args.userPhone,
      interestBenefit: args.interestBenefit,
      consultTime: args.consultTime,
      status: args.status || "대기중",
      date: args.date,
    });
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("consultations").collect();
  },
});

export const listByPhone = query({
  args: {
    userPhone: v.string(),
    userName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const normalizedPhone = args.userPhone.replace(/[^0-9]/g, "");
    const all = await ctx.db.query("consultations").order("desc").collect();
    return all.filter((item) => {
      const itemPhone = (item.userPhone || "").replace(/[^0-9]/g, "");
      if (normalizedPhone && itemPhone && itemPhone === normalizedPhone) {
        return true;
      }
      if (args.userName && item.userName === args.userName && !normalizedPhone) {
        return true;
      }
      return false;
    });
  },
});

export const updateStatus = mutation({
  args: {
    id: v.id("consultations"),
    status: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, { status: args.status });
  },
});

export const remove = mutation({
  args: {
    id: v.id("consultations"),
  },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.id);
  },
});

export const clearAll = mutation({
  args: {},
  handler: async (ctx) => {
    const records = await ctx.db.query("consultations").collect();
    for (const record of records) {
      await ctx.db.delete(record._id);
    }
  },
});
