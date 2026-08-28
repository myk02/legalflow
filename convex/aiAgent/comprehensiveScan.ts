import { query } from "../_generated/server";
import { requireStaff, getAuthUserId } from "../auth";
import { v } from "convex/values";

export const scan = query({
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    
    // Fetch all data filtered by user in parallel for performance
    const [
      clients,
      matters,
      tasks,
      appointments,
      timeEntries,
      invoices,
      documents,
      leads,
      communications,
      courtDates,
      activities,
    ] = await Promise.all([
      ctx.db.query("clients").withIndex("by_user", (q) => q.eq("userId", userId!)).collect(),
      ctx.db.query("matters").withIndex("by_user", (q) => q.eq("userId", userId!)).collect(),
      ctx.db.query("tasks").withIndex("by_user", (q) => q.eq("userId", userId!)).collect(),
      ctx.db.query("appointments").withIndex("by_user", (q) => q.eq("userId", userId!)).collect(),
      ctx.db.query("timeEntries").withIndex("by_user", (q) => q.eq("userId", userId!)).collect(),
      ctx.db.query("invoices").withIndex("by_user", (q) => q.eq("userId", userId!)).collect(),
      ctx.db.query("documents").withIndex("by_user", (q) => q.eq("userId", userId!)).collect(),
      ctx.db.query("leads").withIndex("by_user", (q) => q.eq("userId", userId!)).collect(),
      ctx.db.query("communicationLog").order("desc").take(500),
      ctx.db.query("courtDates").withIndex("by_user", (q) => q.eq("userId", userId!)).collect(),
      ctx.db.query("activityLogs").withIndex("by_user", (q) => q.eq("userId", userId!)).order("desc").take(1000),
    ]);

    // Calculate current date metrics
    const now = new Date();
    const nowMs = now.getTime();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const lastMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const lastMonthYear = currentMonth === 0 ? currentYear - 1 : currentYear;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayMs = today.getTime();
    
    const weekFromNow = new Date();
    weekFromNow.setDate(weekFromNow.getDate() + 7);
    const weekFromNowMs = weekFromNow.getTime();
    
    // Time ranges for analysis
    const oneDayAgo = nowMs - 24 * 60 * 60 * 1000;
    const oneWeekAgo = nowMs - 7 * 24 * 60 * 60 * 1000;
    const oneMonthAgo = nowMs - 30 * 24 * 60 * 60 * 1000;
    const thirtyDaysFromNow = nowMs + 30 * 24 * 60 * 60 * 1000;

    // ========== ENHANCED CLIENT ANALYSIS ==========
    const clientActivities = activities.filter(a => a.entityType === "client");
    const recentClientActivityIds = new Set(
      clientActivities.filter(a => a.timestamp > oneWeekAgo).map(a => a.entityId)
    );
    
    const activeClients = clients.filter(c => {
      // Consider active if they have a matter or recent activity
      const hasActiveMatter = matters.some(m => m.clientId === c._id && m.status !== "closed");
      const hasRecentActivity = recentClientActivityIds.has(c._id);
      return hasActiveMatter || hasRecentActivity;
    });

    const clientsWithPortal = clients.filter(c => c.portalAccess).length;
    
    const recentClientActivity = timeEntries.filter(t => {
      const date = new Date(t.date);
      return date.getTime() >= oneMonthAgo;
    });
    
    const clientsWithActivity = new Set(
      recentClientActivity.map(t => matters.find(m => m._id === t.matterId)?.clientId).filter(Boolean)
    );

    // Enhanced client metrics
    const newClientsThisWeek = clients.filter(c => c._creationTime > oneWeekAgo).length;
    const newClientsThisMonth = clients.filter(c => c._creationTime > oneMonthAgo).length;
    
    // Identify at-risk clients (no activity in 30 days)
    const atRiskClients = clients.filter(c => {
      const lastActivity = clientActivities.find(a => a.entityId === c._id);
      const hasActiveMatter = matters.some(m => m.clientId === c._id && m.status !== "closed");
      return hasActiveMatter && (!lastActivity || lastActivity.timestamp < oneMonthAgo);
    });

    const engagementRate = clients.length > 0 
      ? Math.round((activeClients.length / clients.length) * 100) 
      : 0;

    // ========== ENHANCED MATTER ANALYSIS ==========
    const activeMatters = matters.filter(m => m.status !== "closed" && m.status !== "Closed");
    const mattersByStatus: Record<string, number> = {};
    matters.forEach(m => {
      const status = m.status || "unknown";
      mattersByStatus[status] = (mattersByStatus[status] || 0) + 1;
    });

    const matterTasks = tasks.filter(t => t.matterId);
    const avgTasksPerMatter = activeMatters.length > 0 
      ? matterTasks.filter(t => t.status !== "Completed").length / activeMatters.length 
      : 0;

    const completedTasks = tasks.filter(t => t.status === "Completed").length;
    const completionRate = tasks.length > 0 ? (completedTasks / tasks.length) * 100 : 0;

    // Enhanced matter risk analysis - check overdue tasks instead of deadlines
    const mattersWithOverdueDeadlines = matters.filter(m => {
      const matterTasks = tasks.filter(t => t.matterId === m._id);
      return matterTasks.some(t => t.status !== "Completed" && new Date(t.dueDate).getTime() < nowMs);
    });

    const mattersWithNoRecentActivity = matters.filter(m => {
      if (m.status === "closed" || m.status === "Closed") return false;
      const matterTasks = tasks.filter(t => t.matterId === m._id);
      const hasOpenTasks = matterTasks.some(t => t.status !== "Completed");
      const recentTimeEntry = timeEntries.find(t => t.matterId === m._id && new Date(t.date).getTime() > oneWeekAgo);
      return !hasOpenTasks && !recentTimeEntry;
    });

    const matterHealthScore = activeMatters.length > 0
      ? Math.round(100 - ((mattersWithOverdueDeadlines.length + mattersWithNoRecentActivity.length) / activeMatters.length * 100))
      : 100;

    // ========== ENHANCED CALENDAR & DEADLINES ANALYSIS ==========
    const todayAppointments = appointments.filter(a => {
      const aptDate = new Date(a.start);
      aptDate.setHours(0, 0, 0, 0);
      return aptDate.getTime() === todayMs;
    });

    const weekAppointments = appointments.filter(a => {
      const aptDate = new Date(a.start);
      return aptDate >= today && aptDate <= weekFromNow;
    });

    const openTasks = tasks.filter(t => t.status !== "Completed");
    const overdueTasks = tasks.filter(t => {
      if (t.status === "Completed") return false;
      const due = new Date(t.dueDate);
      due.setHours(0, 0, 0, 0);
      return due < today;
    });

    // Enhanced deadline tracking using tasks as deadlines
    const overdueDeadlines = overdueTasks;
    const upcomingDeadlines = tasks.filter(t => {
      const dueDate = new Date(t.dueDate).getTime();
      return dueDate >= nowMs && dueDate < thirtyDaysFromNow && t.status !== "Completed";
    });
    const criticalDeadlines = tasks.filter(t => {
      const dueDate = new Date(t.dueDate).getTime();
      return dueDate >= nowMs && dueDate < nowMs + 7 * 24 * 60 * 60 * 1000 && t.status !== "Completed";
    });

    // Court dates analysis
    const upcomingCourtDates = courtDates.filter(c => c.dateTime >= nowMs && c.dateTime < thirtyDaysFromNow);
    const todayCourtDates = courtDates.filter(c => {
      const courtDate = new Date(c.dateTime);
      courtDate.setHours(0, 0, 0, 0);
      return courtDate.getTime() === todayMs;
    });

    // Calendar load score (0-100)
    const weeklyLoad = weekAppointments.length + criticalDeadlines.length + upcomingCourtDates.filter(c => c.dateTime < weekFromNowMs).length;
    const calendarLoadScore = Math.min(100, weeklyLoad * 5); // Each item = 5 points

    // ========== ENHANCED BILLING ANALYSIS ==========
    const thisMonthHours = timeEntries
      .filter(t => {
        const date = new Date(t.date);
        return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
      })
      .reduce((acc, t) => acc + (t.duration || 0), 0) / 60;

    const lastMonthHours = timeEntries
      .filter(t => {
        const date = new Date(t.date);
        return date.getMonth() === lastMonth && date.getFullYear() === lastMonthYear;
      })
      .reduce((acc, t) => acc + (t.duration || 0), 0) / 60;

    const unpaidInvoices = invoices.filter(i => i.status === "sent" || i.status === "overdue");
    const overdueInvoices = invoices.filter(i => i.status === "overdue");
    const paidInvoices = invoices.filter(i => i.status === "paid");
const totalOutstanding = unpaidInvoices.reduce((acc, i) => acc + (i.total || 0), 0);

    const totalPaid = paidInvoices.reduce((acc, i) => acc + (i.total || 0), 0);
    const collectionRate = totalPaid + totalOutstanding > 0 
      ? (totalPaid / (totalPaid + totalOutstanding)) * 100 
      : 0;

    const thisMonthRevenue = paidInvoices
      .filter(i => {
        const date = new Date(i.paidDate || i.issueDate);
        return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
      })
.reduce((acc, i) => acc + (i.total || 0), 0);

    // Enhanced billing metrics
    const recentTimeEntries = timeEntries.filter(t => new Date(t.date).getTime() > oneMonthAgo);
    const unbilledTimeEntries = recentTimeEntries.filter(t => !t.invoiceId);
    const unbilledHours = unbilledTimeEntries.reduce((sum, t) => sum + (t.duration || 0), 0) / 60;
    const estimatedUnbilledValue = unbilledHours * 150; // Assume $150/hr average

    const billingHealthScore = Math.round(
      Math.min(100, 
        (collectionRate * 0.5) + // 50% weight on collection
        (overdueInvoices.length === 0 ? 30 : Math.max(0, 30 - overdueInvoices.length * 5)) + // 30% weight on overdue
        (unbilledHours < 10 ? 20 : Math.max(0, 20 - unbilledHours)) // 20% weight on unbilled
      )
    );

    // ========== ENHANCED DOCUMENTS ANALYSIS ==========
    const recentDocuments = documents.filter(d => d._creationTime > oneWeekAgo);
    const documentsByType = documents.reduce((acc, d) => {
      const type = d.documentType || d.fileType || "other";
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // ========== ACTIVITY INTELLIGENCE ==========
    const recentActivities = activities.filter(a => a.timestamp > oneWeekAgo);
    const activityByPage = recentActivities.reduce((acc, a) => {
      const page = a.page ?? '';
      acc[page] = (acc[page] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const activityByType = recentActivities.reduce((acc, a) => {
      acc[a.activityType] = (acc[a.activityType] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const mostUsedPages = Object.entries(activityByPage)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([page, count]) => ({ page, count }));

    const productivityScore = Math.round(
      Math.min(100, (recentActivities.length / 7) * 2) // Avg 50 actions/day = 100 score
    );

    // Analyze Leads
    const newLeads = leads.filter(l => l.status === "new");
    const contactedLeads = leads.filter(l => l.status === "contacted");
    const convertedLeads = leads.filter(l => l.status === "converted");

    // ========== GENERATE ENHANCED CRITICAL ALERTS ==========
    const criticalAlerts: any[] = [];

    // Overdue invoices
    if (overdueInvoices.length > 0) {
      const overdueAmount = overdueInvoices.reduce((acc, i) => acc + (i.total || 0), 0);
      criticalAlerts.push({
        type: "invoice",
        title: "Overdue Invoices Need Attention",
        description: `${overdueInvoices.length} invoice${overdueInvoices.length > 1 ? 's' : ''} totaling $${overdueAmount.toLocaleString()} ${overdueInvoices.length > 1 ? 'are' : 'is'} overdue.`,
        count: overdueInvoices.length,
        severity: "high",
        actionLink: "/billing",
        actionLabel: "View Invoices",
      });
    }

    // Overdue deadlines
    if (overdueDeadlines.length > 0) {
      criticalAlerts.push({
        type: "deadline",
        title: "Overdue Deadlines",
        description: `${overdueDeadlines.length} deadline${overdueDeadlines.length > 1 ? 's' : ''} past due. Immediate action required.`,
        count: overdueDeadlines.length,
        severity: "critical",
        actionLink: "/calendar",
        actionLabel: "View Deadlines",
      });
    }

    // Overdue tasks
    if (overdueTasks.length > 0) {
      criticalAlerts.push({
        type: "task",
        title: "Overdue Tasks",
        description: `${overdueTasks.length} task${overdueTasks.length > 1 ? 's' : ''} past due date.`,
        count: overdueTasks.length,
        severity: "high",
        actionLink: "/matters?tab=tasks",
        actionLabel: "View Tasks",
      });
    }

    // Critical deadlines (next 7 days)
    if (criticalDeadlines.length > 0) {
      criticalAlerts.push({
        type: "deadline",
        title: "Upcoming Critical Deadlines",
        description: `${criticalDeadlines.length} deadline${criticalDeadlines.length > 1 ? 's' : ''} due within 7 days.`,
        count: criticalDeadlines.length,
        severity: "medium",
        actionLink: "/calendar",
        actionLabel: "Review Deadlines",
      });
    }

    // At-risk clients
    if (atRiskClients.length > 0) {
      criticalAlerts.push({
        type: "client",
        title: "Clients Need Attention",
        description: `${atRiskClients.length} active client${atRiskClients.length > 1 ? 's' : ''} with no activity in 30+ days.`,
        count: atRiskClients.length,
        severity: "medium",
        actionLink: "/clients",
        actionLabel: "Review Clients",
      });
    }

    // Stalled matters
    if (mattersWithNoRecentActivity.length > 0) {
      criticalAlerts.push({
        type: "matter",
        title: "Stalled Matters",
        description: `${mattersWithNoRecentActivity.length} active matter${mattersWithNoRecentActivity.length > 1 ? 's' : ''} with no recent progress.`,
        count: mattersWithNoRecentActivity.length,
        severity: "medium",
        actionLink: "/matters",
        actionLabel: "Review Matters",
      });
    }

    // Unbilled hours
    if (unbilledHours > 20) {
      criticalAlerts.push({
        type: "billing",
        title: "Significant Unbilled Hours",
        description: `${unbilledHours.toFixed(1)} hours of unbilled time (~$${estimatedUnbilledValue.toLocaleString()}).`,
        count: Math.round(unbilledHours),
        severity: "medium",
        actionLink: "/billing",
        actionLabel: "Create Invoices",
      });
    }

    // New leads
    if (newLeads.length >= 3) {
      criticalAlerts.push({
        type: "lead",
        title: "New Leads Awaiting Contact",
        description: `${newLeads.length} new leads in pipeline. Quick response increases conversion by 40%.`,
        count: newLeads.length,
        severity: "medium",
        actionLink: "/intake",
        actionLabel: "Contact Leads",
      });
    }

    // Today's court dates
    if (todayCourtDates.length > 0) {
      criticalAlerts.push({
        type: "court",
        title: "Court Dates Today",
        description: `${todayCourtDates.length} court appearance${todayCourtDates.length > 1 ? 's' : ''} scheduled today.`,
        count: todayCourtDates.length,
        severity: "critical",
        actionLink: "/calendar",
        actionLabel: "View Details",
      });
    }

    // Tomorrow appointments
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowMs = tomorrow.getTime();
    const tomorrowAppointments = appointments.filter(a => {
      const aptDate = new Date(a.start);
      aptDate.setHours(0, 0, 0, 0);
      return aptDate.getTime() === tomorrowMs;
    });

    if (tomorrowAppointments.length > 0) {
      criticalAlerts.push({
        type: "appointment",
        title: "Appointments Tomorrow",
        description: `${tomorrowAppointments.length} appointment${tomorrowAppointments.length > 1 ? 's' : ''} scheduled for tomorrow.`,
        count: tomorrowAppointments.length,
        severity: "low",
        actionLink: "/calendar",
        actionLabel: "View Calendar",
      });
    }

    // Sort by severity
    const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    criticalAlerts.sort((a, b) => severityOrder[a.severity as keyof typeof severityOrder] - severityOrder[b.severity as keyof typeof severityOrder]);

    // ========== GENERATE AI INSIGHTS & RECOMMENDATIONS ==========
    const recommendations: any[] = [];

    // Lead follow-up
    if (newLeads.length > 0) {
      recommendations.push({
        type: "opportunity",
        title: `Contact ${newLeads.length} New Lead${newLeads.length > 1 ? 's' : ''}`,
        description: "Respond quickly to increase conversion rates.",
        impact: "Can improve conversion by up to 40%",
        actionLink: "/intake",
        actionLabel: "View Leads",
      });
    }

    // Invoice follow-up
    if (overdueInvoices.length > 0) {
      recommendations.push({
        type: "warning",
        title: "Follow Up on Overdue Invoices",
        description: `${overdueInvoices.length} invoice${overdueInvoices.length > 1 ? 's' : ''} need follow-up.`,
        impact: "Improve cash flow immediately",
        actionLink: "/billing",
        actionLabel: "Send Reminders",
      });
    }

    // Task management
    if (avgTasksPerMatter > 8) {
      recommendations.push({
        type: "suggestion",
        title: "Review High-Load Matters",
        description: `Average of ${avgTasksPerMatter.toFixed(1)} tasks per matter. Consider task prioritization.`,
        impact: "Better resource allocation",
        actionLink: "/matters",
        actionLabel: "Review Matters",
      });
    }

    // Time tracking
    const weeklyTimeEntries = timeEntries.filter(t => new Date(t.date).getTime() >= oneWeekAgo);
    if (weeklyTimeEntries.length === 0 && activeMatters.length > 0) {
      recommendations.push({
        type: "warning",
        title: "Log Time for Active Matters",
        description: "No time entries logged this week.",
        impact: "Capture all billable hours",
        actionLink: "/billing",
        actionLabel: "Log Time",
      });
    }

    // Client engagement
    if (atRiskClients.length > 0) {
      recommendations.push({
        type: "suggestion",
        title: "Re-engage At-Risk Clients",
        description: `${atRiskClients.length} client${atRiskClients.length > 1 ? 's' : ''} haven't been contacted in 30+ days.`,
        impact: "Prevent client churn",
        actionLink: "/clients",
        actionLabel: "Contact Clients",
      });
    }

    // Document organization
    if (documents.length > 0 && recentDocuments.length === 0) {
      recommendations.push({
        type: "suggestion",
        title: "Update Document Repository",
        description: "No documents uploaded this week.",
        impact: "Keep records current",
        actionLink: "/documents",
        actionLabel: "Upload Documents",
      });
    }

    // Activity insights
    if (mostUsedPages.length > 0) {
      const topPage = mostUsedPages[0];
      recommendations.push({
        type: "info",
        title: `Most Active: ${topPage.page}`,
        description: `You've spent most time on ${topPage.page} (${topPage.count} actions this week).`,
        impact: "Understanding your workflow patterns",
        actionLink: `/${topPage.page.toLowerCase()}`,
        actionLabel: "Continue Work",
      });
    }

    // ========== CALCULATE ENHANCED PRACTICE HEALTH SCORE ==========
    let healthScore = 0;
    
    // Collection rate (15 points)
    healthScore += Math.min(15, (collectionRate / 100) * 15);
    
    // Billable hours trend (12 points)
    if (lastMonthHours > 0) {
      const hoursTrend = (thisMonthHours / lastMonthHours) - 1;
      healthScore += Math.min(12, Math.max(0, 8 + (hoursTrend * 40)));
    } else {
      healthScore += 8;
    }
    
    // Task completion (12 points)
    healthScore += Math.min(12, (completionRate / 100) * 12);
    
    // Client engagement (12 points)
    healthScore += Math.min(12, (engagementRate / 100) * 12);
    
    // Matter health (12 points)
    healthScore += Math.min(12, (matterHealthScore / 100) * 12);
    
    // Lead response (8 points)
    const leadResponseScore = newLeads.length === 0 ? 8 : Math.max(0, 8 - newLeads.length);
    healthScore += leadResponseScore;
    
    // Calendar utilization (8 points)
    healthScore += Math.min(8, weekAppointments.length > 0 ? 8 : 4);
    
    // Document organization (8 points)
    healthScore += documents.length > 0 ? 8 : 4;
    
    // Activity/productivity (8 points)
    healthScore += Math.min(8, (productivityScore / 100) * 8);
    
    // Billing health (5 points)
    healthScore += Math.min(5, (billingHealthScore / 100) * 5);
    
    // Penalties for critical issues
    if (overdueDeadlines.length > 0) healthScore -= Math.min(10, overdueDeadlines.length * 2);
    if (overdueInvoices.length > 0) healthScore -= Math.min(5, overdueInvoices.length);
    if (overdueTasks.length > 0) healthScore -= Math.min(5, overdueTasks.length);
    if (atRiskClients.length > 0) healthScore -= Math.min(5, atRiskClients.length);
    
    healthScore = Math.max(0, Math.min(100, Math.round(healthScore)));

    // Executive Summary
    const executiveSummary = {
      headline: healthScore >= 80 
        ? "Your practice is performing well with strong metrics across the board."
        : healthScore >= 60
        ? "Your practice is stable with some areas for improvement."
        : "Your practice needs attention in several key areas.",
      keyMetrics: [
        {
          label: "Collection",
          value: `${Math.round(collectionRate)}%`,
          trend: collectionRate >= 80 ? "up" : collectionRate >= 60 ? "flat" : "down",
        },
        {
          label: "Active Matters",
          value: activeMatters.length,
          trend: "flat",
        },
        {
          label: "Hours MTD",
          value: `${thisMonthHours.toFixed(1)}h`,
          trend: thisMonthHours > lastMonthHours ? "up" : thisMonthHours < lastMonthHours ? "down" : "flat",
        },
      ],
      topPriorities: criticalAlerts.slice(0, 3).map(a => a.title),
    };

    return {
      timestamp: nowMs,
      healthScore,
      executiveSummary,
      criticalAlerts,
      insights: recommendations,
      modules: {
        clients: {
          total: clients.length,
          active: activeClients.length,
          inactive: clients.length - activeClients.length,
          atRisk: atRiskClients.length,
          withPortalAccess: clientsWithPortal,
          engagementRate,
          newThisWeek: newClientsThisWeek,
          newThisMonth: newClientsThisMonth,
        },
        matters: {
          total: matters.length,
          active: activeMatters.length,
          byStatus: mattersByStatus,
          withOverdueDeadlines: mattersWithOverdueDeadlines.length,
          stalled: mattersWithNoRecentActivity.length,
          healthScore: matterHealthScore,
          avgTasksPerMatter: Math.round(avgTasksPerMatter * 10) / 10,
        },
        calendar: {
          todayAppointments: todayAppointments.length,
          weekAppointments: weekAppointments.length,
          todayCourtDates: todayCourtDates.length,
          upcomingCourtDates: upcomingCourtDates.length,
          overdueDeadlines: overdueDeadlines.length,
          upcomingDeadlines: upcomingDeadlines.length,
          criticalDeadlines: criticalDeadlines.length,
          loadScore: calendarLoadScore,
        },
        tasks: {
          total: tasks.length,
          open: openTasks.length,
          overdue: overdueTasks.length,
          completed: completedTasks,
          completionRate: Math.round(completionRate),
        },
        billing: {
          hoursThisMonth: Math.round(thisMonthHours * 10) / 10,
          hoursLastMonth: Math.round(lastMonthHours * 10) / 10,
          revenueThisMonth: Math.round(thisMonthRevenue),
          outstanding: Math.round(totalOutstanding),
          overdueInvoices: overdueInvoices.length,
          unpaidInvoices: unpaidInvoices.length,
          collectionRate: Math.round(collectionRate),
          unbilledHours: Math.round(unbilledHours * 10) / 10,
          estimatedUnbilledValue: Math.round(estimatedUnbilledValue),
          healthScore: billingHealthScore,
        },
        documents: {
          total: documents.length,
          recentUploads: recentDocuments.length,
          byType: documentsByType,
        },
        leads: {
          total: leads.length,
          new: newLeads.length,
          contacted: contactedLeads.length,
          converted: convertedLeads.length,
          conversionRate: leads.length > 0 ? Math.round((convertedLeads.length / leads.length) * 100) : 0,
        },
        activity: {
          total: recentActivities.length,
          byPage: activityByPage,
          byType: activityByType,
          mostUsedPages,
          productivityScore,
        },
      },
    };
  },
});
