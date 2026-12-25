import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { api } from "./_generated/api";

const http = httpRouter();

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS, DELETE, PATCH, HEAD",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Max-Age": "86400",
};

const handleOptions = httpAction(async (ctx, request) => {
  return new Response(null, {
    status: 204,
    headers: corsHeaders,
  });
});

// 1. Consultations
http.route({
  path: "/submitConsultation",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const { userName, userPhone, interestBenefit, consultTime, date } = await request.json();
    await ctx.runMutation(api.consultations.create, {
      userName,
      userPhone,
      interestBenefit,
      consultTime,
      status: "대기중",
      date,
    });
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }),
});

http.route({
  path: "/getConsultations",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const list = await ctx.runQuery(api.consultations.list);
    return new Response(JSON.stringify(list), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }),
});

http.route({
  path: "/updateConsultationStatus",
  method: "PATCH",
  handler: httpAction(async (ctx, request) => {
    const { id, status } = await request.json();
    await ctx.runMutation(api.consultations.updateStatus, { id, status });
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }),
});

http.route({
  path: "/deleteConsultation",
  method: "DELETE",
  handler: httpAction(async (ctx, request) => {
    const { id } = await request.json();
    await ctx.runMutation(api.consultations.remove, { id });
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }),
});

http.route({
  path: "/clearAllConsultations",
  method: "DELETE",
  handler: httpAction(async (ctx, request) => {
    await ctx.runMutation(api.consultations.clearAll);
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }),
});

// 2. Inquiries
http.route({
  path: "/submitInquiry",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const { userName, userPhone, message, date } = await request.json();
    await ctx.runMutation(api.inquiries.create, {
      userName,
      userPhone,
      message,
      status: "대기중",
      date,
    });
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }),
});

http.route({
  path: "/getInquiries",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const list = await ctx.runQuery(api.inquiries.list);
    return new Response(JSON.stringify(list), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }),
});

http.route({
  path: "/updateInquiryStatus",
  method: "PATCH",
  handler: httpAction(async (ctx, request) => {
    const { id, status } = await request.json();
    await ctx.runMutation(api.inquiries.updateStatus, { id, status });
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }),
});

http.route({
  path: "/deleteInquiry",
  method: "DELETE",
  handler: httpAction(async (ctx, request) => {
    const { id } = await request.json();
    await ctx.runMutation(api.inquiries.remove, { id });
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }),
});

http.route({
  path: "/clearAllInquiries",
  method: "DELETE",
  handler: httpAction(async (ctx, request) => {
    await ctx.runMutation(api.inquiries.clearAll);
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }),
});

