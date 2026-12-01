import {
  SESClient,
  SendEmailCommand,
  SendRawEmailCommand,
} from "@aws-sdk/client-ses";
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

export interface EmailSendParams {
  to: string;
  subject: string;
  textBody: string;
  htmlBody: string;
  fromEmail?: string;
  replyTo?: string;
  inReplyTo?: string;
  references?: string;
  configurationSetName?: string;
}

export interface EmailAdapter {
  send(params: EmailSendParams): Promise<EmailSendResult>;
}

const RETRYABLE_SES_ERRORS = new Set([
  "Throttling",
  "ThrottlingException",
  "TooManyRequestsException",
  "ServiceUnavailable",
  "InternalFailure",
  "TimeoutError",
]);

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function buildRawMimeMessage(params: {
  from: string;
  to: string;
  subject: string;
  textBody: string;
  htmlBody: string;
  replyTo?: string;
  inReplyTo?: string;
  references?: string;
}): Buffer {
  const boundary = `----=_Part_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const headers: string[] = [
    `From: ${sanitizeHeaderValue(params.from)}`,
    `To: ${sanitizeHeaderValue(params.to)}`,
    `Subject: =?UTF-8?B?${Buffer.from(sanitizeHeaderValue(params.subject), "utf8").toString("base64")}?=`,
    `MIME-Version: 1.0`,
  ];
  if (params.replyTo) {
    headers.push(`Reply-To: ${sanitizeHeaderValue(params.replyTo)}`);
  }
  if (params.inReplyTo) {
    headers.push(`In-Reply-To: ${sanitizeHeaderValue(params.inReplyTo)}`);
  }
  if (params.references) {
    headers.push(`References: ${sanitizeHeaderValue(params.references)}`);
  }
  headers.push(`Content-Type: multipart/alternative; boundary="${boundary}"`);

  const body = [
    ...headers,
    "",
    `--${boundary}`,
    `Content-Type: text/plain; charset="UTF-8"`,
    `Content-Transfer-Encoding: base64`,
    "",
    Buffer.from(params.textBody, "utf8").toString("base64"),
    `--${boundary}`,
    `Content-Type: text/html; charset="UTF-8"`,
    `Content-Transfer-Encoding: base64`,
    "",
    Buffer.from(params.htmlBody, "utf8").toString("base64"),
    `--${boundary}--`,
    "",
  ].join("\r\n");

  return Buffer.from(body, "utf8");
}

class DevConsoleLoggerAdapter implements EmailAdapter {
  async send(params: EmailSendParams): Promise<EmailSendResult> {
    console.info(
      `[DEV EMAIL ADAPTER — NOT DELIVERED] From=${params.fromEmail || "dev"} To=${params.to} | Subject="${params.subject}"`
    );
    return { status: "DEV_LOGGED" };
  }
}

export class AwsSesEmailAdapter implements EmailAdapter {
  private client: SESClient;
  private defaultFromEmail: string;
  private defaultConfigurationSet?: string;

  constructor(
    region: string,
    fromEmail: string,
    configurationSetName?: string
  ) {
    if (!region || !fromEmail) {
      throw new Error(
        "AWS SES configuration requires AWS_REGION and SES_FROM_EMAIL."
      );
    }
    this.client = new SESClient({ region });
    this.defaultFromEmail = fromEmail;
    this.defaultConfigurationSet = configurationSetName || undefined;
  }

  async send(params: EmailSendParams): Promise<EmailSendResult> {
    const source = params.fromEmail || this.defaultFromEmail;
    const configSet =
      params.configurationSetName ?? this.defaultConfigurationSet;
    const useRaw = Boolean(params.inReplyTo || params.references);

    const maxAttempts = 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        if (useRaw) {
          const rawData = buildRawMimeMessage({
            from: source,
            to: params.to,
            subject: params.subject,
            textBody: params.textBody,
            htmlBody: params.htmlBody,
            replyTo: params.replyTo,
            inReplyTo: params.inReplyTo,
            references: params.references,
          });
          const res = await this.client.send(
            new SendRawEmailCommand({
              Source: source,
              Destinations: [params.to],
              RawMessage: { Data: rawData },
              ...(configSet ? { ConfigurationSetName: configSet } : {}),
            })
          );
          return {
            status: "SENT",
            providerMessageId: res.MessageId,
          };
        }

        const command = new SendEmailCommand({
          Source: source,
          Destination: { ToAddresses: [params.to] },
          ...(params.replyTo ? { ReplyToAddresses: [params.replyTo] } : {}),
          ...(configSet ? { ConfigurationSetName: configSet } : {}),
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
        const errName =
          err && typeof err === "object" && "name" in err
            ? String((err as { name?: unknown }).name)
            : "";
        if (attempt < maxAttempts && RETRYABLE_SES_ERRORS.has(errName)) {
          await sleep(250 * Math.pow(2, attempt - 1));
          continue;
        }
        return {
          status: "FAILED",
          errorMessage:
            err instanceof Error ? err.message : "Unknown AWS SES error",
        };
      }
    }

    return {
      status: "FAILED",
      errorMessage: "Exhausted AWS SES retry attempts",
    };
  }
}

export function getEmailAdapter(): EmailAdapter {
  const cfg = getAppConfig();
  if (cfg.EMAIL_ADAPTER === "ses") {
    return new AwsSesEmailAdapter(
      cfg.AWS_REGION,
      cfg.SES_FROM_EMAIL,
      cfg.SES_CONFIGURATION_SET
    );
  }
  return new DevConsoleLoggerAdapter();
}

/**
 * Renders, dispatches, and records a transactional Notification in PostgreSQL
 * with idempotency protection when an idempotencyKey is provided.
 */
export async function sendNotification(params: {
  applicationId?: string;
  recipientEmail: string;
  templateKey: NotificationTemplateKey;
  vars: Parameters<typeof renderNotificationTemplate>[1];
  idempotencyKey?: string;
}): Promise<EmailSendResult> {
  const prisma = getPrisma();

  if (params.idempotencyKey) {
    const existing = await prisma.emailMessage.findUnique({
      where: { idempotencyKey: params.idempotencyKey },
      select: { status: true, providerMessageId: true },
    });
    if (existing) {
      return {
        status: existing.status === "FAILED" ? "FAILED" : "SENT",
        providerMessageId: existing.providerMessageId ?? undefined,
      };
    }
  }

  const rendered = renderNotificationTemplate(params.templateKey, params.vars);
  const adapter = getEmailAdapter();
  const result = await adapter.send({
    to: params.recipientEmail,
    subject: rendered.subject,
    textBody: rendered.textBody,
    htmlBody: rendered.htmlBody,
  });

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

/**
 * Dispatches a transactional notification without blocking the caller's HTTP response.
 */
export function dispatchNotificationAsync(
  params: Parameters<typeof sendNotification>[0]
): void {
  void sendNotification(params).catch((err) => {
    console.error("Async email notification error:", err);
  });
}
