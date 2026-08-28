import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireStaff, requireActiveStaff, getAuthUserId } from "./auth";
import { api } from "./_generated/api";
import { canAccessUser, assertFirmWriter, getFirmUserIds } from "./lib/firmScope";

async function collectFirmAppointments(ctx: any, userId: string) {
  const ids = await getFirmUserIds(ctx, userId);
  const all = [];
  for (const uid of ids) {
    all.push(
      ...(await ctx.db
        .query("appointments")
        .withIndex("by_user", (q: any) => q.eq("userId", uid))
        .collect())
    );
  }
  return all;
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    return await collectFirmAppointments(ctx, userId!);
  },
});

function deriveIsHearing(type?: string, title?: string, explicit?: boolean): boolean {
  if (explicit !== undefined) return explicit;
  return `${type ?? ""} ${title ?? ""}`.toLowerCase().includes("hearing");
}

export const create = mutation({
  args: {
    matterId: v.optional(v.id("matters")),
    clientId: v.optional(v.id("clients")),
    start: v.number(),
    end: v.number(),
    title: v.string(),
    type: v.string(),
    location: v.optional(v.string()),
    attendees: v.array(v.string()),
    notes: v.optional(v.string()),
    sendConfirmation: v.optional(v.boolean()),
    isHearing: v.optional(v.boolean()),
    videoConferenceLink: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    await assertFirmWriter(ctx, userId!);

    // Attribute to the matter's owner when linked so the firm calendar stays unified.
    let ownerId = userId!;
    let matterCourt: string | undefined;
    if (args.matterId) {
      const matter = await ctx.db.get(args.matterId);
      if (matter) {
        ownerId = matter.userId ?? ownerId;
        matterCourt = matter.court;
      }
    }

    // Court hearings inherit the matter's court as their location by default.
    const isHearing = deriveIsHearing(args.type, args.title, args.isHearing);

    const appointmentId = await ctx.db.insert("appointments", {
      ...args,
      isHearing,
      userId: ownerId,
      location:
        args.location ||
        (isHearing && matterCourt ? `Court — ${matterCourt}` : undefined),
      reminderSent: false,
      createdDate: Date.now(),
    });

    // Send confirmation email if requested
    if (args.sendConfirmation && args.clientId) {
      const client = await ctx.db.get(args.clientId);
      if (client && client.email) {
        const startDate = new Date(args.start);
        let matterTitle: string | undefined;
        let matterType: string | undefined;
        if (args.matterId) {
          const matter = await ctx.db.get(args.matterId);
          matterTitle = matter?.title;
          matterType = matter?.type;
        }

        await ctx.scheduler.runAfter(0, api.email.aiActions.sendAiAppointmentConfirmation, {
          to: client.email,
          clientName: client.firstName || client.name.split(" ")[0],
          appointmentTitle: args.title,
          appointmentDate: startDate.toLocaleDateString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          }),
          appointmentTime: startDate.toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
          }),
          location: args.location,
          videoConferenceLink: args.videoConferenceLink,
          notes: args.notes,
          matterTitle,
          matterType,
          userId: userId!,
        });
      }
    }

    return appointmentId;
  },
});

