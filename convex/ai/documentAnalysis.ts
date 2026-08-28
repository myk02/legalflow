"use node";

/**
 * AI Document Analysis
 * Automatically analyzes legal documents, extracts key information, identifies risks
 */

import { action } from "../_generated/server";
import { api } from "../_generated/api";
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
 * Analyze uploaded document with AI
 * Extracts: key terms, risks, dates, parties, summary
 */
export const analyzeDocument = action({
  args: {
    documentId: v.id("documents"),
    content: v.string(),
    fileName: v.string(),
    matterId: v.optional(v.id("matters")),
  },
  handler: async (ctx, args): Promise<any> => {
    await ctx.runQuery(api.auth.requireStaffInternal, {});
    await ctx.runQuery(api.auth.verifyDocumentAccess, { documentId: args.documentId });
    if (args.matterId) {
      await ctx.runQuery(api.auth.verifyMatterAccess, { matterId: args.matterId });
    }

    try {
      const openai = getOpenAIClient();

      const systemPrompt = `You are a legal document analysis AI. Analyze documents and provide:
1. Document type (contract, pleading, motion, discovery, agreement, correspondence, etc.)
2. Key terms and clauses
3. Risk assessment (identify problematic or non-standard clauses)
4. Important dates (deadlines, renewal dates, termination dates, etc.)
5. Parties involved
6. Brief summary (2-3 sentences)
7. Extracted monetary values (if any)

Return ONLY valid JSON with this structure:
{
  "documentType": "contract",
  "summary": "Brief 2-3 sentence summary",
  "parties": [
    {"name": "Party Name", "role": "plaintiff/defendant/party1/party2"}
  ],
  "keyTerms": [
    {"term": "Payment Terms", "value": "Net 30 days", "section": "Section 3.2"}
  ],
  "risks": [
    {
      "type": "indemnification/liability/termination/payment/other",
      "severity": "high/medium/low",
      "clause": "Specific clause text",
      "location": "Section number",
      "description": "Why this is a risk",
      "recommendation": "Suggested action"
    }
  ],
  "importantDates": [
    {
      "date": "2024-12-31",
      "type": "deadline/renewal/termination/filing/hearing/other",
      "description": "What happens on this date"
    }
  ],
  "monetaryValues": [
    {"amount": 50000, "description": "Contract value"}
  ],
  "confidence": 0.85
}`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: `Analyze this legal document:\n\nFilename: ${args.fileName}\n\nContent:\n${args.content.slice(0, 15000)}` // Limit to ~15k chars
          }
        ],
        response_format: { type: "json_object" },
        temperature: 0.2,
      });

      const analysis = JSON.parse(completion.choices[0].message.content || "{}");

      // Save analysis to database
      const analysisId = await ctx.runMutation(api.ai.documentAnalysisHelpers.saveAnalysis, {
        documentId: args.documentId,
        matterId: args.matterId,
        analysis,
      });

      // Create calendar events for important dates
      if (analysis.importantDates && analysis.importantDates.length > 0) {
        for (const dateInfo of analysis.importantDates) {
          try {
            const dateMs = new Date(dateInfo.date).getTime();
            if (!isNaN(dateMs)) {
              await ctx.runMutation(api.appointments.create, {
                title: `${dateInfo.type}: ${dateInfo.description}`,
                start: dateMs,
                end: dateMs + (60 * 60 * 1000), // 1 hour duration
                type: "deadline",
                matterId: args.matterId,
                notes: `Auto-created from document: ${args.fileName}`,
                attendees: [],
              });
            }
          } catch (error) {
            console.error("Failed to create calendar event:", error);
          }
        }
      }

      return { analysisId, ...analysis };
    } catch (error) {
      console.error("AI document analysis error:", error);
      throw new Error("Failed to analyze document");
    }
  },
});

/**
 * Compare two documents
 */
export const compareDocuments = action({
  args: {
    document1Content: v.string(),
    document2Content: v.string(),
    document1Name: v.string(),
    document2Name: v.string(),
  },
  handler: async (ctx, args): Promise<any> => {
    await ctx.runQuery(api.auth.requireStaffInternal, {});

    try {
      const openai = getOpenAIClient();

      const systemPrompt = `You are a legal document comparison AI. Compare two versions of a document and identify:
1. All changes (additions, deletions, modifications)
2. Material changes (changes that significantly affect rights, obligations, or terms)
3. Impact assessment for each material change
4. Risk level (high/medium/low) for each change

Return ONLY valid JSON:
{
  "totalChanges": 23,
  "materialChanges": [
    {
      "section": "Section 3.2",
      "type": "modification/addition/deletion",
      "before": "Original text",
      "after": "New text",
      "impact": "Description of impact",
      "riskLevel": "high/medium/low",
      "recommendation": "What to do about it"
    }
  ],
  "minorChanges": [
    {"section": "Section 1.1", "description": "Typo correction"}
  ],
  "summary": "Overall summary of changes"
}`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: `Compare these documents:\n\nDocument 1 (${args.document1Name}):\n${args.document1Content.slice(0, 7000)}\n\n---\n\nDocument 2 (${args.document2Name}):\n${args.document2Content.slice(0, 7000)}`
          }
        ],
        response_format: { type: "json_object" },
        temperature: 0.2,
      });

      return JSON.parse(completion.choices[0].message.content || "{}");
    } catch (error) {
      console.error("Document comparison error:", error);
      throw new Error("Failed to compare documents");
    }
  },
});

/**
 * Extract specific clause types from document
 */
export const extractClauses = action({
  args: {
    content: v.string(),
    clauseTypes: v.array(v.string()), // e.g., ["indemnification", "termination", "payment"]
  },
  handler: async (ctx, args): Promise<any> => {
    await ctx.runQuery(api.auth.requireStaffInternal, {});

    try {
      const openai = getOpenAIClient();

      const systemPrompt = `You are a legal clause extraction AI. Find and extract specific types of clauses from legal documents.

For each requested clause type, find:
1. The full clause text
2. Section/location
3. Key points
4. Any unusual or non-standard terms

Return ONLY valid JSON:
{
  "clauses": [
    {
      "type": "indemnification",
      "location": "Section 8.1",
      "fullText": "Complete clause text",
      "keyPoints": ["Point 1", "Point 2"],
      "isStandard": true/false,
      "concerns": ["Any issues to flag"]
    }
  ]
}`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: `Extract these clause types: ${args.clauseTypes.join(", ")}\n\nFrom document:\n${args.content.slice(0, 10000)}`
          }
        ],
        response_format: { type: "json_object" },
        temperature: 0.2,
      });

      return JSON.parse(completion.choices[0].message.content || "{}");
    } catch (error) {
      console.error("Clause extraction error:", error);
      throw new Error("Failed to extract clauses");
    }
  },
});
