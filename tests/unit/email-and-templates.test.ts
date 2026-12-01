import { beforeEach, describe, expect, it, vi } from "vitest";

const sendMock = vi.fn();

vi.mock("@aws-sdk/client-ses", () => {
  return {
    SESClient: class {
      send = sendMock;
    },
    SendEmailCommand: class {
      input: unknown;
      constructor(input: unknown) {
        this.input = input;
      }
    },
    SendRawEmailCommand: class {
      input: unknown;
      constructor(input: unknown) {
        this.input = input;
      }
    },
  };
});

import { renderNotificationTemplate } from "@/lib/email/templates";
import { AwsSesEmailAdapter, getEmailAdapter } from "@/lib/email/adapter";
import {
  normalizeEmailSubject,
  sanitizeEmailHtml,
  validateAttachmentSafety,
} from "@/lib/email/sanitizer";

describe("Communication Templates & Adapter Tests", () => {
  beforeEach(() => {
    sendMock.mockReset();
  });

  it("renders all five required email templates and escapes HTML", () => {
    const t1 = renderNotificationTemplate("APPLICATION_SUBMITTED", {
      applicantName: "<script>alert(1)</script>",
      referenceNumber: "OSN-2026-XYZ123",
    });
    expect(t1.subject).toContain("OSN-2026-XYZ123");
    expect(t1.htmlBody).not.toContain("<script>");
    expect(t1.htmlBody).toContain("&lt;script&gt;");

    const t2 = renderNotificationTemplate("STATUS_UPDATED", {
      applicantName: "Asha",
      referenceNumber: "OSN-2026-XYZ123",
      statusLabel: "SHORTLISTED",
    });
    expect(t2.textBody).toContain("SHORTLISTED");

    const t3 = renderNotificationTemplate("SELECTED_PHYSICAL", {
      applicantName: "Asha",
      referenceNumber: "OSN-2026-XYZ123",
    });
    expect(t3.subject).toContain("Physical Training");

    const t4 = renderNotificationTemplate("SELECTED_ONLINE", {
      applicantName: "Asha",
      referenceNumber: "OSN-2026-XYZ123",
    });
    expect(t4.subject).toContain("Online Training");

    const t5 = renderNotificationTemplate("PROGRAMME_ANNOUNCEMENT", {
      applicantName: "Asha",
      title: "Orientation Notice",
      message: "Session starts at 10 AM.",
    });
    expect(t5.subject).toContain("Orientation Notice");
    expect(t5.textBody).toContain("Session starts at 10 AM.");
  });

  it("dev email adapter logs without claiming delivery", async () => {
    const adapter = getEmailAdapter();
    const res = await adapter.send({
      to: "test@example.com",
      subject: "Test",
      textBody: "Test body",
      htmlBody: "<p>Test body</p>",
    });
    expect(res.status).toBe("DEV_LOGGED");
    expect(res.providerMessageId).toBeUndefined();
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("SES adapter handles success, delivery failure, and missing config", async () => {
    expect(() => new AwsSesEmailAdapter("", "noreply@openskillnepal.com")).toThrow(
      /AWS_REGION/
    );
    expect(() => new AwsSesEmailAdapter("ap-south-1", "")).toThrow(
      /SES_FROM_EMAIL/
    );

    const sesAdapter = new AwsSesEmailAdapter(
      "ap-south-1",
      "noreply@openskillnepal.com"
    );

    sendMock.mockResolvedValueOnce({ MessageId: "ses-msg-123" });
    const okRes = await sesAdapter.send({
      to: "applicant@example.com",
      subject: "Subject",
      textBody: "Body",
      htmlBody: "<p>Body</p>",
    });
    expect(okRes.status).toBe("SENT");
    expect(okRes.providerMessageId).toBe("ses-msg-123");

    sendMock.mockRejectedValueOnce(new Error("SES sandbox rejected"));
    const failRes = await sesAdapter.send({
      to: "applicant@example.com",
      subject: "Subject",
      textBody: "Body",
      htmlBody: "<p>Body</p>",
    });
    expect(failRes.status).toBe("FAILED");
    expect(failRes.errorMessage).toContain("SES sandbox rejected");
  });

  it("sanitizes malicious HTML and blocks unsafe attachments", () => {
    const clean = sanitizeEmailHtml(
      '<p>Hello</p><script>alert(1)</script><a href="javascript:evil()">bad</a><a href="https://openskillnepal.com">ok</a>'
    );
    expect(clean).not.toContain("<script>");
    expect(clean).not.toContain("javascript:");
    expect(clean).toContain('href="https://openskillnepal.com"');

    expect(
      validateAttachmentSafety({
        filename: "application.pdf",
        contentType: "application/pdf",
        sizeBytes: 1024,
      }).isAllowed
    ).toBe(true);

    expect(
      validateAttachmentSafety({
        filename: "payload.exe",
        contentType: "application/octet-stream",
        sizeBytes: 1024,
      }).isAllowed
    ).toBe(false);

    expect(normalizeEmailSubject("Re: Fwd: Programme Question")).toBe(
      "programme question"
    );
  });

  it("retries transient SES throttling without failing permanently", async () => {
    const sesAdapter = new AwsSesEmailAdapter(
      "ap-southeast-2",
      "noreply@openskillnepal.com",
      "osn-prod-email"
    );

    const throttleErr = Object.assign(new Error("Rate exceeded"), {
      name: "ThrottlingException",
    });
    sendMock
      .mockRejectedValueOnce(throttleErr)
      .mockResolvedValueOnce({ MessageId: "ses-retry-ok-456" });

    const res = await sesAdapter.send({
      to: "applicant@example.com",
      subject: "Retry Test",
      textBody: "Body",
      htmlBody: "<p>Body</p>",
    });

    expect(sendMock).toHaveBeenCalledTimes(2);
    expect(res.status).toBe("SENT");
    expect(res.providerMessageId).toBe("ses-retry-ok-456");
  });
});
