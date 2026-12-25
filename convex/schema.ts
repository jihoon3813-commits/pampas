import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    email: v.string(),
    password: v.string(),
    name: v.string(),
    phone: v.string(),
    zipcode: v.optional(v.string()),
    address: v.optional(v.string()),
    detailAddress: v.optional(v.string()),
    role: v.optional(v.string()), // 'user' | 'admin'
    createdAt: v.string(),
  }).index("by_email", ["email"]),

  consultations: defineTable({
    userName: v.string(),
    userPhone: v.string(),
    interestBenefit: v.string(),
    consultTime: v.string(),
    status: v.optional(v.string()), // '대기중', '상담진행중', etc.
    date: v.string(),
  }),
  inquiries: defineTable({
    userName: v.string(),
    userPhone: v.string(),
    message: v.string(),
    status: v.optional(v.string()), // '대기중', '처리중', '답변완료', '접수취소'
    date: v.string(),
  }),
  pushTokens: defineTable({
    email: v.string(),
    token: v.string(),
    platform: v.string(), // 'android' | 'ios' | 'web'
    updatedAt: v.string(),
  })
    .index("by_token", ["token"])
    .index("by_email", ["email"]),
  notifications: defineTable({
    email: v.string(),
    title: v.string(),
    body: v.string(),
    type: v.string(), // 'consultation' | 'inquiry' | 'promo' | 'system'
    isRead: v.boolean(),
    createdAt: v.string(),
  }).index("by_email", ["email"]),
  popups: defineTable({
    title: v.string(),
    imageUrl: v.string(),
    storageId: v.optional(v.id("_storage")),
    linkUrl: v.optional(v.string()),
    linkTitle: v.optional(v.string()),
    isActive: v.boolean(),
    sortOrder: v.number(),
    legacySlideNum: v.optional(v.number()),
    createdAt: v.string(),
    updatedAt: v.string(),
  })
    .index("by_isActive", ["isActive"])
    .index("by_sortOrder", ["sortOrder"]),
  appMeta: defineTable({
    key: v.string(),
    value: v.string(),
  }).index("by_key", ["key"]),
});
