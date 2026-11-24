import { describe, expect, it } from "vitest";
import { assertSafeWebhookUrl } from "@convex/lib/webhookValidation";

describe("assertSafeWebhookUrl", () => {
  it("accepts public HTTPS URLs", () => {
    expect(assertSafeWebhookUrl("https://api.example.com/webhooks").hostname).toBe(
      "api.example.com",
    );
  });

  it("rejects localhost targets", () => {
    expect(() => assertSafeWebhookUrl("http://localhost:3000/hook")).toThrow(
      /localhost|loopback/i,
    );
  });

  it("rejects private IPv4 ranges", () => {
    expect(() => assertSafeWebhookUrl("http://192.168.1.10/hook")).toThrow(
      /private network/i,
    );
    expect(() => assertSafeWebhookUrl("http://10.0.0.5/hook")).toThrow(
      /private network/i,
    );
    expect(() => assertSafeWebhookUrl("http://100.64.0.1/hook")).toThrow(
      /private network/i,
    );
    // WHATWG URL canonicalizes integer IPv4 notation to its dotted address.
    expect(() => assertSafeWebhookUrl("http://2130706433/hook")).toThrow(
      /private network|loopback/i,
    );
  });

  it("rejects private IPv6 targets and embedded private IPv4", () => {
    expect(() => assertSafeWebhookUrl("http://[fd00::1]/hook")).toThrow(
      /private network/i,
    );
    expect(() => assertSafeWebhookUrl("http://[::ffff:127.0.0.1]/hook")).toThrow(
      /private network/i,
    );
  });

  it("rejects URLs containing user credentials", () => {
    expect(() => assertSafeWebhookUrl("https://user:pass@example.com/hook")).toThrow(
      /credentials/i,
    );
  });

  it("rejects non-http protocols", () => {
    expect(() => assertSafeWebhookUrl("ftp://example.com/hook")).toThrow(
      /HTTP or HTTPS/i,
    );
  });

  it("rejects malformed URLs", () => {
    expect(() => assertSafeWebhookUrl("not-a-url")).toThrow(/Invalid webhook URL/i);
  });
});
