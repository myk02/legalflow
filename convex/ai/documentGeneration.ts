"use node";

/**
 * AI Document Generation
 * Uses OpenRouter (Nemotron) to intelligently generate legal documents
 * with full context: template, client, matter, and firm settings.
 */

import { action } from "../_generated/server";
import { api } from "../_generated/api";
import { v } from "convex/values";
import { getModelChain, stripReasoning, tryModels, tryModelsJson } from "./aiClient";
import { resolveTemplate } from "../templateEngine";

/**
 * Generate a legal document using AI with full context awareness.
 * The AI receives the template, user-filled variables, and context
 * about the client, matter, and firm — then produces a properly
 * formatted legal document.
 */
export const generateWithAI = action({
  args: {
    templateId: v.id("documentTemplates"),
    variables: v.any(),
    clauseIds: v.array(v.id("clauseLibrary")),
    matterId: v.optional(v.id("matters")),
    clientId: v.optional(v.id("clients")),
    // Plain-language description of the user's situation. When provided, the
    // AI derives ALL variable values itself — the user fills no forms.
    brief: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<{ content: string; templateName: string }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    // Fetch the template
    const template = await ctx.runQuery(api.documentTemplates.getById, {
      id: args.templateId,
    });
    if (!template) throw new Error("Template not found");

    // Fetch selected clauses
    const clauses: any[] = (await Promise.all(
      args.clauseIds.map((id) =>
        ctx.runQuery(api.clauseLibrary.getById, { id }).catch(() => null)
      )
    )).filter(Boolean);

    // Fetch context data
    let clientData = null;
    let matterData = null;
    let firmSettings = null;

    if (args.clientId) {
      clientData = await ctx.runQuery(api.clients.getById, { id: args.clientId });
    }
    if (args.matterId) {
      matterData = await ctx.runQuery(api.matters.getById, { id: args.matterId });
    }
    try {
      firmSettings = await ctx.runQuery(api.settings.get);
    } catch {
      // Firm settings optional
    }

    const firmName = firmSettings?.firmName ?? "";
    const firmAddress = firmSettings?.firmAddress ?? "";
    const firmPhone = firmSettings?.firmPhone ?? "";
    const firmEmail = firmSettings?.firmEmail ?? "";

    // Build the system prompt with full context
    const systemPrompt = `You are a professional legal document generator for ${firmName || "a law firm"}.
Generate a complete, legally-formatted document from the provided template.

RULES:
1. Fill ALL {{variable}} placeholders with the provided variable values
2. If a variable value is missing, use a reasonable default based on Kenyan law and the context
3. Format the document with proper legal language, section headers, numbering, and spacing
4. If client/matter data is provided, incorporate it naturally into the document
5. Use the firm details (name, address, phone, email) where appropriate (e.g., letterhead, signature blocks)
6. Maintain professional legal tone and formatting throughout
7. Do NOT add legal advice, disclaimers, or content not present in the original template
8. Do NOT include explanations, notes, or commentary — return ONLY the final document text
9. Ensure all placeholder variables are replaced — no {{variable}} syntax should remain
10. Format dates properly (e.g., "this 15th day of May 2026" for formal legal style)
${args.brief?.trim() ? `11. THE USER HAS DESCRIBED THEIR SITUATION IN A BRIEF (see below). Derive every variable value yourself from the brief, the context data, and sensible Kenyan-law defaults (e.g., Employment Act 2007 minimums for employment documents). Invent realistic, internally-consistent details where the brief is silent — never ask the user questions and never leave placeholders.` : ""}

CLIENT CONTEXT${clientData ? `\n- Name: ${clientData.name || "N/A"}
- Email: ${clientData.email || "N/A"}
- Phone: ${clientData.phone || "N/A"}
- Address: ${clientData.address || "N/A"}` : "\n- None provided"}

MATTER CONTEXT${matterData ? `\n- Title: ${matterData.title || "N/A"}
- Type: ${matterData.type || "N/A"}
- Practice Area: ${matterData.practiceArea || "N/A"}
- Status: ${matterData.status || "N/A"}
- Case Number: ${matterData.caseNumber || "N/A"}
- Opposing Party: ${matterData.opposingParty || "N/A"}
- Court: ${matterData.court || "N/A"}
- Judge: ${matterData.judge || "N/A"}
- Description: ${matterData.description || "N/A"}` : "\n- None provided"}

FIRM CONTEXT${firmName ? `\n- Firm Name: ${firmName}
- Address: ${firmAddress}
- Phone: ${firmPhone}
- Email: ${firmEmail}` : "\n- None provided"}

TEMPLATE NAME: ${template.name}
TEMPLATE CATEGORY: ${template.category || "N/A"}
TEMPLATE PRACTICE AREA: ${template.practiceArea || "N/A"}

Generate the complete document now. Return ONLY the document text — no JSON, no markdown, no explanations.`;

    // Build user message with template and variable values
    // Preprocess: resolve {{#if}} conditionals using template engine before sending to AI
    const preprocessedContent = resolveTemplate(template.templateContent ?? "", args.variables);
    // Note: template engine also resolves {{variable}} as a side effect.
    // We want the AI to handle the variable replacement, so re-insert the
    // original {{variable}} syntax for variables that have values.
    let aiTemplateContent = preprocessedContent;
    if (template.variables) {
      for (const v of template.variables) {
        const key = v.name;
        const val = args.variables[key];
        if (val !== undefined && val !== null) {
          // Restore the placeholder so the AI fills it with proper formatting
          aiTemplateContent = aiTemplateContent.replace(
            new RegExp(`\\[${key}\\]`, "g"),
            `{{${key}}}`
          );
        }
      }
    }

    const providedValues = Object.entries(args.variables)
      .filter(([, value]) => value !== undefined && value !== null && String(value).trim())
      .map(([key, value]) => `${key}: ${value}`)
      .join("\n");

    const variableCatalog = (template.variables ?? [])
      .map((v: any) => `- ${v.name} (${v.label || v.name})`)
      .join("\n");

    const variableInfo = [
      providedValues ? `PROVIDED VALUES:\n${providedValues}` : "No values were pre-filled.",
      variableCatalog ? `PLACEHOLDERS TO FILL (name - meaning):\n${variableCatalog}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    const clauseText = clauses.length > 0
      ? "\n\nADDITIONAL CLAUSES TO INCLUDE:\n" + clauses.map((c: any) => `${c.title}\n${c.content}`).join("\n\n")
      : "";

    const briefText = args.brief?.trim()
      ? `\n\nUSER'S BRIEF (derive all variable values from this — the user is NOT filling forms):\n${args.brief.trim()}`
      : "";

    const userMessage = `TEMPLATE CONTENT:\n${aiTemplateContent}\n\nVARIABLE VALUES:\n${variableInfo}${clauseText}${briefText}\n\nGenerate the complete legal document.`;

    // Deterministic local generation — always produces a usable document.
    const buildFallbackContent = () => {
      let content = resolveTemplate(template.templateContent ?? "", args.variables);
      if (clauses.length > 0) {
        content += "\n\n---\n\n";
        for (const clause of clauses) {
          if (clause) content += `\n\n${clause.title}\n\n${clause.content}`;
        }
      }
      return content;
    };

    let content = "";
    try {
      const { client, models } = getModelChain();
      const aiResult = await tryModels(client, models, {
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
        temperature: 0.3,
        maxTokens: 4096,
      });

      content = aiResult?.content ?? "";
      if (!content.trim()) {
        console.error("AI returned empty content for all models — using template engine fallback");
        return { content: buildFallbackContent(), templateName: template.name ?? "Document" };
      }

      // Ensure no remaining {{variables}} — use template engine as final pass
      content = resolveTemplate(content, args.variables);
    } catch (error) {
      console.error("AI document generation error, falling back to template engine:", error);
      return { content: buildFallbackContent(), templateName: template.name ?? "Document" };
    }

    // Append clauses if not already included by AI
    if (clauses.length > 0) {
      for (const clause of clauses) {
        if (clause && !content.includes(clause.content?.slice(0, 50) || "")) {
          content += `\n\n---\n\n${clause.title}\n\n${clause.content}`;
        }
      }
    }

    return { content, templateName: template.name ?? "Document" };
  },
});

/**
 * Suggest variable values based on client and matter context.
 * Uses AI to intelligently pre-fill template variables from available data.
 */
export const suggestVariables = action({
  args: {
    templateId: v.id("documentTemplates"),
    clientId: v.optional(v.id("clients")),
    matterId: v.optional(v.id("matters")),
  },
  handler: async (ctx, args): Promise<Record<string, string>> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const template = await ctx.runQuery(api.documentTemplates.getById, {
      id: args.templateId,
    });
    if (!template) throw new Error("Template not found");

    const variableNames: string[] = (template.variables ?? []).map(
      (v: any) => (typeof v === "string" ? v : v.name)
    );
    if (variableNames.length === 0) return {};

    let clientData = null;
    let matterData = null;
    let firmSettings = null;

    if (args.clientId) {
      clientData = await ctx.runQuery(api.clients.getById, { id: args.clientId });
    }
    if (args.matterId) {
      matterData = await ctx.runQuery(api.matters.getById, { id: args.matterId });
    }
    try {
      firmSettings = await ctx.runQuery(api.settings.get);
    } catch {
      // settings may not exist
    }

    const contextParts: string[] = [];
    if (firmSettings?.firmName) contextParts.push(`Firm: ${firmSettings.firmName}`);
    if (clientData) {
      contextParts.push(`Client Name: ${clientData.name || "N/A"}`);
      contextParts.push(`Client Email: ${clientData.email || "N/A"}`);
      contextParts.push(`Client Phone: ${clientData.phone || "N/A"}`);
      contextParts.push(`Client Address: ${clientData.address || "N/A"}`);
    }
    if (matterData) {
      contextParts.push(`Matter Title: ${matterData.title || "N/A"}`);
      contextParts.push(`Matter Type: ${matterData.type || "N/A"}`);
      contextParts.push(`Practice Area: ${matterData.practiceArea || "N/A"}`);
      contextParts.push(`Status: ${matterData.status || "N/A"}`);
      contextParts.push(`Case Number: ${matterData.caseNumber || "N/A"}`);
      contextParts.push(`Opposing Party: ${matterData.opposingParty || "N/A"}`);
      contextParts.push(`Court: ${matterData.court || "N/A"}`);
      contextParts.push(`Judge: ${matterData.judge || "N/A"}`);
      contextParts.push(`Description: ${matterData.description || "N/A"}`);
    }

    const systemPrompt = `You are a legal document assistant. Your job is to suggest values for template variables based on the provided client, matter, and firm context.

For each variable name, provide a reasonable value based on the context. Use these rules:
- Extract matching values from the context where possible (e.g., client name, case number, court name)
- For dates, use reasonable defaults like "${new Date().toISOString().split('T')[0]}"
- For names/titles, derive from the context (e.g., matter title → document title)
- For monetary amounts, suggest reasonable defaults (e.g., "100,000")
- For legal descriptions, write a concise version based on the matter description
- NEVER fabricate specific personal data like ID numbers — use "To be provided" instead
- Return ONLY a JSON object with variable names as keys and suggested values as strings
- Do NOT include markdown fences, explanations, or any text outside the JSON`;

    const userMessage = `VARIABLES TO FILL:\n${variableNames.join("\n")}\n\nAVAILABLE CONTEXT:\n${contextParts.join("\n")}\n\nSuggest values for each variable as a JSON object.`;

    try {
      const { client, models } = getModelChain();
      const result = await tryModelsJson(client, models, {
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
        temperature: 0.2,
        maxTokens: 2048,
      });

      if (result) {
        const suggestions: Record<string, string> = {};
        for (const name of variableNames) {
          const val = result.json[name];
          if (val !== undefined && val !== null && String(val).trim()) {
            suggestions[name] = String(val);
          }
        }
        if (Object.keys(suggestions).length > 0) return suggestions;
      }

      // No AI available — derive safe defaults locally so auto-fill still helps.
      const today = new Date().toISOString().split("T")[0];
      const suggestions: Record<string, string> = {};
      for (const name of variableNames) {
        if (/date/i.test(name)) suggestions[name] = today;
      }
      return suggestions;
    } catch (error) {
      console.error("AI variable suggestion error:", error);
      return {};
    }
  },
});

