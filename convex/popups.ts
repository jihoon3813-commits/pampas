import { mutation, query, QueryCtx, MutationCtx } from "./_generated/server";
import { Doc, Id } from "./_generated/dataModel";
import { v } from "convex/values";

const POPUPS_SEEDED_KEY = "popups_seeded";

const DEFAULT_POPUPS = [
  {
    title: "문자문의 팝업",
    imageUrl:
      "https://res.cloudinary.com/lyjyvy54/image/upload/v1788754861/ChatGPT_Image_2026%EB%85%84_9%EC%9B%94_7%EC%9D%BC_%EC%98%A4%ED%9B%84_01_20_31_eyt8fk.png",
    linkUrl: "sms:010-4485-8422",
    linkTitle: "문자문의 (010-4485-8422)",
    isActive: true,
    sortOrder: 1,
    legacySlideNum: 1,
  },
  {
    title: "프로모션 2",
    imageUrl:
      "https://res.cloudinary.com/dfkntvpmv/image/upload/v1783304539/ChatGPT_Image_2026%EB%85%84_7%EC%9B%94_6%EC%9D%BC_%EC%98%A4%EC%A0%84_11_17_54_slndfu.png",
    linkUrl: "",
    linkTitle: "",
    isActive: true,
    sortOrder: 2,
    legacySlideNum: 2,
  },
];

function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/")
  );
}

function isSafeLinkUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  const lower = trimmed.toLowerCase();
  return (
    lower.startsWith("https://") ||
    lower.startsWith("http://") ||
    lower.startsWith("sms:") ||
    lower.startsWith("tel:") ||
    lower.startsWith("mailto:") ||
    lower.startsWith("#") ||
    lower.startsWith("/")
  );
}

async function resolvePopup(ctx: QueryCtx | MutationCtx, doc: Doc<"popups">) {
  let resolvedImageUrl = doc.imageUrl;
  if (doc.storageId) {
    const signedUrl = await ctx.storage.getUrl(doc.storageId);
    if (signedUrl) {
      resolvedImageUrl = signedUrl;
    }
  }
  return {
    ...doc,
    imageUrl: resolvedImageUrl,
    sourceType: doc.storageId ? "upload" : "url",
  };
}

function sortPopups(list: Doc<"popups">[]) {
  return [...list].sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a._creationTime - b._creationTime;
  });
}

async function markSeeded(ctx: MutationCtx) {
  const existingMeta = await ctx.db
    .query("appMeta")
    .withIndex("by_key", (q) => q.eq("key", POPUPS_SEEDED_KEY))
    .unique();
  if (!existingMeta) {
    await ctx.db.insert("appMeta", {
      key: POPUPS_SEEDED_KEY,
      value: "true",
    });
  } else if (existingMeta.value !== "true") {
    await ctx.db.patch(existingMeta._id, { value: "true" });
  }
}

export const isSeeded = query({
  args: {},
  handler: async (ctx) => {
    const meta = await ctx.db
      .query("appMeta")
      .withIndex("by_key", (q) => q.eq("key", POPUPS_SEEDED_KEY))
      .unique();
    return meta?.value === "true";
  },
});

export const listAll = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("popups")
      .withIndex("by_sortOrder")
      .take(100);
    const sorted = sortPopups(rows);
    return await Promise.all(sorted.map((doc) => resolvePopup(ctx, doc)));
  },
});

export const listActive = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("popups")
      .withIndex("by_isActive", (q) => q.eq("isActive", true))
      .take(50);
    const sorted = sortPopups(rows);
    return await Promise.all(sorted.map((doc) => resolvePopup(ctx, doc)));
  },
});

