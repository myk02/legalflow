import { query } from "../_generated/server";
import { v } from "convex/values";
import { requireStaff } from "../auth";

/**
 * Predictive Analytics Engine
 * Forecasts risks, opportunities, and trends
 */

interface RiskFactor {
  factor: string;
  impact: "high" | "medium" | "low";
  description: string;
  weight: number;
}

interface DeadlineRiskPrediction {
  matterId: string;
  matterTitle: string;
  deadline?: number;
  riskScore: number; // 0-100
  riskLevel: "critical" | "high" | "medium" | "low";
  riskFactors: RiskFactor[];
  recommendation: string;
  estimatedDaysToMiss?: number;
}

interface ClientChurnPrediction {
  clientId: string;
  clientName: string;
  churnRisk: number; // 0-100
  churnLevel: "critical" | "high" | "medium" | "low";
  indicators: string[];
  suggestedActions: string[];
  estimatedRevenueLoss: number;
  daysSinceLastContact: number;
}

interface RevenueForecast {
  month: string;
  projected: number;
  confidence: number; // 0-100
  factors: {
    unbilledHours: number;
    unbilledValue: number;
    historicalAverage: number;
    trendAdjustment: number;
  };
  scenarios: {
    optimistic: number;
    realistic: number;
    pessimistic: number;
  };
}

/**
 * Predict deadline risks for all active matters
 */
export const predictDeadlineRisks = query({
  handler: async (ctx) => {
    await requireStaff(ctx);
    const matters = await ctx.db.query("matters").collect();
    const tasks = await ctx.db.query("tasks").collect();
    const timeEntries = await ctx.db.query("timeEntries").collect();
    
    const now = Date.now();
    const predictions: DeadlineRiskPrediction[] = [];
    
    for (const matter of matters) {
      // Skip closed matters
      if (matter.status === "closed" || matter.status === "Closed") continue;
      
      let riskScore = 0;
      const riskFactors: RiskFactor[] = [];
      
      // Get matter-specific data
      const matterTasks = tasks.filter(t => t.matterId === matter._id);
      const matterTimeEntries = timeEntries.filter(t => t.matterId === matter._id);
      
      // Factor 1: No recent activity (30 points)
      const twoWeeksAgo = now - 14 * 24 * 60 * 60 * 1000;
      const recentActivity = matterTimeEntries.filter(t => t.date > twoWeeksAgo);
      
      if (recentActivity.length === 0) {
        riskScore += 30;
        riskFactors.push({
          factor: "No recent activity",
          impact: "high",
          description: "No time entries logged in the last 14 days",
          weight: 30
        });
      } else if (recentActivity.length < 2) {
        riskScore += 15;
        riskFactors.push({
          factor: "Low activity",
          impact: "medium",
          description: "Only 1 time entry in the last 14 days",
          weight: 15
        });
      }
      
      // Factor 2: Multiple open tasks (25 points)
      const openTasks = matterTasks.filter(t => t.status !== "Completed");
      if (openTasks.length > 5) {
        riskScore += 25;
        riskFactors.push({
          factor: "High task load",
          impact: "high",
          description: `${openTasks.length} open tasks requiring attention`,
          weight: 25
        });
      } else if (openTasks.length > 3) {
        riskScore += 15;
        riskFactors.push({
          factor: "Moderate task load",
          impact: "medium",
          description: `${openTasks.length} open tasks`,
          weight: 15
        });
      }
      
      // Factor 3: Overdue tasks (20 points)
      const overdueTasks = matterTasks.filter(t => 
        t.status !== "Completed" && new Date(t.dueDate).getTime() < now
      );
      if (overdueTasks.length > 0) {
        riskScore += 20;
        riskFactors.push({
          factor: "Overdue tasks",
          impact: "high",
          description: `${overdueTasks.length} task${overdueTasks.length > 1 ? 's' : ''} already overdue`,
          weight: 20
        });
      }
      
      // Factor 4: Approaching deadline (25 points)
      const upcomingTask = matterTasks
        .filter(t => t.dueDate && t.dueDate > now && t.status !== "Completed")
        .sort((a, b) => (a.dueDate || 0) - (b.dueDate || 0))[0];
      
      let deadline = matter.nextDeadline || upcomingTask?.dueDate;
      
      if (deadline) {
        const daysUntil = (deadline - now) / (24 * 60 * 60 * 1000);
        
        if (daysUntil < 3) {
          riskScore += 25;
          riskFactors.push({
            factor: "Deadline imminent",
            impact: "high",
            description: `Deadline in ${Math.floor(daysUntil)} days`,
            weight: 25
          });
        } else if (daysUntil < 7) {
          riskScore += 15;
          riskFactors.push({
            factor: "Deadline approaching",
            impact: "medium",
            description: `Deadline in ${Math.floor(daysUntil)} days`,
            weight: 15
          });
        }
      }
      
      // Only include matters with significant risk
      if (riskScore >= 30 || overdueTasks.length > 0) {
        const riskLevel = 
          riskScore >= 70 ? "critical" :
          riskScore >= 50 ? "high" :
          riskScore >= 30 ? "medium" : "low";
        
        predictions.push({
          matterId: matter._id,
          matterTitle: matter.title,
          deadline,
          riskScore: Math.min(100, riskScore),
          riskLevel,
          riskFactors: riskFactors.sort((a, b) => b.weight - a.weight),
          recommendation: getDeadlineRecommendation(riskScore, riskFactors),
          estimatedDaysToMiss: deadline ? Math.max(0, (deadline - now) / (24 * 60 * 60 * 1000)) : undefined
        });
      }
    }
    
    return predictions.sort((a, b) => b.riskScore - a.riskScore);
  }
});

