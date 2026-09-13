/**
 * Notification Cron Jobs
 *
 * Handles automated notification emails:
 * - Appointment reminders (24 hours before)
 * - Task reminders (upcoming + overdue)
 * - Weekly digest
 *
 * Runs daily via cron jobs.
 */

import { internalMutation, internalQuery } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { Id } from "./_generated/dataModel";

export const getAppointmentsNeedingReminders = internalQuery({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const tomorrow = now + 24 * 60 * 60 * 1000;
    const tolerance = 12 * 60 * 60 * 1000;

    const allAppointments = await ctx.db
      .query("appointments")
      .withIndex("by_start", (q) =>
        q.gte("start", tomorrow - tolerance).lte("start", tomorrow + tolerance)
      )
      .collect();

    return allAppointments.filter((apt) => {
      if (apt.reminderSent) return false;
      const start = apt.start;
      return start >= (tomorrow - tolerance) && start <= (tomorrow + tolerance);
    });
  },
});

export const getTasksDueSoon = internalQuery({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const tomorrow = now + 24 * 60 * 60 * 1000;

    const allTasks = await ctx.db
      .query("tasks")
      .withIndex("by_dueDate", (q) => q.lte("dueDate", tomorrow))
      .collect();

    return allTasks.filter((task) => {
      if (task.status === "completed") return false;
      const due = task.dueDate;
      return due >= now && due <= tomorrow;
    });
  },
});

export const getOverdueTasks = internalQuery({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const allTasks = await ctx.db
      .query("tasks")
      .withIndex("by_dueDate", (q) => q.lte("dueDate", now))
      .collect();

    return allTasks.filter((task) => {
      if (task.status === "completed") return false;
      return task.dueDate < now;
    });
  },
});

export const sendAppointmentReminders = internalMutation({
  args: {},
  handler: async (ctx): Promise<{ sent: number; skipped: number }> => {

    const allSettings = await ctx.db.query("settings").collect();
    const allDisabled = allSettings.length > 0 && allSettings.every(s => s.appointmentReminders === false);
    if (allDisabled) {
      return { sent: 0, skipped: 0 };
    }

    const appointments = await ctx.runQuery(internal.notificationCrons.getAppointmentsNeedingReminders);

    let sentCount = 0;
    let skippedCount = 0;

    for (const apt of appointments) {
      try {
        if (!apt.clientId) {
          skippedCount++;
          continue;
        }

        const client = await ctx.db.get(apt.clientId as Id<"clients">);
        if (!client || !client.email) {
          skippedCount++;
          continue;
        }

        const startDate = new Date(apt.start);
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
        if (apt.matterId) {
          const matter = await ctx.db.get(apt.matterId as Id<"matters">);
          matterTitle = matter?.title;
        }

        await ctx.scheduler.runAfter(0, api.email.aiActions.sendAiAppointmentReminder, {
          to: client.email,
          clientName: client.firstName || client.name.split(" ")[0],
          appointmentTitle: apt.title || "Appointment",
          appointmentDate: dateStr,
          appointmentTime: timeStr,
          location: apt.location,
          videoConferenceLink: apt.videoConferenceLink,
          notes: apt.notes,
          matterTitle,
          userId: apt.userId,
        });

        await ctx.db.patch(apt._id, { reminderSent: true });
        sentCount++;
      } catch (error) {
        console.error(`Error processing appointment ${apt._id}:`, error);
        skippedCount++;
      }
    }

    return { sent: sentCount, skipped: skippedCount };
  },
});

export const sendTaskReminders = internalMutation({
  args: {},
  handler: async (ctx): Promise<{ upcomingSent: number; overdueSent: number; skipped: number }> => {

    const allSettings = await ctx.db.query("settings").collect();
    const allDisabled = allSettings.length > 0 && allSettings.every(s => s.taskReminders === false);
    if (allDisabled) {
      return { upcomingSent: 0, overdueSent: 0, skipped: 0 };
    }

    const upcomingTasks = await ctx.runQuery(internal.notificationCrons.getTasksDueSoon);
    const overdueTasks = await ctx.runQuery(internal.notificationCrons.getOverdueTasks);

    let upcomingCount = 0;
    let overdueCount = 0;
    let skippedCount = 0;

    for (const task of upcomingTasks) {
      try {
        if (!task.assignedTo) {
          skippedCount++;
          continue;
        }

        const dueDate = new Date(task.dueDate);
        const dateStr = dueDate.toLocaleDateString("en-US", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        });

        let matterTitle: string | undefined;
        let clientName: string | undefined;
        if (task.matterId) {
          const matter = await ctx.db.get(task.matterId as Id<"matters">);
          matterTitle = matter?.title;
          if (matter?.clientId) {
            const client = await ctx.db.get(matter.clientId);
            clientName = client?.name;
          }
        }

        const assigneeEmail = task.assignedTo.includes("@") ? task.assignedTo : null;
        if (!assigneeEmail) {
          skippedCount++;
          continue;
        }

        await ctx.scheduler.runAfter(0, api.email.aiActions.sendAiTaskUpcoming, {
          to: assigneeEmail,
          assigneeName: task.assignedTo.split("@")[0],
          taskTitle: task.title || "Task",
          taskDescription: task.description,
          dueDate: dateStr,
          priority: task.priority || "medium",
          matterTitle,
          clientName,
          userId: task.userId,
        });

        upcomingCount++;
      } catch (error) {
        console.error(`Error processing upcoming task ${task._id}:`, error);
        skippedCount++;
      }
    }

    for (const task of overdueTasks) {
      try {
        if (!task.assignedTo) {
          skippedCount++;
          continue;
        }

        const now = Date.now();
        const daysOverdue = Math.ceil((now - task.dueDate) / (1000 * 60 * 60 * 24));

        const dueDate = new Date(task.dueDate);
        const dateStr = dueDate.toLocaleDateString("en-US", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        });

        let matterTitle: string | undefined;
        let clientName: string | undefined;
        if (task.matterId) {
          const matter = await ctx.db.get(task.matterId as Id<"matters">);
          matterTitle = matter?.title;
          if (matter?.clientId) {
            const client = await ctx.db.get(matter.clientId);
            clientName = client?.name;
          }
        }

        const assigneeEmail = task.assignedTo.includes("@") ? task.assignedTo : null;
        if (!assigneeEmail) {
          skippedCount++;
          continue;
        }

        await ctx.scheduler.runAfter(0, api.email.aiActions.sendAiTaskOverdue, {
          to: assigneeEmail,
          assigneeName: task.assignedTo.split("@")[0],
          taskTitle: task.title || "Task",
          taskDescription: task.description,
          dueDate: dateStr,
          daysOverdue,
          priority: task.priority || "medium",
          matterTitle,
          clientName,
          userId: task.userId,
        });

        overdueCount++;
      } catch (error) {
        console.error(`Error processing overdue task ${task._id}:`, error);
        skippedCount++;
      }
    }

    return { upcomingSent: upcomingCount, overdueSent: overdueCount, skipped: skippedCount };
  },
});

