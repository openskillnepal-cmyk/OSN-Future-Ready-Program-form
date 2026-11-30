import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";
import { getAppConfig } from "@/lib/config/env";
import { getPrisma } from "@/lib/db/prisma";
import {
  renderNotificationTemplate,
  type NotificationTemplateKey,
} from "./templates";

export interface EmailSendResult {
  status: "SENT" | "DEV_LOGGED" | "FAILED";
  providerMessageId?: string;
  errorMessage?: string;
}

export interface EmailAdapter {
  send(params: {
    to: string;
    subject: string;
    textBody: string;
    htmlBody: string;
  }): Promise<EmailSendResult>;
}

class DevConsoleLoggerAdapter implements EmailAdapter {
  async send(params: {
    to: string;
    subject: string;
    textBody: string;
    htmlBody: string;
  }): Promise<EmailSendResult> {
    console.info(
      `[DEV EMAIL ADAPTER — NOT DELIVERED] To=${params.to} | Subject="${params.subject}"`
    );
    return { status: "DEV_LOGGED" };
  }
}

export class AwsSesEmailAdapter implements EmailAdapter {
  private client: SESClient;
  private fromEmail: string;

  constructor(region: string, fromEmail: string) {
    if (!region || !fromEmail) {
      throw new Error(
        "AWS SES configuration requires AWS_REGION and SES_FROM_EMAIL."
      );
    }
    this.client = new SESClient({ region });
    this.fromEmail = fromEmail;
  }

  async send(params: {
    to: string;
    subject: string;
    textBody: string;
    htmlBody: string;
  }): Promise<EmailSendResult> {
    try {
      const command = new SendEmailCommand({
        Source: this.fromEmail,
        Destination: { ToAddresses: [params.to] },
        Message: {
          Subject: { Data: params.subject, Charset: "UTF-8" },
          Body: {
            Text: { Data: params.textBody, Charset: "UTF-8" },
            Html: { Data: params.htmlBody, Charset: "UTF-8" },
          },
        },
      });
      const res = await this.client.send(command);
      return {
        status: "SENT",
        providerMessageId: res.MessageId,
      };
    } catch (err) {
      return {
        status: "FAILED",
        errorMessage:
          err instanceof Error ? err.message : "Unknown AWS SES error",
      };
    }
  }
}

export function getEmailAdapter(): EmailAdapter {
  const cfg = getAppConfig();
  if (cfg.EMAIL_ADAPTER === "ses") {
    return new AwsSesEmailAdapter(cfg.AWS_REGION, cfg.SES_FROM_EMAIL);
  }
  return new DevConsoleLoggerAdapter();
}

/**
 * Renders, dispatches, and records a transactional Notification in PostgreSQL.
 */
export async function sendNotification(params: {
  applicationId?: string;
  recipientEmail: string;
  templateKey: NotificationTemplateKey;
  vars: Parameters<typeof renderNotificationTemplate>[1];
}): Promise<EmailSendResult> {
  const rendered = renderNotificationTemplate(params.templateKey, params.vars);
  const adapter = getEmailAdapter();
  const result = await adapter.send({
    to: params.recipientEmail,
    subject: rendered.subject,
    textBody: rendered.textBody,
    htmlBody: rendered.htmlBody,
  });

  const prisma = getPrisma();
  await prisma.notification.create({
    data: {
      applicationId: params.applicationId ?? null,
      recipientEmail: params.recipientEmail,
      templateKey: params.templateKey,
      subject: rendered.subject,
      status: result.status,
      providerMessageId: result.providerMessageId ?? null,
      errorMessage: result.errorMessage ?? null,
      sentAt: result.status === "SENT" ? new Date() : null,
    },
  });

  return result;
}