/**
 * Refine an already-generated document with a plain-language instruction,
 * e.g. "make the notice period 3 months" or "add a confidentiality clause".
 * Never fails: if AI is unavailable the original content is returned unchanged.
 */
export const refineDocument = action({
  args: {
    documentContent: v.string(),
    instruction: v.string(),
    documentName: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<{ content: string; revised: boolean }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const instruction = args.instruction.trim();
    if (!instruction || !args.documentContent.trim()) {
      return { content: args.documentContent, revised: false };
    }

    try {
      const { client, models } = getModelChain();
      const result = await tryModels(client, models, {
        messages: [
          {
            role: "system",
            content:
              "You are a legal document editor. Revise the provided legal document according to the user's instruction. Keep everything not affected by the instruction unchanged. Maintain professional legal formatting. Apply Kenyan law conventions where relevant. Return ONLY the full revised document text — no commentary, no markdown fences.",
          },
          {
            role: "user",
            content: `DOCUMENT${args.documentName ? ` (${args.documentName})` : ""}:\n${args.documentContent}\n\nINSTRUCTION:\n${instruction}\n\nReturn the complete revised document.`,
          },
        ],
        temperature: 0.2,
        maxTokens: 4096,
      });

      const revised = result?.content ?? "";
      if (revised && revised.trim().length > args.documentContent.length * 0.5) {
        return { content: revised.trim(), revised: true };
      }
      return { content: args.documentContent, revised: false };
    } catch (error) {
      console.error("AI document refinement error:", error);
      return { content: args.documentContent, revised: false };
    }
  },
});