export const sendWeeklyDigest = internalMutation({
  args: {},
  handler: async (ctx): Promise<{ sent: number; skipped: number }> => {

    const allSettings = await ctx.db.query("settings").collect();
    const allDisabled = allSettings.length > 0 && allSettings.every(s => s.weeklyReports === false);
    if (allDisabled) {
      return { sent: 0, skipped: 0 };
    }

    const now = Date.now();
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
    const weekStart = new Date(weekAgo).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    const weekEnd = new Date(now).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

    const allAppointments = await ctx.db.query("appointments").collect();
    const upcomingAppointments = allAppointments
      .filter((apt) => apt.start > now && apt.start < now + 7 * 24 * 60 * 60 * 1000)
      .slice(0, 10)
      .map((apt) => `${apt.title || "Appointment"} — ${new Date(apt.start).toLocaleDateString()}`)
      .join("<br>") || "None";

    const allTasks = await ctx.db.query("tasks").collect();
    const overdueTasks = allTasks
      .filter((t) => t.status !== "completed" && t.dueDate < now)
      .slice(0, 10)
      .map((t) => `${t.title || "Task"} — Due ${new Date(t.dueDate).toLocaleDateString()}`)
      .join("<br>") || "None";

    const upcomingTasks = allTasks
      .filter((t) => t.status !== "completed" && t.dueDate >= now && t.dueDate < now + 7 * 24 * 60 * 60 * 1000)
      .slice(0, 10)
      .map((t) => `${t.title || "Task"} — Due ${new Date(t.dueDate).toLocaleDateString()}`)
      .join("<br>") || "None";

    const allInvoices = await ctx.db.query("invoices").collect();
    const pendingInvoices = allInvoices
      .filter((inv) => inv.status === "sent")
      .slice(0, 10)
      .map((inv) => `#${inv.invoiceNumber} — ${inv.total}`)
      .join("<br>") || "None";

    const overdueInvoices = allInvoices
      .filter((inv) => inv.status === "overdue")
      .slice(0, 10)
      .map((inv) => `#${inv.invoiceNumber} — ${inv.total}`)
      .join("<br>") || "None";

    const allCaseUpdates = await ctx.db.query("caseUpdates").collect();
    const recentCaseUpdates = allCaseUpdates
      .filter((cu) => cu.updatedAt > weekAgo)
      .slice(0, 10)
      .map((cu) => cu.description || "Status update")
      .join("<br>") || "None";

    const allClients = await ctx.db.query("clients").collect();
    const newClients = allClients
      .filter((c) => c.intakeDate > weekAgo)
      .slice(0, 10)
      .map((c) => c.name)
      .join("<br>") || "None";

    const totalRevenue = allInvoices
      .filter((inv) => inv.status === "paid" && inv.paidDate && inv.paidDate > weekAgo)
      .reduce((sum, inv) => sum + inv.total, 0);

    const outstandingBalance = allInvoices
      .filter((inv) => inv.status === "sent" || inv.status === "overdue")
      .reduce((sum, inv) => sum + inv.total, 0);

    const firstSettings = allSettings.length > 0 ? allSettings[0] : null;
    const currency = firstSettings?.currency || "KES";
    const formatCurrency = (amount: number) => {
      try {
        return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);
      } catch {
        return `${currency} ${amount.toFixed(2)}`;
      }
    };

    const teamMembers = await ctx.db.query("teamMembers").filter((q) => q.eq(q.field("status"), "active")).collect();

    let sentCount = 0;
    let skippedCount = 0;

    for (const member of teamMembers) {
      try {
        if (!member.email) {
          skippedCount++;
          continue;
        }

        await ctx.scheduler.runAfter(0, api.email.aiActions.sendAiWeeklyDigest, {
          to: member.email,
          recipientName: member.name || member.email.split("@")[0],
          weekStart,
          weekEnd,
          upcomingAppointments,
          overdueTasks,
          upcomingTasks,
          pendingInvoices,
          overdueInvoices,
          recentCaseUpdates,
          newClients,
          totalRevenue: totalRevenue > 0 ? formatCurrency(totalRevenue) : undefined,
          outstandingBalance: outstandingBalance > 0 ? formatCurrency(outstandingBalance) : undefined,
          userId: member.userId,
        });

        sentCount++;
      } catch (error) {
        console.error(`Error sending weekly digest to ${member.email}:`, error);
        skippedCount++;
      }
    }

    return { sent: sentCount, skipped: skippedCount };
  },
});