export const update = mutation({
  args: {
    id: v.id("appointments"),
    start: v.optional(v.number()),
    end: v.optional(v.number()),
    title: v.optional(v.string()),
    type: v.optional(v.string()),
    clientId: v.optional(v.id("clients")),
    matterId: v.optional(v.id("matters")),
    location: v.optional(v.string()),
    attendees: v.optional(v.array(v.string())),
    notes: v.optional(v.string()),
    isHearing: v.optional(v.boolean()),
    videoConferenceLink: v.optional(v.string()),
    sendUpdateNotification: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    await assertFirmWriter(ctx, userId!);
    const { id, sendUpdateNotification, ...updates } = args;
    const appointment = await ctx.db.get(id);
    if (!appointment || !(await canAccessUser(ctx, userId, appointment.userId))) {
      throw new Error("Not authorized to update this appointment");
    }

    // Keep the hearing marker in sync when type/title change.
    if (
      updates.type !== undefined ||
      updates.title !== undefined ||
      updates.isHearing !== undefined
    ) {
      updates.isHearing = deriveIsHearing(
        updates.type ?? appointment.type ?? undefined,
        updates.title ?? appointment.title ?? undefined,
        updates.isHearing
      );
    }

    // Track if the appointment was cancelled (title changed to indicate cancellation)
    const wasCancelled =
      (appointment.title?.toLowerCase().includes("cancelled") ||
        appointment.title?.toLowerCase().includes("canceled")) ??
      false;
    const isNowCancelled =
      (updates.title?.toLowerCase().includes("cancelled") ||
        updates.title?.toLowerCase().includes("canceled")) ??
      false;

    await ctx.db.patch(id, updates);

    // Send notification if requested
    if (sendUpdateNotification && (args.clientId || appointment.clientId)) {
      const clientId = args.clientId || appointment.clientId;
      if (clientId) {
        const client = await ctx.db.get(clientId);
        if (client && client.email) {
          const startDate = new Date(updates.start ?? appointment.start);
          const dateStr = startDate.toLocaleDateString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          });
          const timeStr = startDate.toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
          });

          let matterTitle: string | undefined;
          if (appointment.matterId) {
            const matter = await ctx.db.get(appointment.matterId);
            matterTitle = matter?.title;
          }

          if (isNowCancelled && !wasCancelled) {
            await ctx.scheduler.runAfter(0, api.email.aiActions.sendAiAppointmentCancellation, {
              to: client.email,
              clientName: client.firstName || client.name.split(" ")[0],
              appointmentTitle: (updates.title ?? appointment.title) || "Appointment",
              appointmentDate: dateStr,
              appointmentTime: timeStr,
              reason: updates.notes,
              matterTitle,
              userId: userId!,
            });
          } else {
            await ctx.scheduler.runAfter(0, api.email.aiActions.sendAiAppointmentConfirmation, {
              to: client.email,
              clientName: client.firstName || client.name.split(" ")[0],
              appointmentTitle: (updates.title ?? appointment.title) || "Appointment",
              appointmentDate: dateStr,
              appointmentTime: timeStr,
              location: updates.location ?? appointment.location,
              videoConferenceLink: updates.videoConferenceLink ?? appointment.videoConferenceLink,
              notes: updates.notes ?? appointment.notes,
              matterTitle,
              userId: userId!,
            });
          }
        }
      }
    }

    return id;
  },
});

export const delete_ = mutation({
  args: {
    id: v.id("appointments"),
    notifyAttendees: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    await assertFirmWriter(ctx, userId!);
    const appointment = await ctx.db.get(args.id);
    if (!appointment || !(await canAccessUser(ctx, userId, appointment.userId))) {
      throw new Error("Not authorized to delete this appointment");
    }

    // Send cancellation notifications if requested
    if (args.notifyAttendees && appointment.clientId) {
      const client = await ctx.db.get(appointment.clientId);
      if (client && client.email) {
        const startDate = new Date(appointment.start);

        let matterTitle: string | undefined;
        if (appointment.matterId) {
          const matter = await ctx.db.get(appointment.matterId);
          matterTitle = matter?.title;
        }

        await ctx.scheduler.runAfter(0, api.email.aiActions.sendAiAppointmentCancellation, {
          to: client.email,
          clientName: client.firstName || client.name.split(" ")[0],
          appointmentTitle: appointment.title || "Appointment",
          appointmentDate: startDate.toLocaleDateString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          }),
          appointmentTime: startDate.toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
          }),
          reason: "This appointment has been cancelled.",
          matterTitle,
          userId: userId!,
        });
      }
    }

    await ctx.db.delete(args.id);
  },
});

export const getToday = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const appointments = await ctx.db
      .query("appointments")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .collect();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    return appointments.filter(
      (appointment) =>
        appointment.start >= today.getTime() &&
        appointment.start < tomorrow.getTime()
    );
  },
});

export const getUpcoming = query({
  args: { days: v.number() },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const appointments = await ctx.db
      .query("appointments")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .collect();
    const now = Date.now();
    const futureDate = now + args.days * 24 * 60 * 60 * 1000;

    return appointments.filter(
      (appointment) =>
        appointment.start >= now &&
        appointment.start <= futureDate
    );
  },
});

// New function for widget system
export const getUpcomingAppointments = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const appointments = await ctx.db
      .query("appointments")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .collect();
    const now = Date.now();
    const nextWeek = now + 7 * 24 * 60 * 60 * 1000;

    const upcomingAppointments = appointments
      .filter((appointment) => appointment.start >= now && appointment.start <= nextWeek)
      .sort((a, b) => a.start - b.start)
      .slice(0, args.limit || 5);

    return upcomingAppointments.map((appointment) => ({
      ...appointment,
      scheduledDate: new Date(appointment.start).toISOString(),
      scheduledTime: new Date(appointment.start).toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }),
      clientName: appointment.clientId ? "Client" : undefined,
    }));
  },
});
