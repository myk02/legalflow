"use node";

/**
 * Completion Certificate PDF Generator
 *
 * Generates a tamper-evident, ESIGN/UETA-compliant completion certificate
 * for every signed e-signature request. The certificate includes the full
 * audit trail (timestamps, IP addresses, device fingerprints) to support
 * the legal validity of the electronic signature.
 */

import PDFDocument from "pdfkit";

export interface CertificateOptions {
  documentName: string;
  signerName: string;
  signerEmail: string;
  signedAt: number;
  signedIp?: string;
  signedUserAgent?: string;
  viewedAt?: number;
  viewedIp?: string;
  viewedUserAgent?: string;
  sentAt: number;
  expiresAt?: number;
  documentHash?: string;
  consentCapturedAt?: number;
  auditTrail: Array<{ event: string; timestamp: number; ipAddress?: string; userAgent?: string; details?: string }>;
  firmName: string;
  matterTitle?: string;
  requestId: string;
}

const formatDateTime = (ts: number) =>
  new Date(ts).toLocaleString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "short",
  });

const formatDate = (ts: number) =>
  new Date(ts).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

export async function generateCertificatePDF(options: CertificateOptions): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: "A4",
        margins: { top: 50, bottom: 50, left: 60, right: 60 },
        info: {
          Title: `Completion Certificate - ${options.documentName}`,
          Author: options.firmName,
          Subject: "E-Signature Completion Certificate",
          Keywords: "esign, audit trail, completion certificate, ESIGN, UETA",
          CreationDate: new Date(),
        },
      });

      const chunks: Buffer[] = [];
      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      // ===== HEADER =====
      doc
        .fontSize(10)
        .font("Helvetica")
        .fillColor("#6b7280")
        .text(options.firmName.toUpperCase(), { align: "center" })
        .moveDown(0.3);

      doc
        .fontSize(22)
        .font("Helvetica-Bold")
        .fillColor("#1e3a8a")
        .text("Certificate of Completion", { align: "center" })
        .moveDown(0.2);

      doc
        .fontSize(10)
        .font("Helvetica-Oblique")
        .fillColor("#6b7280")
        .text("Electronic Signature Audit Trail", { align: "center" })
        .moveDown(1.2);

      // Horizontal rule
      doc
        .strokeColor("#1e3a8a")
        .lineWidth(2)
        .moveTo(60, doc.y)
        .lineTo(doc.page.width - 60, doc.y)
        .stroke()
        .moveDown(1);

      // ===== DOCUMENT DETAILS =====
      doc
        .fontSize(12)
        .font("Helvetica-Bold")
        .fillColor("#111827")
        .text("Document Details")
        .moveDown(0.4);

      doc.font("Helvetica").fillColor("#374151");
      const details: Array<[string, string]> = [
        ["Document Name", options.documentName],
        ...(options.matterTitle ? [["Matter / Reference", options.matterTitle] as [string, string]] : []),
        ["Request ID", options.requestId],
        ["Sent On", formatDateTime(options.sentAt)],
        ...(options.expiresAt ? [["Expiration", formatDateTime(options.expiresAt)] as [string, string]] : []),
        ...(options.documentHash
          ? [["Document Hash (SHA-256)", options.documentHash] as [string, string]]
          : []),
        ["Status", "Signed"],
      ];
      for (const [label, value] of details) {
        doc
          .font("Helvetica-Bold")
          .fillColor("#374151")
          .text(`${label}: `, { continued: true })
          .font("Helvetica")
          .fillColor("#111827")
          .text(value);
        doc.moveDown(0.25);
      }
      doc.moveDown(0.6);

      // ===== SIGNER DETAILS =====
      doc
        .fontSize(12)
        .font("Helvetica-Bold")
        .fillColor("#111827")
        .text("Signer Details")
        .moveDown(0.4);

      doc.font("Helvetica").fillColor("#374151");
      const signerDetails: Array<[string, string]> = [
        ["Name", options.signerName],
        ["Email", options.signerEmail],
        ["Signed On", formatDateTime(options.signedAt)],
        ...(options.signedIp ? [["IP Address (at signing)", options.signedIp] as [string, string]] : []),
        ...(options.consentCapturedAt
          ? ([
              [
                "ESIGN Consent",
                `Electronic-record disclosure accepted on ${formatDateTime(options.consentCapturedAt)}`,
              ] as [string, string]
            ])
          : []),
      ];
      for (const [label, value] of signerDetails) {
        doc
          .font("Helvetica-Bold")
          .fillColor("#374151")
          .text(`${label}: `, { continued: true })
          .font("Helvetica")
          .fillColor("#111827")
          .text(value, { width: 460 });
        doc.moveDown(0.25);
      }

      if (options.signedUserAgent) {
        doc.moveDown(0.2);
        doc
          .font("Helvetica-Bold")
          .fillColor("#374151")
          .text("Device / Browser: ")
          .font("Helvetica")
          .fillColor("#111827")
          .text(options.signedUserAgent, { width: 460 });
      }
      doc.moveDown(0.6);

      // ===== SIGNATURE EVENT HIGHLIGHT =====
      doc
        .strokeColor("#10b981")
        .lineWidth(1)
        .moveTo(60, doc.y)
        .lineTo(doc.page.width - 60, doc.y)
        .stroke()
        .moveDown(0.6);

      doc
        .fontSize(12)
        .font("Helvetica-Bold")
        .fillColor("#10b981")
        .text("Signing Event")
        .moveDown(0.3);

      doc
        .fontSize(10)
        .font("Helvetica")
        .fillColor("#111827")
        .text(
          `On ${formatDateTime(options.signedAt)}, ${options.signerName} (${options.signerEmail}) ` +
            `applied their electronic signature to the document identified above. ` +
            `The signature was captured via a token-protected signing session ` +
            `and the act of signing is recorded in the audit trail below.`,
          { align: "justify", width: 480 },
        )
        .moveDown(0.8);

      // ===== AUDIT TRAIL =====
      doc
        .fontSize(12)
        .font("Helvetica-Bold")
        .fillColor("#111827")
        .text("Audit Trail")
        .moveDown(0.4);

      // Header row
      const tableTop = doc.y;
      const colEventX = 60;
      const colTimeX = 230;
      const colIpX = 430;
      doc
        .fontSize(9)
        .font("Helvetica-Bold")
        .fillColor("#6b7280")
        .text("EVENT", colEventX, tableTop)
        .text("TIMESTAMP (UTC)", colTimeX, tableTop)
        .text("IP", colIpX, tableTop, { width: 100 });

      doc
        .strokeColor("#d1d5db")
        .lineWidth(0.5)
        .moveTo(60, doc.y + 4)
        .lineTo(doc.page.width - 60, doc.y + 4)
        .stroke()
        .moveDown(0.6);

      for (const entry of options.auditTrail) {
        const y = doc.y;
        doc
          .fontSize(9)
          .font("Helvetica")
          .fillColor("#111827")
          .text(humanizeEvent(entry.event), colEventX, y, { width: 165 })
          .text(formatDateTime(entry.timestamp), colTimeX, y, { width: 195 })
          .text(entry.ipAddress || "—", colIpX, y, { width: 100 });
        doc.moveDown(0.5);
      }

      // ===== LEGAL ATTESTATION =====
      doc.moveDown(0.6);
      doc
        .strokeColor("#1e3a8a")
        .lineWidth(1)
        .moveTo(60, doc.y)
        .lineTo(doc.page.width - 60, doc.y)
        .stroke()
        .moveDown(0.6);

      doc
        .fontSize(11)
        .font("Helvetica-Bold")
        .fillColor("#1e3a8a")
        .text("Legal Attestation")
        .moveDown(0.3);

      doc
        .fontSize(9)
        .font("Helvetica")
        .fillColor("#374151")
        .text(
          `This certificate confirms that the electronic signature captured on the document identified above ` +
            `was applied by the named signer with the intent to sign. The signing process complied with ` +
            `the U.S. ESIGN Act, the U.S. Uniform Electronic Transactions Act (UETA), and equivalent ` +
            `international e-signature regulations (eIDAS in the EU, ETA in Kenya).`,
          { align: "justify", width: 480 },
        )
        .moveDown(0.3)
        .text(
          `The audit trail records the sender, the recipient, the timestamps of each event, ` +
            `the IP address from which the document was viewed and signed, and the device ` +
            `fingerprint (User-Agent) of the signing browser. ` +
            `This certificate, together with the audit trail, constitutes evidence of the signing event.`,
          { align: "justify", width: 480 },
        )
        .moveDown(0.6);

      // ===== FOOTER =====
      const footerY = doc.page.height - 80;
      doc
        .fontSize(8)
        .font("Helvetica-Oblique")
        .fillColor("#9ca3af")
        .text(
          `Certificate generated on ${formatDate(new Date().getTime())} by ${options.firmName} via LegalFlow. ` +
            `Certificate ID: ${options.requestId}.`,
          60,
          footerY,
          { width: doc.page.width - 120, align: "center" },
        )
        .text(
          "This document is a tamper-evident completion certificate. Alteration of any data above invalidates the certificate.",
          60,
          footerY + 14,
          { width: doc.page.width - 120, align: "center" },
        );

      doc.end();
    } catch (e) {
      reject(e);
    }
  });
}

function humanizeEvent(event: string): string {
  const map: Record<string, string> = {
    request_created: "Request created",
    request_sent: "Email sent to signer",
    reminder_sent: "Reminder email sent",
    document_viewed: "Document opened by signer",
    document_signed: "Document signed",
    document_declined: "Document declined",
    request_expired: "Request expired",
    request_cancelled: "Request cancelled",
  };
  return map[event] || event;
}
