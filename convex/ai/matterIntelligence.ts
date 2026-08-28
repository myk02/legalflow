"use node";

/**
 * Matter Intelligence - AI-powered case analysis and predictions
 */

import { action } from "../_generated/server";
import { v } from "convex/values";
import OpenAI from "openai";
import { api, internal } from "../_generated/api";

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
 * Analyze matter and predict timeline, outcome, and profitability
 */
export const analyzeMatter = action({
  args: {
    matterId: v.id("matters"),
  },
  handler: async (ctx, args): Promise<any> => {
    await ctx.runQuery(api.auth.requireStaffInternal, {});
    await ctx.runQuery(api.auth.verifyMatterAccess, { matterId: args.matterId });

    try {
      // Get matter details from database
      const matter = await ctx.runQuery(internal.ai.matterIntelligenceHelpers.getMatter, { matterId: args.matterId });
      if (!matter) throw new Error("Matter not found");

      // Get related data directly from DB
      const timeEntries = await ctx.runQuery(internal.ai.matterIntelligenceHelpers.getTimeEntries, { matterId: args.matterId });
      const documents = await ctx.runQuery(internal.ai.matterIntelligenceHelpers.getDocuments, { matterId: args.matterId });
      const tasks = await ctx.runQuery(internal.ai.matterIntelligenceHelpers.getTasks, { matterId: args.matterId });

      const openai = getOpenAIClient();

      const systemPrompt = `You are a legal case analysis AI. Analyze the case data and provide:
1. Predicted timeline (estimated completion in months)
2. Outcome prediction (settlement probability, trial probability, dismissal probability)
3. Budget analysis (current spend vs typical cases)
4. Risk factors
5. Recommendations for next steps

Return ONLY valid JSON with this structure:
{
  "timeline": {
    "estimatedMonths": 8,
    "currentPhase": "discovery",
    "nextMilestone": "Expert reports due",
    "completionDate": "2024-08-15",
    "confidence": 0.75
  },
  "outcome": {
    "settlementProbability": 0.70,
    "trialProbability": 0.25,
    "dismissalProbability": 0.05,
    "predictedSettlementRange": {
      "min": 75000,
      "max": 150000
    },
    "reasoning": "Brief explanation"
  },
  "budgetAnalysis": {
    "currentSpend": 15000,
    "projectedTotal": 25000,
    "comparedToTypical": "15% above average",
    "hourlyRate": 350,
    "totalHours": 42.5,
    "efficiency": "on track"
  },
  "riskFactors": [
    {
      "factor": "Tight deadline approaching",
      "severity": "high",
      "impact": "May need to expedite discovery"
    }
  ],
  "recommendations": [
    "Consider scheduling mediation within 60 days",
    "Prepare expert witness designation",
    "Review budget with client"
  ],
  "confidence": 0.80
}`;

      const matterSummary = `
Matter: ${matter.title}
Type: ${matter.type}
Status: ${matter.status}
Practice Area: ${matter.practiceArea}
Open Date: ${new Date(matter.openDate).toLocaleDateString()}
Days Open: ${Math.floor((Date.now() - matter.openDate) / (1000 * 60 * 60 * 24))}
Time Entries: ${timeEntries?.length || 0} entries, ${timeEntries?.reduce((sum: number, t: any) => sum + (t?.duration || 0), 0) || 0} minutes
Documents: ${documents?.length || 0} documents
Tasks: ${tasks?.length || 0} tasks (${tasks?.filter((t: any) => t.status === "Completed").length || 0} completed)
Billing Rate: $${matter.billingRate || 350}/hour
Description: ${matter.description || "N/A"}
`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4-turbo-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Analyze this legal matter:\n\n${matterSummary}` }
        ],
        response_format: { type: "json_object" },
        temperature: 0.3,
      });

      const analysis = JSON.parse(completion.choices[0].message.content || "{}");

      // Save prediction to database
      const predictionId = await ctx.runMutation(api.ai.matterIntelligenceHelpers.savePrediction, {
        matterId: args.matterId,
        analysis,
      });

      return { predictionId, ...analysis };
    } catch (error) {
      console.error("Matter analysis error:", error);
      throw new Error("Failed to analyze matter");
    }
  },
});