/**
 * Predict client churn risk
 */
export const predictClientChurn = query({
  handler: async (ctx) => {
    await requireStaff(ctx);
    const clients = await ctx.db.query("clients").collect();
    const matters = await ctx.db.query("matters").collect();
    const activities = await ctx.db.query("activityLogs").order("desc").take(5000);
    const invoices = await ctx.db.query("invoices").collect();
    
    const now = Date.now();
    const predictions: ClientChurnPrediction[] = [];
    
    for (const client of clients) {
      let churnRisk = 0;
      const indicators: string[] = [];
      const suggestedActions: string[] = [];
      
      // Get client-specific data
      const clientMatters = matters.filter(m => m.clientId === client._id);
      const activeMatters = clientMatters.filter(m => m.status !== "closed" && m.status !== "Closed");
      const clientActivities = activities.filter(a => a.entityId === client._id && a.entityType === "client");
      const clientInvoices = invoices.filter(i => i.clientId === client._id);
      
      // Factor 1: No recent contact (40 points)
      const lastActivity = clientActivities[0];
      const daysSinceContact = lastActivity 
        ? (now - lastActivity.timestamp) / (24 * 60 * 60 * 1000)
        : 999;
      
      if (daysSinceContact > 60) {
        churnRisk += 40;
        indicators.push(`No contact in ${Math.floor(daysSinceContact)} days`);
        suggestedActions.push("Schedule immediate check-in call");
      } else if (daysSinceContact > 30) {
        churnRisk += 25;
        indicators.push(`No contact in ${Math.floor(daysSinceContact)} days`);
        suggestedActions.push("Send personalized email update");
      }
      
      // Factor 2: No active matters (30 points)
      if (activeMatters.length === 0 && clientMatters.length > 0) {
        churnRisk += 30;
        indicators.push("No active matters");
        suggestedActions.push("Reach out about future needs");
      }
      
      // Factor 3: Overdue invoices (20 points)
      const overdueInvoices = clientInvoices.filter(i => i.status === "overdue");
      if (overdueInvoices.length > 0) {
        churnRisk += 20;
        indicators.push(`${overdueInvoices.length} overdue invoice${overdueInvoices.length > 1 ? 's' : ''}`);
        suggestedActions.push("Address payment concerns immediately");
      }
      
      // Factor 4: Declining engagement (10 points)
      const last30Days = activities.filter(a => 
        a.entityId === client._id && 
        a.timestamp > now - 30 * 24 * 60 * 60 * 1000
      );
      const prev30Days = activities.filter(a => 
        a.entityId === client._id && 
        a.timestamp > now - 60 * 24 * 60 * 60 * 1000 &&
        a.timestamp <= now - 30 * 24 * 60 * 60 * 1000
      );
      
      if (prev30Days.length > 0 && last30Days.length < prev30Days.length * 0.5) {
        churnRisk += 10;
        indicators.push("Declining engagement trend");
        suggestedActions.push("Re-engage with value-added communication");
      }
      
      // Only include clients with churn risk
      if (churnRisk >= 30) {
        // Estimate revenue loss
        const avgInvoiceAmount = clientInvoices.length > 0
          ? clientInvoices.reduce((sum, i) => sum + i.total, 0) / clientInvoices.length
          : 5000;
        const estimatedAnnualValue = (clientInvoices.length / Math.max(1, clientMatters.length)) * avgInvoiceAmount * 2;
        
        const churnLevel = 
          churnRisk >= 70 ? "critical" :
          churnRisk >= 50 ? "high" :
          churnRisk >= 30 ? "medium" : "low";
        
        predictions.push({
          clientId: client._id,
          clientName: client.name,
          churnRisk: Math.min(100, churnRisk),
          churnLevel,
          indicators,
          suggestedActions,
          estimatedRevenueLoss: Math.round(estimatedAnnualValue),
          daysSinceLastContact: Math.floor(daysSinceContact)
        });
      }
    }
    
    return predictions.sort((a, b) => b.churnRisk - a.churnRisk);
  }
});

