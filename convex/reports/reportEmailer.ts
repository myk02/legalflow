"use node";

import { internalAction } from "../_generated/server";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import { emailService } from "../email/service";

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export const sendScheduledReport = internalAction({
  args: { scheduledReportId: v.id("scheduledReports") },
  handler: async (ctx, args) => {
    const payload: {
      reportName: string;
      fields: string[];
      rows: Record<string, unknown>[];
      recipients: string[];
      format?: string;
    } = await ctx.runQuery(internal.reports.executor.collectForSchedule, {
      scheduledReportId: args.scheduledReportId,
    });

    if (!payload || payload.recipients.length === 0 || payload.rows.length === 0) {
      return { sent: false };
    }

    const headers = ["#", ...payload.fields];
    const headerHtml = headers
      .map((f) => `<th style="text-align:left;padding:8px 10px;background:#111827;color:#fff;font-size:12px;">${escapeHtml(f)}</th>`)
      .join("");
    const bodyHtml = payload.rows
      .map(
        (row, i) =>
          `<tr>${[
            `<td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;color:#6b7280;font-size:12px;">${i + 1}</td>`,
            ...payload.fields.map(
              (f) =>
                `<td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;font-size:12px;">${escapeHtml(
                  row[f] instanceof Date ? (row[f] as Date).toISOString().slice(0, 10) : row[f]
                )}</td>`
            ),
          ].join("")}</tr>`
      )
      .join("");

    const html = `<div style="font-family:sans-serif;max-width:720px;margin:0 auto;">
      <h2 style="color:#111827;font-size:18px;">Scheduled report: ${escapeHtml(payload.reportName)}</h2>
      <p style="color:#6b7280;font-size:13px;">${payload.rows.length} row(s) \u00b7 generated ${new Date().toUTCString()}</p>
      <table style="border-collapse:collapse;width:100%;margin-top:16px;">${headerHtml}${bodyHtml}</table>
      <p style="color:#9ca3af;font-size:11px;margin-top:24px;">Sent automatically by LegalFlow scheduled reports.</p>
    </div>`;

    for (const to of payload.recipients) {
      try {
        await emailService.sendEmail({
          to,
          subject: `LegalFlow report: ${payload.reportName}`,
          html,
        });
      } catch (error) {
        console.error(`Failed to send scheduled report to ${to}:`, error);
      }
    }

    return { sent: true };
  },
});
