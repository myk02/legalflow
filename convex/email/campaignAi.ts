"use node";

/**
 * AI Campaign Generator
 *
 * Uses OpenRouter to generate professional email campaign content
 * based on the firm's actual data: practice areas, clients, matters,
 * leads, invoices, appointments, document templates, and settings.
 */

import { action } from "../_generated/server";
import { v } from "convex/values";
import { api } from "../_generated/api";

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free";
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

type CampaignGoal =
  | "newsletter"
  | "client_retention"
  | "lead_conversion"
  | "service_promotion"
  | "event_invitation"
  | "seasonal_greeting"
  | "payment_reminder"
  | "feedback_request"
  | "re_engagement"
  | "custom";

async function buildSiteContext(ctx: any): Promise<string> {
  const sections: string[] = [];

  // Firm settings
  try {
    const settings = await ctx.runQuery(api.settings.get);
    if (settings) {
      const firmInfo = [
        `FIRM PROFILE:`,
        `  Name: ${settings.firmName || "Not set"}`,
        `  Address: ${settings.firmAddress || "Not set"}`,
        `  Phone: ${settings.firmPhone || "Not set"}`,
        `  Email: ${settings.firmEmail || "Not set"}`,
        `  Website: ${settings.firmWebsite || "Not set"}`,
        `  Currency: ${settings.currency || "KES"}`,
        `  Default Hourly Rate: ${settings.defaultHourlyRate || "Not set"}`,
        `  Payment Terms: ${settings.paymentTerms || "Not set"} days`,
      ];
      if (settings.practiceAreas && settings.practiceAreas.length > 0) {
        firmInfo.push(`  Practice Areas: ${settings.practiceAreas.join(", ")}`);
      }
      sections.push(firmInfo.join("\n"));
    }
  } catch {
    sections.push("FIRM PROFILE: Not available");
  }

  // Client statistics
  try {
    const clients = await ctx.runQuery(api.clients.list);
    const totalClients = clients?.length || 0;
    const recentClients = clients?.filter(
      (c: any) => c.intakeDate && c.intakeDate > Date.now() - 30 * 24 * 60 * 60 * 1000
    ).length || 0;
    sections.push(
      `CLIENT STATISTICS:\n  Total clients: ${totalClients}\n  New clients (last 30 days): ${recentClients}`
    );
  } catch {
    sections.push("CLIENT STATISTICS: Not available");
  }

  // Matter statistics
  try {
    const matters = await ctx.runQuery(api.matters.getAll);
    const activeMatters = matters?.filter((m: any) => m.status === "active").length || 0;
    const openMatters = matters?.filter((m: any) => m.status === "open").length || 0;
    const reviewMatters = matters?.filter((m: any) => m.status === "review").length || 0;
    const closedMatters = matters?.filter((m: any) => m.status === "closed").length || 0;
    const awaitingClientMatters = matters?.filter((m: any) => m.status === "awaiting_client").length || 0;

    // Practice area breakdown
    const practiceAreaBreakdown: Record<string, number> = {};
    matters?.forEach((m: any) => {
      const pa = m.practiceArea || "Unspecified";
      practiceAreaBreakdown[pa] = (practiceAreaBreakdown[pa] || 0) + 1;
    });
    const paBreakdownStr = Object.entries(practiceAreaBreakdown)
      .map(([pa, count]) => `    ${pa}: ${count}`)
      .join("\n");

    sections.push(
      `MATTER STATISTICS:\n  Active: ${activeMatters}\n  Open: ${openMatters}\n  Under Review: ${reviewMatters}\n  Awaiting Client: ${awaitingClientMatters}\n  Closed: ${closedMatters}\n  By Practice Area:\n${paBreakdownStr}`
    );
  } catch {
    sections.push("MATTER STATISTICS: Not available");
  }

  // Lead pipeline
  try {
    const leads = await ctx.runQuery(api.intake.listLeads);
    if (leads && leads.length > 0) {
      const byStatus: Record<string, number> = {};
      leads.forEach((l: any) => {
        const s = l.status || "unknown";
        byStatus[s] = (byStatus[s] || 0) + 1;
      });
      const statusStr = Object.entries(byStatus)
        .map(([s, c]) => `    ${s}: ${c}`)
        .join("\n");
      sections.push(
        `LEAD PIPELINE:\n  Total leads: ${leads.length}\n  By Status:\n${statusStr}`
      );
    } else {
      sections.push("LEAD PIPELINE: No leads in system");
    }
  } catch {
    sections.push("LEAD PIPELINE: Not available");
  }

  // Financial overview
  try {
    const invoices = await ctx.runQuery(api.invoices.list);
    if (invoices && invoices.length > 0) {
      const totalRevenue = invoices
        .filter((i: any) => i.status === "paid")
        .reduce((sum: number, i: any) => sum + (i.total || 0), 0);
      const outstanding = invoices
        .filter((i: any) => i.status === "overdue" || i.status === "sent")
        .reduce((sum: number, i: any) => sum + (i.total || 0), 0);
      const overdueCount = invoices.filter((i: any) => i.status === "overdue").length;
      sections.push(
        `FINANCIAL OVERVIEW:\n  Total revenue (paid invoices): ${totalRevenue}\n  Outstanding: ${outstanding}\n  Overdue invoices: ${overdueCount}`
      );
    } else {
      sections.push("FINANCIAL OVERVIEW: No invoices yet");
    }
  } catch {
    sections.push("FINANCIAL OVERVIEW: Not available");
  }

  // Document templates
  try {
    const templates = await ctx.runQuery(api.documentTemplates.list);
    if (templates && templates.length > 0) {
      const byCategory: Record<string, number> = {};
      templates.forEach((t: any) => {
        const cat = t.category || "Other";
        byCategory[cat] = (byCategory[cat] || 0) + 1;
      });
      const catStr = Object.entries(byCategory)
        .map(([c, n]) => `    ${c}: ${n}`)
        .join("\n");
      const templateNames = templates
        .filter((t: any) => t.isActive)
        .map((t: any) => `    - ${t.name}${t.practiceArea ? ` (${t.practiceArea})` : ""}`)
        .join("\n");
      sections.push(
        `DOCUMENT TEMPLATES:\n  Total: ${templates.length}\n  By Category:\n${catStr}\n  Active Templates:\n${templateNames}`
      );
    } else {
      sections.push("DOCUMENT TEMPLATES: No templates yet");
    }
  } catch {
    sections.push("DOCUMENT TEMPLATES: Not available");
  }

  // Upcoming appointments
  try {
    const appointments = await ctx.runQuery(api.appointments.list);
    if (appointments && appointments.length > 0) {
      const now = Date.now();
      const upcoming = appointments
        .filter((a: any) => a.start > now)
        .sort((a: any, b: any) => a.start - b.start)
        .slice(0, 5);
      if (upcoming.length > 0) {
        const aptStr = upcoming
          .map(
            (a: any) =>
              `    - ${a.title} on ${new Date(a.start).toLocaleDateString()} at ${new Date(a.start).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
          )
          .join("\n");
        sections.push(`UPCOMING APPOINTMENTS (next 5):\n${aptStr}`);
      }
    }
  } catch {
    // Appointments query might not exist, skip
  }

  // Application features (what the platform offers)
  sections.push(
    `PLATFORM FEATURES (LegalFlow - the practice management software this firm uses):
  - Matter/Case Management (Kanban + List views)
  - Client Management with detailed profiles
  - Lead CRM with pipeline tracking (New → Contacted → Qualified → Negotiating → Converted/Lost)
  - Time Tracking and Billing
  - Invoice Management (one-time and recurring)
  - Payment Processing and Receipts
  - Document Management with AI-powered generation
  - Document Templates and Clause Library
  - Calendar with appointment scheduling
  - Client Portal (secure messaging, document sharing, payments, appointment booking)
  - Email Campaigns via Mailjet
  - AI-powered notifications and email generation
  - Reports and Analytics
  - Team Management
  - Court Date Tracking
  - Compliance Management
  - Conflict of Interest Checks
  - Gmail Integration for automated emails
  - Google Calendar Sync`
  );

  // Pricing info
  sections.push(
    `PRICING PLANS:
  - Pro: KES 5,000/month (50 active matters, 3 users, basic document storage, time & billing, client portal)
  - Premium: KES 12,000/month (unlimited matters, unlimited users, advanced document automation, analytics, API access, white-labeling)
  - 14-day free trial, no credit card required`
  );

  return sections.join("\n\n");
}

function getSystemPrompt(goal: CampaignGoal, customGoal?: string): string {
  const goalDescriptions: Record<CampaignGoal, string> = {
    newsletter:
      "Create a professional monthly/weekly newsletter highlighting firm updates, recent successes, practice area insights, and upcoming events. The tone should be informative yet warm.",
    client_retention:
      "Create a client retention email that strengthens the relationship, shows appreciation, and reminds clients of the full range of services available. Include a call-to-action for scheduling a check-in.",
    lead_conversion:
      "Create a persuasive email aimed at converting leads into clients. Highlight the firm's expertise, success stories, and the value of taking action now. Include a clear call-to-action to schedule a consultation.",
    service_promotion:
      "Create a promotional email highlighting a specific practice area or service. Explain the benefits, common scenarios where this service helps, and why clients should choose this firm.",
    event_invitation:
      "Create an invitation email for a firm-hosted event, webinar, or seminar. Include event details, topics to be covered, speaker information, and registration instructions.",
    seasonal_greeting:
      "Create a warm seasonal or holiday greeting email. Maintain professionalism while being festive. Include a subtle reminder of the firm's availability during the holiday period.",
    payment_reminder:
      "Create a polite but firm payment reminder email. Be professional and courteous, not aggressive. Include payment options and offer to discuss payment plans if needed.",
    feedback_request:
      "Create a client feedback request email. Express appreciation for their business, ask for honest feedback about their experience, and explain how feedback helps improve services.",
    re_engagement:
      "Create a re-engagement email for inactive clients or cold leads. Remind them of the firm's services, share a recent update or tip, and invite them to reconnect.",
    custom: customGoal || "Create a professional email campaign based on the user's specific instructions.",
  };

  return `You are an expert email marketing copywriter specializing in legal services. Your task is to create compelling, professional email campaigns for a law firm.

CAMPAIGN GOAL: ${goalDescriptions[goal]}

IMPORTANT GUIDELINES:
1. Use the firm's actual data (practice areas, client count, recent matters, financial stats, document templates) to make the email highly relevant and personalized.
2. Reference specific practice areas, services, and features that the firm actually offers.
3. Use real statistics and data points from the firm's information to add credibility.
4. The HTML should be a complete, production-ready email with inline CSS styling.
5. Include a clear call-to-action appropriate for the campaign goal.
6. Maintain a professional, trustworthy tone suitable for legal services.
7. Do NOT invent facts, case results, or claims not supported by the firm's data.
8. Include the firm's actual contact information in the footer.
9. Make subject lines compelling and relevant - suggest 3 options.
10. The email should be mobile-friendly with responsive inline styles.

Return ONLY valid JSON with these exact keys:
- "subject": The primary subject line (string)
- "subjectAlternatives": Two alternative subject lines (array of 2 strings)
- "html": Complete HTML email content with inline CSS (string)
- "textContent": Plain text version of the email (string)
- "campaignName": A suggested campaign name (string)

The HTML should include:
- A styled header with firm branding
- Well-structured content sections
- Clear call-to-action button(s)
- Professional footer with firm contact details
- Inline CSS only (no external stylesheets)`;
}

async function callOpenRouter(
  systemPrompt: string,
  userPrompt: string
): Promise<{
  subject: string;
  subjectAlternatives: string[];
  html: string;
  textContent: string;
  campaignName: string;
}> {
  if (!OPENROUTER_API_KEY) {
    throw new Error("OPENROUTER_API_KEY is not configured");
  }

  const response = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${OPENROUTER_API_KEY}`,
      "HTTP-Referer": process.env.APP_URL || "http://localhost:8080",
      "X-Title": "LegalFlow Campaigns",
    },
    body: JSON.stringify({
      model: OPENROUTER_MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.8,
      max_tokens: 6000,
      response_format: { type: "json_object" },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenRouter API error: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error("No content returned from OpenRouter");
  }

  try {
    const parsed = JSON.parse(content);
    return {
      subject: parsed.subject || "Update from our firm",
      subjectAlternatives: parsed.subjectAlternatives || [],
      html: parsed.html || "<p>Thank you for being our valued client.</p>",
      textContent: parsed.textContent || "Thank you for being our valued client.",
      campaignName: parsed.campaignName || "AI Generated Campaign",
    };
  } catch {
    throw new Error("Failed to parse AI response as JSON");
  }
}

export const generateCampaign = action({
  args: {
    goal: v.union(
      v.literal("newsletter"),
      v.literal("client_retention"),
      v.literal("lead_conversion"),
      v.literal("service_promotion"),
      v.literal("event_invitation"),
      v.literal("seasonal_greeting"),
      v.literal("payment_reminder"),
      v.literal("feedback_request"),
      v.literal("re_engagement"),
      v.literal("custom")
    ),
    customGoal: v.optional(v.string()),
    campaignName: v.optional(v.string()),
    additionalInstructions: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    // Build comprehensive site context
    const siteContext = await buildSiteContext(ctx);

    // Build the user prompt with context and instructions
    const userPrompt = `Here is the complete context about the firm and their practice management system:

${siteContext}

${args.campaignName ? `Suggested Campaign Name: ${args.campaignName}` : ""}
${args.additionalInstructions ? `Additional Instructions: ${args.additionalInstructions}` : ""}

Please create a compelling email campaign based on this real firm data and the campaign goal specified in the system prompt.`;

    const systemPrompt = getSystemPrompt(args.goal, args.customGoal);

    return await callOpenRouter(systemPrompt, userPrompt);
  },
});