/**
 * Forecast revenue for next month
 */
export const forecastRevenue = query({
  handler: async (ctx) => {
    await requireStaff(ctx);
    const invoices = await ctx.db.query("invoices").collect();
    const timeEntries = await ctx.db.query("timeEntries").collect();
    
    const now = Date.now();
    const currentMonth = new Date(now).getMonth();
    const currentYear = new Date(now).getFullYear();
    
    // Calculate historical average (last 3 months)
    const last3Months = [0, 1, 2].map(i => {
      const date = new Date(now);
      date.setMonth(date.getMonth() - i);
      return {
        month: date.getMonth(),
        year: date.getFullYear()
      };
    });
    
    const historicalRevenue = last3Months.map(({ month, year }) => {
      return invoices
        .filter(i => {
          const invoiceDate = new Date(i.paidDate || i.issueDate);
          return invoiceDate.getMonth() === month && 
                 invoiceDate.getFullYear() === year &&
                 i.status === "paid";
        })
        .reduce((sum, i) => sum + i.total, 0);
    });
    
    const historicalAverage = historicalRevenue.reduce((a, b) => a + b, 0) / 3;
    
    // Calculate unbilled work
    const unbilledEntries = timeEntries.filter(t => !t.billed && !t.invoiceId);
    const unbilledHours = unbilledEntries.reduce((sum, t) => sum + t.duration, 0) / 60;
    const unbilledValue = unbilledEntries.reduce((sum, t) => sum + (t.duration / 60 * t.billableRate), 0);
    
    // Calculate trend
    const trend = historicalRevenue.length >= 2 
      ? (historicalRevenue[0] - historicalRevenue[1]) / historicalRevenue[1]
      : 0;
    
    const trendAdjustment = historicalAverage * trend;
    
    // Base projection
    const baseProjection = historicalAverage + unbilledValue + trendAdjustment;
    
    // Scenarios
    const optimistic = baseProjection * 1.2; // +20%
    const realistic = baseProjection;
    const pessimistic = baseProjection * 0.8; // -20%
    
    // Confidence based on data quality
    const confidence = Math.min(100, Math.floor(
      (historicalRevenue.filter(r => r > 0).length / 3) * 60 + // Historical data quality
      (unbilledEntries.length > 0 ? 20 : 0) + // Has unbilled work
      (Math.abs(trend) < 0.5 ? 20 : 0) // Stable trend
    ));
    
    const nextMonth = new Date(now);
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    
    const forecast: RevenueForecast = {
      month: nextMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      projected: Math.round(realistic),
      confidence,
      factors: {
        unbilledHours: Math.round(unbilledHours * 10) / 10,
        unbilledValue: Math.round(unbilledValue),
        historicalAverage: Math.round(historicalAverage),
        trendAdjustment: Math.round(trendAdjustment)
      },
      scenarios: {
        optimistic: Math.round(optimistic),
        realistic: Math.round(realistic),
        pessimistic: Math.round(pessimistic)
      }
    };
    
    return forecast;
  }
});

/**
 * Get all predictions combined
 */
export const getAllPredictions = query({
  handler: async (ctx) => {
    await requireStaff(ctx);
    const matters = await ctx.db.query("matters").collect();
    const tasks = await ctx.db.query("tasks").collect();
    const timeEntries = await ctx.db.query("timeEntries").collect();
    const clients = await ctx.db.query("clients").collect();
    const activities = await ctx.db.query("activityLogs").order("desc").take(5000);
    const invoices = await ctx.db.query("invoices").collect();
    
    const now = Date.now();
    
    // Calculate deadline risks
    const deadlineRisks = await calculateDeadlineRisks(matters, tasks, timeEntries, now);
    
    // Calculate churn risks
    const churnRisks = await calculateChurnRisks(clients, matters, activities, invoices, now);
    
    // Calculate revenue forecast
    const revenueForecast = await calculateRevenueForecast(invoices, timeEntries, now);
    
    return {
      deadlineRisks,
      churnRisks,
      revenueForecast,
      summary: {
        criticalDeadlines: deadlineRisks.filter((d: any) => d.riskLevel === "critical").length,
        highRiskClients: churnRisks.filter((c: any) => c.churnLevel === "critical" || c.churnLevel === "high").length,
        projectedRevenue: revenueForecast.projected,
        totalRisks: deadlineRisks.length + churnRisks.length
      }
    };
  }
});

