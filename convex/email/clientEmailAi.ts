"use node";

/**
 * Generate personalized client emails via OpenRouter (Nemotron 3 Nano Omni).
 * Requires OPENROUTER_API_KEY in Convex environment variables.
 */

import { action } from "../_generated/server";
import { v } from "convex/values";
import { api } from "../_generated/api";
import type { Id } from "../_generated/dataModel";

const OPENROUTER_MODEL = "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free";

type MatterSummary = {
  _id: Id<"matters">;
  title: string;
  type: string;
  status: string;
  practiceArea: string;
  openDate: number;
  closeDate?: number;
  nextDeadline?: number;
  description?: string;
  opposingParty?: string;
  court?: string;
  judge?: string;
  priority?: string;
};

type ClientWithMatters = {
  _id: Id<"clients">;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  company?: string;
  firstName?: string;
  lastName?: string;
  notes?: string;
  tags?: string[];
  preferredContactMethod?: string;
  billingPreferences?: { rate: number; currency: string; paymentTerms: string };
  matters: MatterSummary[];
};

function formatClientBlock(client: ClientWithMatters, matterId?: Id<"matters">): string {
  const lines: string[] = [
    `Name: ${client.name}`,
    `Email: ${client.email}`,
  ];
  if (client.firstName || client.lastName) {
    lines.push(`First / last: ${client.firstName ?? ""} ${client.lastName ?? ""}`.trim());
  }
  if (client.phone) lines.push(`Phone: ${client.phone}`);
  if (client.company) lines.push(`Company: ${client.company}`);
  if (client.address) lines.push(`Address: ${client.address}`);
  if (client.preferredContactMethod) {
    lines.push(`Preferred contact: ${client.preferredContactMethod}`);
  }
  if (client.billingPreferences) {
    const b = client.billingPreferences;
    lines.push(`Billing: ${b.rate} ${b.currency}, terms ${b.paymentTerms}`);
  }
  if (client.tags?.length) lines.push(`Tags: ${client.tags.join(", ")}`);
  if (client.notes) lines.push(`Notes: ${client.notes}`);

  const matters = matterId
    ? client.matters.filter((m) => m._id === matterId)
    : client.matters;

  if (matters.length > 0) {
    lines.push("\nMatters:");
    for (const m of matters) {
      lines.push(
        [
          `- ${m.title} (${m.type}, ${m.status})`,
          `  Practice area: ${m.practiceArea}`,
          m.description ? `  Description: ${m.description}` : null,
          m.opposingParty ? `  Opposing party: ${m.opposingParty}` : null,
          m.court ? `  Court: ${m.court}` : null,
          m.judge ? `  Judge: ${m.judge}` : null,
          m.nextDeadline
            ? `  Next deadline: ${new Date(m.nextDeadline).toLocaleDateString()}`
            : null,
          m.priority ? `  Priority: ${m.priority}` : null,
        ]
          .filter(Boolean)
          .join("\n")
      );
    }
  }

  return lines.join("\n");
}

function parseEmailJson(raw: string): { subject: string; html: string } {
  const trimmed = raw.trim();
  const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
  const jsonText = jsonMatch ? jsonMatch[0] : trimmed;

  try {
    const parsed = JSON.parse(jsonText) as { subject?: string; html?: string; body?: string };
    const subject = (parsed.subject ?? "Message from your law firm").trim();
    const html = (parsed.html ?? parsed.body ?? "").trim();
    if (!html) throw new Error("Missing html in model response");
    return { subject, html };
  } catch {
    const subjectLine = trimmed.split("\n").find((l) => l.toLowerCase().startsWith("subject:"));
    const subject = subjectLine
      ? subjectLine.replace(/^subject:\s*/i, "").trim()
      : "Message from your law firm";
    const html = trimmed
      .replace(/^subject:.*\n?/im, "")
      .trim()
      .replace(/\n/g, "<br>");
    return { subject, html: html || "<p>Hello,</p>" };
  }
}

export const generateClientEmail = action({
  args: {
    clientId: v.id("clients"),
    userPrompt: v.string(),
    matterId: v.optional(v.id("matters")),
  },
  handler: async (ctx, args): Promise<{ subject: string; html: string }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      throw new Error(
        "OPENROUTER_API_KEY is not set. Add it in the Convex dashboard under Settings → Environment Variables."
      );
    }

    const allClients = (await ctx.runQuery(
      api.clients.listWithMattersForEmail
    )) as ClientWithMatters[];

    const client = allClients.find((c) => c._id === args.clientId);
    if (!client) throw new Error("Client not found");

    if (!client.email?.trim()) {
      throw new Error("This client has no email address on file.");
    }

    const userPrompt = args.userPrompt.trim();
    if (!userPrompt) throw new Error("Describe what you want to say in the email.");

    const firmSettings = await ctx.runQuery(api.settings.get);
    const firmName = firmSettings?.firmName ?? "Your law firm";
    const firmEmail = firmSettings?.firmEmail ?? identity.email ?? "";

    const clientContext = formatClientBlock(client, args.matterId);

    const systemPrompt = `You are a professional legal assistant drafting outbound emails for ${firmName}.
Write clear, warm, professional emails suitable for law firm client communication.
Never invent case facts not present in the client data. Do not provide legal advice.
Return ONLY valid JSON with keys "subject" (string) and "html" (string).
The html value must be simple HTML paragraphs (use <p> tags), no markdown.`;

    const userMessage = `Firm: ${firmName}${firmEmail ? ` (${firmEmail})` : ""}

Client data:
${clientContext}

Attorney instructions for this email:
${userPrompt}

Draft an email to ${client.name} at ${client.email}. JSON only: {"subject":"...","html":"..."}`;

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.APP_URL ?? "http://localhost:8080",
        "X-Title": "LegalFlow",
      },
      body: JSON.stringify({
        model: OPENROUTER_MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
        temperature: 0.7,
        max_tokens: 2048,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`OpenRouter error (${response.status}): ${errText.slice(0, 300)}`);
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error("No content returned from the AI model.");

    return parseEmailJson(content);
  },
});