// 3. User Authentication
http.route({
  path: "/register",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    try {
      const data = await request.json();
      const result = await ctx.runMutation(api.users.register, {
        email: data.email,
        password: data.password,
        name: data.name,
        phone: data.phone,
        zipcode: data.zipcode,
        address: data.address,
        detailAddress: data.detailAddress,
      });
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (e: any) {
      return new Response(JSON.stringify({ success: false, message: e.message || "회원가입 처리 중 오류가 발생했습니다." }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  }),
});

http.route({
  path: "/login",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    try {
      const data = await request.json();
      const result = await ctx.runMutation(api.users.login, {
        email: data.email,
        password: data.password,
      });
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (e: any) {
      return new Response(JSON.stringify({ success: false, message: e.message || "로그인 처리 중 오류가 발생했습니다." }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  }),
});

http.route({
  path: "/getMe",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    try {
      const data = await request.json();
      const user = await ctx.runQuery(api.users.getMe, {
        email: data.email,
      });
      return new Response(JSON.stringify({ success: !!user, user }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (e: any) {
      return new Response(JSON.stringify({ success: false, message: e.message || "회원정보 조회 실패" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  }),
});

// 4. Account Deletion (Google Play Policy Requirement)
http.route({
  path: "/deleteAccount",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    try {
      const data = await request.json();
      const result = await ctx.runMutation(api.users.deleteAccount, {
        email: data.email || "",
        password: data.password || "",
      });
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (e: any) {
      return new Response(JSON.stringify({ success: false, message: e.message || "회원탈퇴 처리 중 오류가 발생했습니다." }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  }),
});

// 5. My Membership Records (Consultations & Inquiries)
http.route({
  path: "/getMyRecords",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    try {
      const data = await request.json();
      const userPhone = data.phone || "";
      const userName = data.name || undefined;
      const [consultations, inquiries] = await Promise.all([
        ctx.runQuery(api.consultations.listByPhone, { userPhone, userName }),
        ctx.runQuery(api.inquiries.listByPhone, { userPhone, userName }),
      ]);
      return new Response(JSON.stringify({ success: true, consultations, inquiries }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (e: any) {
      return new Response(JSON.stringify({ success: false, message: e.message || "내역 조회 실패", consultations: [], inquiries: [] }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  }),
});

// 6. Push Tokens & Notifications
http.route({
  path: "/registerPushToken",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    try {
      const data = await request.json();
      const result = await ctx.runMutation(api.notifications.registerPushToken, {
        email: data.email || "guest",
        token: data.token,
        platform: data.platform || "android",
      });
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (e: any) {
      return new Response(JSON.stringify({ success: false, message: e.message || "토큰 등록 실패" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  }),
});

http.route({
  path: "/getNotifications",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    try {
      const data = await request.json();
      const notifications = await ctx.runQuery(api.notifications.listByEmail, {
        email: data.email || "",
      });
      return new Response(JSON.stringify({ success: true, notifications }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (e: any) {
      return new Response(JSON.stringify({ success: false, notifications: [] }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  }),
});

http.route({
  path: "/createNotification",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    try {
      const data = await request.json();
      const result = await ctx.runMutation(api.notifications.create, {
        email: data.email || "",
        title: data.title || "HDONE 알림",
        body: data.body || "",
        type: data.type || "system",
      });
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (e: any) {
      return new Response(JSON.stringify({ success: false, message: e.message || "알림 생성 실패" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  }),
});

http.route({
  path: "/markAllNotificationsRead",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    try {
      const data = await request.json();
      const result = await ctx.runMutation(api.notifications.markAllAsRead, {
        email: data.email || "",
      });
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (e: any) {
      return new Response(JSON.stringify({ success: false }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  }),
});

// CORS Preflight Options
http.route({ path: "/submitConsultation", method: "OPTIONS", handler: handleOptions });
http.route({ path: "/getConsultations", method: "OPTIONS", handler: handleOptions });
http.route({ path: "/updateConsultationStatus", method: "OPTIONS", handler: handleOptions });
http.route({ path: "/deleteConsultation", method: "OPTIONS", handler: handleOptions });
http.route({ path: "/clearAllConsultations", method: "OPTIONS", handler: handleOptions });

http.route({ path: "/submitInquiry", method: "OPTIONS", handler: handleOptions });
http.route({ path: "/getInquiries", method: "OPTIONS", handler: handleOptions });
http.route({ path: "/updateInquiryStatus", method: "OPTIONS", handler: handleOptions });
http.route({ path: "/deleteInquiry", method: "OPTIONS", handler: handleOptions });
http.route({ path: "/clearAllInquiries", method: "OPTIONS", handler: handleOptions });

http.route({ path: "/register", method: "OPTIONS", handler: handleOptions });
http.route({ path: "/register/", method: "OPTIONS", handler: handleOptions });
http.route({ path: "/login", method: "OPTIONS", handler: handleOptions });
http.route({ path: "/login/", method: "OPTIONS", handler: handleOptions });
http.route({ path: "/getMe", method: "OPTIONS", handler: handleOptions });
http.route({ path: "/getMe/", method: "OPTIONS", handler: handleOptions });

http.route({ path: "/deleteAccount", method: "OPTIONS", handler: handleOptions });
http.route({ path: "/getMyRecords", method: "OPTIONS", handler: handleOptions });
http.route({ path: "/registerPushToken", method: "OPTIONS", handler: handleOptions });
http.route({ path: "/getNotifications", method: "OPTIONS", handler: handleOptions });
http.route({ path: "/createNotification", method: "OPTIONS", handler: handleOptions });
http.route({ path: "/markAllNotificationsRead", method: "OPTIONS", handler: handleOptions });

// 7. Popups Management
http.route({
  path: "/getPopups",
  method: "GET",
  handler: httpAction(async (ctx) => {
    try {
      const seeded = await ctx.runQuery(api.popups.isSeeded, {});
      if (!seeded) {
        await ctx.runMutation(api.popups.seedDefaults, {});
      }
      const popups = await ctx.runQuery(api.popups.listActive, {});
      return new Response(JSON.stringify({ success: true, popups }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (e: any) {
      return new Response(
        JSON.stringify({ success: false, message: e.message || "팝업 조회 실패" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }
  }),
});

http.route({
  path: "/getAllPopups",
  method: "GET",
  handler: httpAction(async (ctx) => {
    try {
      const seeded = await ctx.runQuery(api.popups.isSeeded, {});
      if (!seeded) {
        await ctx.runMutation(api.popups.seedDefaults, {});
      }
      const popups = await ctx.runQuery(api.popups.listAll, {});
      return new Response(JSON.stringify({ success: true, popups }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (e: any) {
      return new Response(
        JSON.stringify({ success: false, message: e.message || "팝업 목록 조회 실패" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }
  }),
});

http.route({
  path: "/generatePopupUploadUrl",
  method: "POST",
  handler: httpAction(async (ctx) => {
    try {
      const uploadUrl = await ctx.runMutation(api.popups.generateUploadUrl, {});
      return new Response(JSON.stringify({ success: true, uploadUrl }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (e: any) {
      return new Response(
        JSON.stringify({ success: false, message: e.message || "업로드 URL 생성 실패" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }
  }),
});

http.route({
  path: "/createPopup",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    try {
      const data = await request.json();
      const popup = await ctx.runMutation(api.popups.create, {
        title: data.title || "",
        imageUrl: data.imageUrl || undefined,
        storageId: data.storageId || undefined,
        linkUrl: data.linkUrl || undefined,
        linkTitle: data.linkTitle || undefined,
        isActive: typeof data.isActive === "boolean" ? data.isActive : true,
        sortOrder: typeof data.sortOrder === "number" ? data.sortOrder : undefined,
      });
      return new Response(JSON.stringify({ success: true, popup }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (e: any) {
      return new Response(
        JSON.stringify({ success: false, message: e.message || "팝업 등록 실패" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }
  }),
});

http.route({
  path: "/updatePopup",
  method: "PATCH",
  handler: httpAction(async (ctx, request) => {
    try {
      const data = await request.json();
      const popup = await ctx.runMutation(api.popups.update, {
        id: data.id,
        title: data.title,
        imageUrl: data.imageUrl,
        storageId: data.storageId || undefined,
        clearStorage: data.clearStorage === true,
        linkUrl: data.linkUrl,
        linkTitle: data.linkTitle,
        isActive: typeof data.isActive === "boolean" ? data.isActive : undefined,
        sortOrder: typeof data.sortOrder === "number" ? data.sortOrder : undefined,
      });
      return new Response(JSON.stringify({ success: true, popup }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (e: any) {
      return new Response(
        JSON.stringify({ success: false, message: e.message || "팝업 수정 실패" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }
  }),
});

http.route({
  path: "/togglePopupActive",
  method: "PATCH",
  handler: httpAction(async (ctx, request) => {
    try {
      const data = await request.json();
      const result = await ctx.runMutation(api.popups.toggleActive, {
        id: data.id,
        isActive: Boolean(data.isActive),
      });
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (e: any) {
      return new Response(
        JSON.stringify({ success: false, message: e.message || "팝업 상태 변경 실패" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }
  }),
});

http.route({
  path: "/reorderPopups",
  method: "PATCH",
  handler: httpAction(async (ctx, request) => {
    try {
      const data = await request.json();
      const result = await ctx.runMutation(api.popups.reorder, {
        orderedIds: data.orderedIds || [],
      });
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (e: any) {
      return new Response(
        JSON.stringify({ success: false, message: e.message || "팝업 순서 변경 실패" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }
  }),
});

http.route({
  path: "/deletePopup",
  method: "DELETE",
  handler: httpAction(async (ctx, request) => {
    try {
      const data = await request.json();
      const result = await ctx.runMutation(api.popups.remove, {
        id: data.id,
      });
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (e: any) {
      return new Response(
        JSON.stringify({ success: false, message: e.message || "팝업 삭제 실패" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }
  }),
});

http.route({ path: "/getPopups", method: "OPTIONS", handler: handleOptions });
http.route({ path: "/getAllPopups", method: "OPTIONS", handler: handleOptions });
http.route({ path: "/generatePopupUploadUrl", method: "OPTIONS", handler: handleOptions });
http.route({ path: "/createPopup", method: "OPTIONS", handler: handleOptions });
http.route({ path: "/updatePopup", method: "OPTIONS", handler: handleOptions });
http.route({ path: "/togglePopupActive", method: "OPTIONS", handler: handleOptions });
http.route({ path: "/reorderPopups", method: "OPTIONS", handler: handleOptions });
http.route({ path: "/deletePopup", method: "OPTIONS", handler: handleOptions });

export default http;