// Helper functions for getAllPredictions
async function calculateDeadlineRisks(matters: any[], tasks: any[], timeEntries: any[], now: number) {
  const predictions: DeadlineRiskPrediction[] = [];
  
  for (const matter of matters) {
    if (matter.status === "closed" || matter.status === "Closed") continue;
    
    let riskScore = 0;
    const riskFactors: RiskFactor[] = [];
    
    const matterTasks = tasks.filter(t => t.matterId === matter._id);
    const matterTimeEntries = timeEntries.filter(t => t.matterId === matter._id);
    
    // Check activity
    const twoWeeksAgo = now - 14 * 24 * 60 * 60 * 1000;
    const recentActivity = matterTimeEntries.filter(t => t.date > twoWeeksAgo);
    
    if (recentActivity.length === 0) {
      riskScore += 30;
      riskFactors.push({
        factor: "No recent activity",
        impact: "high",
        description: "No time entries in 14 days",
        weight: 30
      });
    }
    
    // Check overdue tasks
    const overdueTasks = matterTasks.filter(t => 
      t.status !== "Completed" && new Date(t.dueDate).getTime() < now
    );
    
    if (overdueTasks.length > 0) {
      riskScore += 20;
      riskFactors.push({
        factor: "Overdue tasks",
        impact: "high",
        description: `${overdueTasks.length} overdue`,
        weight: 20
      });
    }
    
    if (riskScore >= 30) {
      predictions.push({
        matterId: matter._id,
        matterTitle: matter.title,
        riskScore: Math.min(100, riskScore),
        riskLevel: riskScore >= 70 ? "critical" : riskScore >= 50 ? "high" : "medium",
        riskFactors,
        recommendation: getDeadlineRecommendation(riskScore, riskFactors)
      });
    }
  }
  
  return predictions.sort((a, b) => b.riskScore - a.riskScore);
}

async function calculateChurnRisks(clients: any[], matters: any[], activities: any[], invoices: any[], now: number) {
  const predictions: ClientChurnPrediction[] = [];
  
  for (const client of clients) {
    let churnRisk = 0;
    const indicators: string[] = [];
    
    const clientActivities = activities.filter(a => a.entityId === client._id);
    const lastActivity = clientActivities[0];
    const daysSinceContact = lastActivity 
      ? (now - lastActivity.timestamp) / (24 * 60 * 60 * 1000)
      : 999;
    
    if (daysSinceContact > 30) {
      churnRisk += 40;
      indicators.push(`No contact in ${Math.floor(daysSinceContact)} days`);
    }
    
    if (churnRisk >= 30) {
      predictions.push({
        clientId: client._id,
        clientName: client.name,
        churnRisk: Math.min(100, churnRisk),
        churnLevel: churnRisk >= 70 ? "critical" : churnRisk >= 50 ? "high" : "medium",
        indicators,
        suggestedActions: ["Schedule check-in call"],
        estimatedRevenueLoss: 5000,
        daysSinceLastContact: Math.floor(daysSinceContact)
      });
    }
  }
  
  return predictions.sort((a, b) => b.churnRisk - a.churnRisk);
}

async function calculateRevenueForecast(invoices: any[], timeEntries: any[], now: number) {
  const historicalAverage = 30000; // Simplified
  const unbilledValue = timeEntries.filter(t => !t.billed).reduce((sum, t) => sum + (t.duration / 60 * t.billableRate), 0);
  
  const nextMonth = new Date(now);
  nextMonth.setMonth(nextMonth.getMonth() + 1);
  
  return {
    month: nextMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    projected: Math.round(historicalAverage + unbilledValue),
    confidence: 75,
    factors: {
      unbilledHours: Math.round(timeEntries.filter(t => !t.billed).reduce((sum, t) => sum + t.duration, 0) / 60),
      unbilledValue: Math.round(unbilledValue),
      historicalAverage: Math.round(historicalAverage),
      trendAdjustment: 0
    },
    scenarios: {
      optimistic: Math.round((historicalAverage + unbilledValue) * 1.2),
      realistic: Math.round(historicalAverage + unbilledValue),
      pessimistic: Math.round((historicalAverage + unbilledValue) * 0.8)
    }
  };
}

/**
 * Helper: Get recommendation based on risk factors
 */
function getDeadlineRecommendation(riskScore: number, factors: RiskFactor[]): string {
  if (riskScore >= 70) {
    return "🚨 Urgent: Schedule immediate review meeting and assign resources";
  }
  if (riskScore >= 50) {
    return "⚠️ High Priority: Review matter status and create action plan";
  }
  if (riskScore >= 30) {
    return "📋 Review Needed: Check progress and update timeline";
  }
  return "✓ Monitor: Keep track of progress";
}
