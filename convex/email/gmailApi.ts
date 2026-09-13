"use node";

/**
 * Send email via Gmail REST API using an OAuth2 access token (e.g. from Clerk).
 */

export async function sendGmailApiMessage(
  accessToken: string,
  options: {
    to: string;
    subject: string;
    html: string;
    fromEmail?: string;
  }
): Promise<{ success: boolean; message: string; messageId?: string }> {
  const lines = [
    options.fromEmail ? `From: ${options.fromEmail}` : null,
    `To: ${options.to}`,
    `Subject: ${options.subject}`,
    "MIME-Version: 1.0",
    "Content-Type: text/html; charset=utf-8",
    "",
    options.html,
  ].filter((line): line is string => line !== null);

  const raw = Buffer.from(lines.join(String.fromCharCode(13, 10)), "utf-8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ raw }),
  });

  if (!res.ok) {
    const errText = await res.text();
    return {
      success: false,
      message: `Gmail API error: ${errText}`,
    };
  }

  const data = (await res.json()) as { id?: string };
  return {
    success: true,
    message: "Email sent successfully",
    messageId: data.id,
  };
}
