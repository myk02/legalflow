"use node";

/**
 * AI Activity Analyzer
 * Node.js runtime actions for AI-powered activity analysis
 * Separated from activityTracker.ts because Convex requires
 * actions using Node.js to be in their own file.
 */

import { action } from "../_generated/server";
import { api, internal } from "../_generated/api";
import { v } from "convex/values";
import OpenAI from "openai";

const getOpenAIClient = () => {
  const apiKey = process.env.OPENAI_API_KEY || process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY or OPENROUTER_API_KEY environment variable is not set");
  }
  const baseURL = process.env.OPENAI_API_KEY
    ? undefined
    : "https://openrouter.ai/api/v1";
  return new OpenAI({ apiKey, baseURL });
};

/**
 * Analyze activity and suggest time entry
 */
export const analyzeActivity = action({
  args: {
    userId: v.string(),
    activityType: v.string(),
    data: v.string(),
    context: v.optional(v.any()),
  },
  handler: async (ctx, args): Promise<any> => {
    try {
      const openai = getOpenAIClient();

      const systemPrompt = `You are a legal time tracking assistant for a law firm. 
Analyze activities and suggest time entries for billing purposes.

Be realistic about time estimates. Consider:
- Email threads: 5-15 minutes per significant email
- Document review: 15-60 minutes per document depending on complexity
- Calendar events: Use the scheduled duration
- Meetings: Use actual duration from context

Return ONLY valid JSON with this exact structure:
{
  "duration": 0.5,
  "description": "Brief description for time entry",
  "confidence": 0.85,
  "billable": true,
  "clientName": "Client name if mentioned",
  "matterReference": "Matter or case reference if found",
  "estimatedValue": 175
}`;

      const userPrompt = `Activity Type: ${args.activityType}

Activity Data:
${args.data}

${args.context ? `Context: ${JSON.stringify(args.context)}` : ''}

Analyze this legal work activity and suggest a time entry.`;

      const completion = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        response_format: { type: "json_object" },
        temperature: 0.3,
      });

      const result = JSON.parse(completion.choices[0].message.content || "{}");

      const suggestionId: any = await ctx.runMutation(
        internal.ai.activityTracker.saveSuggestion,
        {
          userId: args.userId,
          activityType: args.activityType,
          suggestion: result,
          rawData: args.data,
        }
      );

      return { id: suggestionId, ...result };
    } catch (error) {
      console.error("AI activity analysis error:", error);
      return {
        duration: 0.5,
        description: `${args.activityType} activity`,
        confidence: 0.5,
        billable: true,
      };
    }
  },
});

/**
 * Track calendar event for time suggestion
 */
export const trackCalendarEvent = action({
  args: {
    userId: v.string(),
    eventTitle: v.string(),
    duration: v.number(),
    attendees: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const data = `Calendar Event: ${args.eventTitle}
Duration: ${args.duration} minutes
${args.attendees ? `Attendees: ${args.attendees.join(", ")}` : ""}`;

    await ctx.runAction(api.ai.activityAnalyzer.analyzeActivity, {
      userId: args.userId,
      activityType: "calendar",
      data,
      context: { duration: args.duration / 60 },
    });
  },
});

/**
 * Track document activity for time suggestion
 */
export const trackDocumentActivity = action({
  args: {
    userId: v.string(),
    documentName: v.string(),
    activityType: v.string(),
  },
  handler: async (ctx, args) => {
    const data = `Document ${args.activityType}: ${args.documentName}`;

    await ctx.runAction(api.ai.activityAnalyzer.analyzeActivity, {
      userId: args.userId,
      activityType: "document",
      data,
    });
  },
});