export const seedDefaults = mutation({
  args: {},
  handler: async (ctx) => {
    const meta = await ctx.db
      .query("appMeta")
      .withIndex("by_key", (q) => q.eq("key", POPUPS_SEEDED_KEY))
      .unique();
    if (meta?.value === "true") {
      return { seeded: false };
    }

    const existing = await ctx.db.query("popups").take(1);
    if (existing.length === 0) {
      const now = new Date().toISOString();
      for (const item of DEFAULT_POPUPS) {
        await ctx.db.insert("popups", {
          title: item.title,
          imageUrl: item.imageUrl,
          linkUrl: item.linkUrl || undefined,
          linkTitle: item.linkTitle || undefined,
          isActive: item.isActive,
          sortOrder: item.sortOrder,
          legacySlideNum: item.legacySlideNum,
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    await markSeeded(ctx);
    return { seeded: existing.length === 0 };
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    return await ctx.storage.generateUploadUrl();
  },
});

export const create = mutation({
  args: {
    title: v.string(),
    imageUrl: v.optional(v.string()),
    storageId: v.optional(v.id("_storage")),
    linkUrl: v.optional(v.string()),
    linkTitle: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
    sortOrder: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const title = args.title.trim();
    if (!title) {
      throw new Error("팝업 제목을 입력해 주세요.");
    }

    let finalImageUrl = (args.imageUrl || "").trim();
    if (args.storageId) {
      const uploadedUrl = await ctx.storage.getUrl(args.storageId);
      if (!uploadedUrl) {
        throw new Error("업로드된 이미지를 찾을 수 없습니다.");
      }
      finalImageUrl = uploadedUrl;
    }

    if (!finalImageUrl || !isSafeImageUrl(finalImageUrl)) {
      throw new Error("유효한 이미지 파일 또는 이미지 URL(https://...)을 입력해 주세요.");
    }

    const linkUrl = (args.linkUrl || "").trim();
    if (!isSafeLinkUrl(linkUrl)) {
      throw new Error("허용되지 않는 링크 형식입니다. (https://, http://, sms:, tel:, mailto:, /, #)");
    }

    let sortOrder = args.sortOrder;
    if (typeof sortOrder !== "number" || !Number.isFinite(sortOrder)) {
      const existing = await ctx.db
        .query("popups")
        .withIndex("by_sortOrder")
        .take(100);
      const maxOrder = existing.reduce((max, row) => Math.max(max, row.sortOrder), 0);
      sortOrder = maxOrder + 1;
    }

    const now = new Date().toISOString();
    const id = await ctx.db.insert("popups", {
      title,
      imageUrl: finalImageUrl,
      storageId: args.storageId,
      linkUrl: linkUrl || undefined,
      linkTitle: (args.linkTitle || "").trim() || undefined,
      isActive: args.isActive ?? true,
      sortOrder,
      createdAt: now,
      updatedAt: now,
    });

    await markSeeded(ctx);
    const created = await ctx.db.get(id);
    return created ? await resolvePopup(ctx, created) : null;
  },
});

export const update = mutation({
  args: {
    id: v.id("popups"),
    title: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    storageId: v.optional(v.id("_storage")),
    clearStorage: v.optional(v.boolean()),
    linkUrl: v.optional(v.string()),
    linkTitle: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
    sortOrder: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.get(args.id);
    if (!existing) {
      throw new Error("팝업을 찾을 수 없습니다.");
    }

    const patch: Partial<Doc<"popups">> = {
      updatedAt: new Date().toISOString(),
    };

    if (args.title !== undefined) {
      const title = args.title.trim();
      if (!title) throw new Error("팝업 제목을 입력해 주세요.");
      patch.title = title;
    }

    if (args.storageId !== undefined) {
      const uploadedUrl = await ctx.storage.getUrl(args.storageId);
      if (!uploadedUrl) {
        throw new Error("업로드된 이미지를 찾을 수 없습니다.");
      }
      if (existing.storageId && existing.storageId !== args.storageId) {
        await ctx.storage.delete(existing.storageId);
      }
      patch.storageId = args.storageId;
      patch.imageUrl = uploadedUrl;
    } else if (args.imageUrl !== undefined) {
      const imageUrl = args.imageUrl.trim();
      if (!imageUrl || !isSafeImageUrl(imageUrl)) {
        throw new Error("유효한 이미지 URL(https://...)을 입력해 주세요.");
      }
      if (args.clearStorage && existing.storageId) {
        await ctx.storage.delete(existing.storageId);
        patch.storageId = undefined;
      }
      patch.imageUrl = imageUrl;
    }

    if (args.linkUrl !== undefined) {
      const linkUrl = args.linkUrl.trim();
      if (!isSafeLinkUrl(linkUrl)) {
        throw new Error("허용되지 않는 링크 형식입니다. (https://, http://, sms:, tel:, mailto:, /, #)");
      }
      patch.linkUrl = linkUrl || undefined;
    }

    if (args.linkTitle !== undefined) {
      patch.linkTitle = args.linkTitle.trim() || undefined;
    }

    if (args.isActive !== undefined) {
      patch.isActive = args.isActive;
    }

    if (args.sortOrder !== undefined && Number.isFinite(args.sortOrder)) {
      patch.sortOrder = args.sortOrder;
    }

    await ctx.db.patch(args.id, patch);
    const updated = await ctx.db.get(args.id);
    return updated ? await resolvePopup(ctx, updated) : null;
  },
});

export const toggleActive = mutation({
  args: {
    id: v.id("popups"),
    isActive: v.boolean(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.get(args.id);
    if (!existing) {
      throw new Error("팝업을 찾을 수 없습니다.");
    }
    await ctx.db.patch(args.id, {
      isActive: args.isActive,
      updatedAt: new Date().toISOString(),
    });
    return { success: true };
  },
});

export const reorder = mutation({
  args: {
    orderedIds: v.array(v.id("popups")),
  },
  handler: async (ctx, args) => {
    const now = new Date().toISOString();
    for (let i = 0; i < args.orderedIds.length; i++) {
      const id: Id<"popups"> = args.orderedIds[i];
      const existing = await ctx.db.get(id);
      if (existing) {
        await ctx.db.patch(id, { sortOrder: i + 1, updatedAt: now });
      }
    }
    return { success: true };
  },
});

export const remove = mutation({
  args: {
    id: v.id("popups"),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.get(args.id);
    if (!existing) {
      return { success: false };
    }
    if (existing.storageId) {
      try {
        await ctx.storage.delete(existing.storageId);
      } catch (err) {
        console.warn("Storage delete notice:", err);
      }
    }
    await ctx.db.delete(args.id);
    return { success: true };
  },
});
