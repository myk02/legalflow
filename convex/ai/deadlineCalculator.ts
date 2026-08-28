"use node";

/**
 * Deadline Calculator - Court Rules Engine
 * Automatically calculates deadlines based on jurisdiction rules
 */

import { action } from "../_generated/server";
import { v } from "convex/values";
import OpenAI from "openai";
import { api } from "../_generated/api";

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
 * Calculate all deadlines from a trigger event using court rules
 */
export const calculateDeadlines = action({
  args: {
    matterId: v.id("matters"),
    triggerEvent: v.string(), // "complaint_filed", "answer_filed", "motion_filed", etc.
    triggerDate: v.number(),
    jurisdiction: v.string(), // "Federal", "California", "Kenya", etc.
    caseType: v.string(), // "civil", "criminal", "family", etc.
  },
  handler: async (ctx, args): Promise<any> => {
    await ctx.runQuery(api.auth.requireStaffInternal, {});
    await ctx.runQuery(api.auth.verifyMatterAccess, { matterId: args.matterId });

    try {
      const openai = getOpenAIClient();

      const systemPrompt = `You are a court rules and procedures expert. Calculate all applicable deadlines based on the trigger event and jurisdiction.

For the given trigger event, calculate:
1. All procedural deadlines
2. Filing deadlines
3. Discovery deadlines
4. Motion deadlines
5. Trial preparation deadlines

Consider:
- Business days vs calendar days
- Court holidays
- Jurisdiction-specific rules
- Standard legal practice timelines

Return ONLY valid JSON:
{
  "deadlines": [
    {
      "title": "Answer/Response Due",
      "description": "Defendant must file answer or responsive pleading",
      "daysFromTrigger": 30,
      "calculationType": "calendar_days",
      "priority": "critical",
      "ruleReference": "FRCP Rule 12(a)",
      "consequences": "Default judgment may be entered",
      "category": "filing"
    }
  ],
  "warnings": [
    "Ensure proper service before calculating response deadline",
    "Check for any applicable extensions or court orders"
  ],
  "jurisdiction_notes": "Specific notes about this jurisdiction's rules"
}`;

      const userPrompt = `Calculate deadlines for:
Trigger Event: ${args.triggerEvent}
Trigger Date: ${new Date(args.triggerDate).toLocaleDateString()}
Jurisdiction: ${args.jurisdiction}
Case Type: ${args.caseType}

Provide comprehensive deadline calculations.`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4-turbo-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        response_format: { type: "json_object" },
        temperature: 0.2,
      });

      const result = JSON.parse(completion.choices[0].message.content || "{}");

      // Calculate actual dates and save deadlines
      const createdDeadlines = [];

      for (const deadline of result.deadlines || []) {
        const dueDate = calculateDate(
          args.triggerDate,
          deadline.daysFromTrigger,
          deadline.calculationType
        );

        // Create deadline in database
        const deadlineId = await ctx.runMutation(api.ai.deadlineCalculatorHelpers.saveDeadline, {
          matterId: args.matterId,
          title: deadline.title,
          description: deadline.description,
          dueDate,
          priority: deadline.priority,
          category: deadline.category,
          ruleReference: deadline.ruleReference,
          consequences: deadline.consequences,
        });

        // Create calendar event
        await ctx.runMutation(api.appointments.create, {
          matterId: args.matterId,
          title: `Deadline: ${deadline.title}`,
          start: dueDate,
          end: dueDate + (60 * 60 * 1000), // 1 hour
          type: "deadline",
          notes: `${deadline.description}\n\nRule: ${deadline.ruleReference}\n\nConsequences: ${deadline.consequences}`,
          attendees: [],
        });

        createdDeadlines.push({
          id: deadlineId,
          ...deadline,
          dueDate,
        });
      }

      return {
        deadlines: createdDeadlines,
        warnings: result.warnings,
        jurisdictionNotes: result.jurisdiction_notes,
      };
    } catch (error) {
      console.error("Deadline calculation error:", error);
      throw new Error("Failed to calculate deadlines");
    }
  },
});

/**
 * Helper function to calculate deadline dates
 */
function calculateDate(
  startDate: number,
  days: number,
  calculationType: string
): number {
  if (calculationType === "calendar_days") {
    return startDate + (days * 24 * 60 * 60 * 1000);
  }

  // Business days calculation
  let currentDate = new Date(startDate);
  let addedDays = 0;

  while (addedDays < days) {
    currentDate.setDate(currentDate.getDate() + 1);
    const dayOfWeek = currentDate.getDay();

    // Skip weekends (0 = Sunday, 6 = Saturday)
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      addedDays++;
    }
  }

  return currentDate.getTime();
}

export const generateRecommendations = action({
  args: {
    matterId: v.id("matters"),
  },
  handler: async (ctx, args): Promise<any> => {
    await ctx.runQuery(api.auth.requireStaffInternal, {});
    await ctx.runQuery(api.auth.verifyMatterAccess, { matterId: args.matterId });

    try {
      const riskData = await ctx.runQuery(api.ai.deadlineCalculatorHelpers.calculateRiskScore, {
        matterId: args.matterId,
      });

      const openai = getOpenAIClient();

      const prompt = `Based on this deadline risk analysis, provide recommendations:

Risk Score: ${riskData.riskScore}/100 (${riskData.riskLevel})
Critical Deadlines: ${riskData.criticalCount} (overdue or due today)
High Priority: ${riskData.highCount} (due within 3 days)
Medium Priority: ${riskData.mediumCount} (due within 1 week)
Total Deadlines: ${riskData.totalDeadlines}

Provide 3-5 specific, actionable recommendations to manage these deadlines effectively.

Return JSON:
{
  "recommendations": [
    {
      "priority": "critical|high|medium",
      "action": "Specific action to take",
      "reason": "Why this is important"
    }
  ],
  "overallStrategy": "Brief overall strategy"
}`;

      const completion = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          { role: "system", content: "You are a legal deadline management expert." },
          { role: "user", content: prompt }
        ],
        response_format: { type: "json_object" },
        temperature: 0.3,
      });

      return JSON.parse(completion.choices[0].message.content || "{}");
    } catch (error) {
      console.error("Recommendation generation error:", error);
      return {
        recommendations: [],
        overallStrategy: "Focus on critical deadlines first.",
      };
    }
  },
});
