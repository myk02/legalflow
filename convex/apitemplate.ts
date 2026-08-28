"use node";

/**
 * APITemplate.io Integration
 *
 * Generates PDFs from pre-designed templates using the APITemplate.io REST API.
 * Flow: User fills form → Convex action calls APITemplate.io → Returns download URL
 *
 * API Docs: https://docs.apitemplate.io/
 * Base URL: https://rest.apitemplate.io/v2/
 */

import { action, query } from "./_generated/server";
import { v } from "convex/values";

const API_KEY = process.env.APITEMPLATE_API_KEY;
const BASE_URL = "https://rest.apitemplate.io/v2";

// ─── List Templates ─────────────────────────────────────────────────────────

export const listTemplates = action({
  args: {},
  handler: async (): Promise<{
    status: string;
    templates: Array<{
      template_id: string;
      name: string;
      format: string;
      description?: string;
      preview_url?: string;
    }>;
  }> => {
    if (!API_KEY) {
      throw new Error("APITEMPLATE_API_KEY is not configured");
    }

    const response = await fetch(`${BASE_URL}/list-templates`, {
      method: "GET",
      headers: {
        "X-API-KEY": API_KEY,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`APITemplate.io API error: ${response.status} ${errorText}`);
    }

    const data = await response.json();
    return data;
  },
});

// ─── Get Single Template ────────────────────────────────────────────────────

export const getTemplate = action({
  args: {
    templateId: v.string(),
  },
  handler: async (ctx, args): Promise<{
    status: string;
    template_id: string;
    name: string;
    format: string;
    description?: string;
    preview_url?: string;
    editable_fields?: Array<{
      name: string;
      type: string;
      default_value?: string;
    }>;
  }> => {
    if (!API_KEY) {
      throw new Error("APITEMPLATE_API_KEY is not configured");
    }

    const response = await fetch(
      `${BASE_URL}/get-template?template_id=${args.templateId}`,
      {
        method: "GET",
        headers: {
          "X-API-KEY": API_KEY,
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`APITemplate.io API error: ${response.status} ${errorText}`);
    }

    const data = await response.json();
    return data;
  },
});

// ─── Generate PDF ───────────────────────────────────────────────────────────

export const generatePdf = action({
  args: {
    templateId: v.string(),
    data: v.any(), // JSON data to populate the template
    filename: v.optional(v.string()),
    expiration: v.optional(v.number()), // Minutes (0 = permanent, default)
    outputHtml: v.optional(v.boolean()), // Return HTML URL as well
  },
  handler: async (
    _ctx,
    args
  ): Promise<{
    status: string;
    download_url: string;
    html_url?: string;
    transaction_ref: string;
    template_id: string;
    filename?: string;
  }> => {
    if (!API_KEY) {
      throw new Error("APITEMPLATE_API_KEY is not configured");
    }

    const url = new URL(`${BASE_URL}/create-pdf`);
    url.searchParams.set("template_id", args.templateId);

    if (args.expiration !== undefined) {
      url.searchParams.set("expiration", String(args.expiration));
    }
    if (args.outputHtml) {
      url.searchParams.set("output_html", "1");
    }

    const body: Record<string, unknown> = { ...args.data };

    const response = await fetch(url.toString(), {
      method: "POST",
      headers: {
        "X-API-KEY": API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`APITemplate.io API error: ${response.status} ${errorText}`);
    }

    const data = await response.json();

    if (data.status !== "success") {
      throw new Error(data.message || "PDF generation failed");
    }

    return {
      status: data.status,
      download_url: data.download_url,
      html_url: data.html_url,
      transaction_ref: data.transaction_ref,
      template_id: data.template_id,
      filename: args.filename || undefined,
    };
  },
});

// ─── Generate PDF with Legal Context ────────────────────────────────────────

export const generateLegalPdf = action({
  args: {
    templateId: v.string(),
    matterId: v.optional(v.id("matters")),
    clientId: v.optional(v.id("clients")),
    formData: v.any(), // User-filled form data
    filename: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<{
    status: string;
    download_url: string;
    html_url?: string;
    transaction_ref: string;
    template_id: string;
  }> => {
    // Enrich form data with site context
    const enrichedData: Record<string, unknown> = { ...args.formData };

    // Add firm settings if available
    try {
      const settings = await ctx.runQuery(api.settings.get);
      if (settings) {
        enrichedData.firm_name = settings.firmName || "";
        enrichedData.firm_address = settings.firmAddress || "";
        enrichedData.firm_phone = settings.firmPhone || "";
        enrichedData.firm_email = settings.firmEmail || "";
        enrichedData.firm_website = settings.firmWebsite || "";
        enrichedData.currency = settings.currency || "KES";
      }
    } catch {
      // Settings not available, continue without them
    }

    // Add client data if available
    if (args.clientId) {
      try {
        const clients = await ctx.runQuery(api.clients.list);
        const client = clients?.find((c: { _id: unknown }) => c._id === args.clientId);
        if (client) {
          enrichedData.client_name = client.name || "";
          enrichedData.client_email = client.email || "";
          enrichedData.client_phone = client.phone || "";
          enrichedData.client_address = client.address || "";
          enrichedData.client_company = client.company || "";
        }
      } catch {
        // Client data not available
      }
    }

    // Add matter data if available
    if (args.matterId) {
      try {
        const matters = await ctx.runQuery(api.matters.getAll);
        const matter = matters?.find((m: { _id: unknown }) => m._id === args.matterId);
        if (matter) {
          enrichedData.matter_title = matter.title || "";
          enrichedData.matter_type = matter.type || "";
          enrichedData.matter_practice_area = matter.practiceArea || "";
          enrichedData.matter_description = matter.description || "";
          enrichedData.matter_status = matter.status || "";
          enrichedData.matter_opposing_party = matter.opposingParty || "";
          enrichedData.matter_court = matter.court || "";
          enrichedData.matter_judge = matter.judge || "";
        }
      } catch {
        // Matter data not available
      }
    }

    // Generate the PDF
    const result = await ctx.runAction(api.apitemplate.generatePdf, {
      templateId: args.templateId,
      data: enrichedData,
      filename: args.filename || `${enrichedData.matter_title || "document"}.pdf`,
    });

    return result;
  },
});

// ─── Generate Image ─────────────────────────────────────────────────────────

export const generateImage = action({
  args: {
    templateId: v.string(),
    data: v.any(),
    outputImageType: v.optional(v.union(v.literal("all"), v.literal("jpegOnly"), v.literal("pngOnly"))),
  },
  handler: async (
    _ctx,
    args
  ): Promise<{
    status: string;
    download_url: string;
    download_url_png?: string;
    transaction_ref: string;
    template_id: string;
  }> => {
    if (!API_KEY) {
      throw new Error("APITEMPLATE_API_KEY is not configured");
    }

    const url = new URL(`${BASE_URL}/create-image`);
    url.searchParams.set("template_id", args.templateId);

    if (args.outputImageType) {
      url.searchParams.set("output_image_type", args.outputImageType);
    }

    const response = await fetch(url.toString(), {
      method: "POST",
      headers: {
        "X-API-KEY": API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(args.data),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`APITemplate.io API error: ${response.status} ${errorText}`);
    }

    const data = await response.json();

    if (data.status !== "success") {
      throw new Error(data.message || "Image generation failed");
    }

    return {
      status: data.status,
      download_url: data.download_url,
      download_url_png: data.download_url_png,
      transaction_ref: data.transaction_ref,
      template_id: data.template_id,
    };
  },
});

import { api } from "./_generated/api";
