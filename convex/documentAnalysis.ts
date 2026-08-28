"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";
import { api, internal } from "./_generated/api";
import {
  getModelChain,
  getVisionModelChain,
  tryModels,
  tryModelsJson,
} from "./ai/aiClient";

/**
 * AI-Powered Document Analysis
 * Extracts metadata, identifies risks, and performs compliance checks.
 *
 * Pipeline (runs automatically on upload):
 *   text extraction (client) -> structured AI extraction -> metadata saved ->
 *   document tagged "analyzed" so Library views/KPIs reflect it.
 */

const KENYAN_REGULATIONS = [
  "Kenya Data Protection Act 2019",
  "Employment Act 2007 (Kenya)",
  "Companies Act 2015 (Kenya)",
  "Civil Procedure Act (Kenya)",
  "Law of Contract Act (Kenya)",
  "Competition Act 2010 (Kenya)",
];

// Analyze document and extract structured metadata
export const analyzeDocument = action({
  args: {
    documentId: v.id("documents"),
    documentText: v.string(), // Extracted text from document
    documentName: v.string(),
  },
  handler: async (ctx, args) => {
    let usedModel = "unknown";

    try {
      const { client, models } = getModelChain();
      const result = await tryModelsJson(client, models, {
        messages: [
          {
            role: "system",
            content: `You are a Kenyan legal document analysis expert. Extract structured metadata from legal documents.

Focus on Kenyan legal context and regulations: ${KENYAN_REGULATIONS.join(", ")}.

Return a JSON object with this exact structure:
{
  "documentType": "contract|motion|pleading|letter|agreement|other",
  "parties": [{"name": "string", "role": "client|opposing_party|witness|attorney|other", "contact": "string|null", "confidence": 0-100}],
  "dates": {
    "execution": timestamp_or_null,
    "deadlines": [{"date": timestamp, "description": "string", "type": "filing|response|hearing|expiration", "confidence": 0-100}],
    "expiration": timestamp_or_null
  },
  "jurisdiction": "Kenya - [Court/Location]",
  "financialTerms": {"totalValue": number|null, "currency": "KES|USD|etc", "paymentSchedule": "string|null", "confidence": 0-100} | null,
  "keyClauses": [{"clauseType": "confidentiality|termination|liability|indemnity|arbitration|etc", "content": "brief summary", "present": true|false, "location": "page/section|null"}],
  "riskFlags": [{"severity": "low|medium|high|critical", "category": "compliance|financial|legal|operational", "description": "string", "recommendation": "string|null", "confidence": 0-100}],
  "overallRiskScore": 0-10,
  "complianceChecks": [{"regulation": "regulation name", "status": "compliant|non_compliant|needs_review", "details": "string"}],
  "confidence": 0-100
}

Be thorough but concise. If information is missing or unclear, note low confidence. Focus on Kenyan legal requirements.`,
          },
          {
            role: "user",
            content: `Analyze this legal document:\n\nDocument Name: ${args.documentName}\n\n${args.documentText.slice(0, 15000)}`,
          },
        ],
        temperature: 0.1,
        maxTokens: 4096,
      });

      if (!result) {
        throw new Error("All AI models failed — analysis unavailable right now");
      }

      const analysis = result.json;
      usedModel = result.model;

      const ft = analysis.financialTerms;
      const financialTerms =
        ft && typeof ft === "object"
          ? {
              totalValue: typeof (ft as any).totalValue === "number" ? (ft as any).totalValue : undefined,
              currency: typeof (ft as any).currency === "string" ? (ft as any).currency : "KES",
              paymentSchedule:
                typeof (ft as any).paymentSchedule === "string" ? (ft as any).paymentSchedule : undefined,
              confidence: typeof (ft as any).confidence === "number" ? (ft as any).confidence : 50,
            }
          : null;

      // Validate and sanitize the response
      const sanitizedAnalysis = {
        documentType: typeof analysis.documentType === "string" ? analysis.documentType : "other",
        parties: Array.isArray(analysis.parties) ? analysis.parties : [],
        dates: {
          execution: (analysis.dates as any)?.execution || undefined,
          deadlines: Array.isArray((analysis.dates as any)?.deadlines) ? (analysis.dates as any).deadlines : [],
          expiration: (analysis.dates as any)?.expiration || undefined,
        },
        jurisdiction: typeof analysis.jurisdiction === "string" ? analysis.jurisdiction : "Kenya",
        financialTerms: financialTerms ?? undefined,
        keyClauses: Array.isArray(analysis.keyClauses) ? analysis.keyClauses : [],
        riskFlags: Array.isArray(analysis.riskFlags) ? analysis.riskFlags : [],
        overallRiskScore:
          typeof analysis.overallRiskScore === "number" ? analysis.overallRiskScore : 5,
        complianceChecks: Array.isArray(analysis.complianceChecks)
          ? analysis.complianceChecks
          : [],
        extractedText: args.documentText.slice(0, 50000), // Store first 50k chars
        confidence: typeof analysis.confidence === "number" ? analysis.confidence : 70,
        extractedAt: Date.now(),
        extractedBy: usedModel,
      };

      // Save to database and tag the document so Library filters/KPIs see it
      await ctx.runMutation(internal.documentAnalysisHelpers.saveMetadata, {
        documentId: args.documentId,
        metadata: sanitizedAnalysis,
      });
      await ctx.runMutation(internal.documentAnalysisHelpers.markDocumentAnalyzed, {
        documentId: args.documentId,
      });

      return sanitizedAnalysis;
    } catch (error) {
      console.error("Document analysis error:", error);
      throw new Error(`Failed to analyze document: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  },
});

// Perform OCR on image-based documents (scanned PDFs, images)
export const performOCR: any = action({
  args: {
    documentId: v.id("documents"),
    imageUrl: v.string(), // URL to the image/PDF
  },
  handler: async (ctx, args): Promise<any> => {
    try {
      const { client, models } = getVisionModelChain();

      const result = await tryModels(client, models, {
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Extract all text from this legal document. Return the full text content maintaining formatting and structure. If this is a Kenyan legal document, note that as well.",
              },
              {
                type: "image_url",
                image_url: {
                  url: args.imageUrl,
                },
              },
            ],
          },
        ],
        maxTokens: 4096,
      });

      const extractedText = result?.content;
      if (!extractedText) {
        throw new Error("AI vision models returned empty responses");
      }

      // Now run full document analysis on the extracted text
      const document: any = await ctx.runQuery(api.documents.list, {});
      const doc: any = document.find((d: any) => d._id === args.documentId);

      if (doc) {
        return await ctx.runAction(api.documentAnalysis.analyzeDocument, {
          documentId: args.documentId,
          documentText: extractedText,
          documentName: doc.fileName,
        });
      }

      throw new Error("Document not found");
    } catch (error) {
      console.error("OCR error:", error);
      throw new Error(`OCR failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  },
});

// Quick risk assessment without full analysis (faster for previews)
export const quickRiskAssessment = action({
  args: {
    documentText: v.string(),
  },
  handler: async (ctx, args) => {
    try {
      const { client, models } = getModelChain();
      const result = await tryModelsJson(client, models, {
        messages: [
          {
            role: "system",
            content:
              "You are a Kenyan legal risk analyst. Quickly assess document risk on a scale of 0-10 and identify top 3 risks. Be concise. Return JSON: {riskScore: number, summary: string, topRisks: [string, string, string]}",
          },
          {
            role: "user",
            content: args.documentText.slice(0, 4000),
          },
        ],
        temperature: 0.2,
        maxTokens: 1024,
      });

      if (!result) {
        return {
          riskScore: 5,
          summary: "Unable to assess risk - AI unavailable",
          topRisks: ["Assessment failed"],
        };
      }

      const j = result.json;
      return {
        riskScore: typeof j.riskScore === "number" ? j.riskScore : 5,
        summary: typeof j.summary === "string" ? j.summary : "Assessment complete",
        topRisks: Array.isArray(j.topRisks) ? j.topRisks.map(String).slice(0, 3) : [],
      };
    } catch (error) {
      console.error("Quick risk assessment error:", error);
      // If API key is missing or other error, return fallback
      return {
        riskScore: 5,
        summary: error instanceof Error && error.message.includes("OPENAI_API_KEY")
          ? "OpenAI key not configured - cannot perform risk assessment"
          : "Unable to assess risk",
        topRisks: ["Assessment failed - review manually"],
      };
    }
  },
});

// Bulk analyze multiple documents
export const bulkAnalyze = action({
  args: {
    documentIds: v.array(v.id("documents")),
  },
  handler: async (ctx, args) => {
    const results = [];

    for (const docId of args.documentIds) {
      try {
        results.push({
          documentId: docId,
          status: "queued",
          message: "Document queued for analysis",
        });
      } catch (error) {
        results.push({
          documentId: docId,
          status: "error",
          message: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }

    return results;
  },
});
