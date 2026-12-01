import crypto from "node:crypto";
import { S3Client, GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import {
  SecretsManagerClient,
  GetSecretValueCommand,
} from "@aws-sdk/client-secrets-manager";
import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2";
import { simpleParser } from "mailparser";
import sanitizeHtml from "sanitize-html";
import { Pool } from "pg";

const REGION = process.env.AWS_REGION || "ap-southeast-2";
const SECRET_ID = process.env.APP_SECRET_ID || "osn/prod/app";
const INBOUND_BUCKET =
  process.env.SES_INBOUND_BUCKET || "osn-ses-inbound-948588893494-ap-southeast-2";
const FORWARD_TO_EMAIL = process.env.FORWARD_TO_EMAIL || "";
const FORWARDABLE_MAILBOXES = new Set([
  "info@openskillnepal.com",
  "support@openskillnepal.com",
  "admin@openskillnepal.com",
]);

const s3 = new S3Client({ region: REGION });
const sm = new SecretsManagerClient({ region: REGION });
const sesv2 = new SESv2Client({ region: REGION });

let poolPromise = null;

async function getPool() {
  if (!poolPromise) {
    poolPromise = (async () => {
      let dbUrl = process.env.DATABASE_URL;
      if (!dbUrl) {
        const sec = await sm.send(
          new GetSecretValueCommand({ SecretId: SECRET_ID })
        );
        const parsed = JSON.parse(sec.SecretString || "{}");
        dbUrl = parsed.DATABASE_URL;
      }
      if (!dbUrl) {
        throw new Error("DATABASE_URL unavailable in env or Secrets Manager");
      }
      return new Pool({ connectionString: dbUrl, max: 3 });
    })();
  }
  return poolPromise;
}

const ALLOWED_MIME = new Set([
  "application/pdf",
  "text/plain",
  "text/csv",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
]);

const BLOCKED_EXT = new Set([
  ".exe",
  ".bat",
  ".cmd",
  ".com",
  ".msi",
  ".scr",
  ".ps1",
  ".vbs",
  ".js",
  ".mjs",
  ".cjs",
  ".sh",
  ".jar",
  ".dll",
  ".hta",
  ".html",
  ".htm",
  ".svg",
]);

function sanitizeHtmlBody(rawHtml) {
  return sanitizeHtml(rawHtml, {
    allowedTags: [
      "p",
      "br",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "s",
      "blockquote",
      "ul",
      "ol",
      "li",
      "a",
      "code",
      "pre",
      "h1",
      "h2",
      "h3",
      "h4",
      "hr",
      "table",
      "thead",
      "tbody",
      "tr",
      "th",
      "td",
      "span",
      "div",
    ],
    allowedAttributes: { a: ["href", "title", "target", "rel"] },
    allowedSchemes: ["http", "https", "mailto"],
    disallowedTagsMode: "discard",
  });
}

function normalizeSubject(subject) {
  return String(subject || "(No Subject)")
    .replace(/^(?:(?:re|fw|fwd)\s*:\s*)+/i, "")
    .trim()
    .toLowerCase();
}

function cuidLike() {
  return "c" + crypto.randomBytes(12).toString("hex");
}

function mapSesEventToStatus(eventType) {
  switch (eventType) {
    case "SEND":
      return "SENT";
    case "DELIVERY":
      return "DELIVERED";
    case "BOUNCE":
      return "BOUNCED";
    case "COMPLAINT":
      return "COMPLAINED";
    case "REJECT":
      return "REJECTED";
    default:
      return null;
  }
}

async function handleOutboundEvent(pool, payload, snsMessageId) {
  const eventType = String(payload.eventType || payload.notificationType || "").toUpperCase();
  const mail = payload.mail || {};
  const providerMessageId = mail.messageId || null;
  const occurredAt = mail.timestamp ? new Date(mail.timestamp) : new Date();
  const providerEventId = snsMessageId || `${eventType}:${providerMessageId}:${occurredAt.toISOString()}`;

  const mappedStatus = mapSesEventToStatus(eventType);
  if (!mappedStatus) return;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    let messageId = null;
    if (providerMessageId) {
      const msgRes = await client.query(
        `SELECT id FROM "EmailMessage" WHERE "providerMessageId" = $1 LIMIT 1`,
        [providerMessageId]
      );
      if (msgRes.rows.length > 0) {
        messageId = msgRes.rows[0].id;
        await client.query(
          `UPDATE "EmailMessage" SET status = $1 WHERE id = $2`,
          [mappedStatus, messageId]
        );
      }

      if (mappedStatus === "BOUNCED" || mappedStatus === "COMPLAINED" || mappedStatus === "REJECTED") {
        await client.query(
          `UPDATE "Notification" SET status = 'FAILED', "errorMessage" = $1 WHERE "providerMessageId" = $2`,
          [`SES ${mappedStatus}`, providerMessageId]
        );
      }
    }

    const detail = {
      eventType,
      bounce: payload.bounce ? { bounceType: payload.bounce.bounceType, bounceSubType: payload.bounce.bounceSubType } : undefined,
      complaint: payload.complaint ? { complaintFeedbackType: payload.complaint.complaintFeedbackType } : undefined,
      delivery: payload.delivery ? { timestamp: payload.delivery.timestamp, smtpResponse: payload.delivery.smtpResponse } : undefined,
    };

    await client.query(
      `INSERT INTO "EmailEvent" (id, "messageId", "providerMessageId", "eventType", "providerEventId", "detailJson", "occurredAt", "createdAt")
       VALUES ($1, $2, $3, $4::"EmailEventType", $5, $6, $7, NOW())
       ON CONFLICT ("providerEventId") DO NOTHING`,
      [cuidLike(), messageId, providerMessageId, eventType, providerEventId, JSON.stringify(detail), occurredAt]
    );

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  if (
    !isMalicious &&
    FORWARD_TO_EMAIL &&
    FORWARDABLE_MAILBOXES.has(mailboxAddress)
  ) {
    try {
      const fwdPrefix = `[Fwd from ${mailboxAddress}] ${subject}`;
      const senderLine = fromName ? `${fromName} <${fromAddr}>` : fromAddr;
      await sesv2.send(
        new SendEmailCommand({
          FromEmailAddress: mailboxAddress,
          Destination: { ToAddresses: [FORWARD_TO_EMAIL] },
          ReplyToAddresses: [fromAddr],
          Content: {
            Simple: {
              Subject: { Data: fwdPrefix.slice(0, 250), Charset: "UTF-8" },
              Body: {
                Text: {
                  Data: `Original From: ${senderLine}\nOriginal To: ${mailboxAddress}\n\n${textBody || "(No plain-text content)"}`,
                  Charset: "UTF-8",
                },
                ...(sanitizedHtml
                  ? {
                      Html: {
                        Data: `<p><strong>Original From:</strong> ${senderLine}<br/><strong>Original To:</strong> ${mailboxAddress}</p><hr/>${sanitizedHtml}`,
                        Charset: "UTF-8",
                      },
                    }
                  : {}),
              },
            },
          },
        })
      );
    } catch (fwdErr) {
      console.error("Forward to Gmail failed (non-fatal):", fwdErr?.message || fwdErr);
    }
  }
}

async function handleInboundEmail(pool, payload, snsMessageId) {
  const mail = payload.mail || {};
  const receipt = payload.receipt || {};
  const providerMessageId = mail.messageId;
  if (!providerMessageId) return;

  const existing = await pool.query(
    `SELECT id FROM "EmailMessage" WHERE "providerMessageId" = $1 LIMIT 1`,
    [providerMessageId]
  );
  if (existing.rows.length > 0) return;

  const spamVerdict = receipt.spamVerdict?.status || "PASS";
  const virusVerdict = receipt.virusVerdict?.status || "PASS";

  const action = receipt.action || {};
  const bucket = action.bucketName || INBOUND_BUCKET;
  const key = action.objectKey || `raw/${providerMessageId}`;

  const s3Obj = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  const rawBytes = Buffer.from(await s3Obj.Body.transformToByteArray());
  const parsed = await simpleParser(rawBytes);

  const fromAddr = parsed.from?.value?.[0]?.address?.toLowerCase() || mail.source?.toLowerCase() || "unknown@unknown";
  const fromName = parsed.from?.value?.[0]?.name || null;
  const subject = parsed.subject || mail.commonHeaders?.subject || "(No Subject)";
  const normSubj = normalizeSubject(subject);
  const msgIdHeader = parsed.messageId || null;
  const inReplyTo = parsed.inReplyTo || null;
  const referencesHeader = Array.isArray(parsed.references)
    ? parsed.references.join(" ")
    : parsed.references || null;

  const recipients = (receipt.recipients || []).map((r) => String(r).toLowerCase());
  const mailboxAddress =
    recipients.find((r) => r.endsWith("@openskillnepal.com")) ||
    "info@openskillnepal.com";

  const isMalicious = spamVerdict === "FAIL" || virusVerdict === "FAIL";
  const msgStatus = isMalicious ? "REJECTED" : "RECEIVED";
  const textBody = isMalicious ? "[Blocked by SES spam/virus policy]" : (parsed.text || null);
  const sanitizedHtml = isMalicious
    ? null
    : parsed.html
    ? sanitizeHtmlBody(parsed.html)
    : null;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const acctRes = await client.query(
      `SELECT id FROM "EmailAccount" WHERE address = $1 LIMIT 1`,
      [mailboxAddress]
    );
    const accountId = acctRes.rows[0]?.id || null;

    let threadId = null;
    if (inReplyTo) {
      const parentRes = await client.query(
        `SELECT "threadId" FROM "EmailMessage" WHERE "messageIdHeader" = $1 LIMIT 1`,
        [inReplyTo]
      );
      if (parentRes.rows.length > 0) {
        threadId = parentRes.rows[0].threadId;
      }
    }
    if (!threadId) {
      const subjThread = await client.query(
        `SELECT id FROM "EmailThread" WHERE "mailboxAddress" = $1 AND "participantEmail" = $2 AND "normalizedSubject" = $3 ORDER BY "lastMessageAt" DESC LIMIT 1`,
        [mailboxAddress, fromAddr, normSubj]
      );
      if (subjThread.rows.length > 0) {
        threadId = subjThread.rows[0].id;
      }
    }

    const receivedAt = mail.timestamp ? new Date(mail.timestamp) : new Date();
    if (!threadId) {
      threadId = cuidLike();
      await client.query(
        `INSERT INTO "EmailThread" (id, subject, "normalizedSubject", "mailboxAddress", "participantEmail", "participantName", "isRead", "isArchived", "lastMessageAt", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, false, false, $7, NOW(), NOW())`,
        [threadId, subject, normSubj, mailboxAddress, fromAddr, fromName, receivedAt]
      );
    } else {
      await client.query(
        `UPDATE "EmailThread" SET "isRead" = false, "lastMessageAt" = $1, "updatedAt" = NOW() WHERE id = $2`,
        [receivedAt, threadId]
      );
    }

    const messageId = cuidLike();
    await client.query(
      `INSERT INTO "EmailMessage" (id, "threadId", "accountId", direction, status, "fromEmail", "fromName", subject, "textBody", "sanitizedHtml", "messageIdHeader", "inReplyTo", "referencesHeader", "providerMessageId", "s3Bucket", "s3Key", "spamVerdict", "virusVerdict", "receivedAt", "createdAt")
       VALUES ($1, $2, $3, 'INBOUND', $4::"EmailMessageStatus", $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, NOW())`,
      [
        messageId,
        threadId,
        accountId,
        msgStatus,
        fromAddr,
        fromName,
        subject,
        textBody,
        sanitizedHtml,
        msgIdHeader,
        inReplyTo,
        referencesHeader,
        providerMessageId,
        bucket,
        key,
        spamVerdict,
        virusVerdict,
        receivedAt,
      ]
    );

    for (const rAddr of recipients) {
      await client.query(
        `INSERT INTO "EmailRecipient" (id, "messageId", type, address) VALUES ($1, $2, 'TO', $3)`,
        [cuidLike(), messageId, rAddr]
      );
    }

    if (!isMalicious && Array.isArray(parsed.attachments)) {
      for (const att of parsed.attachments) {
        const filename = String(att.filename || "attachment.bin").slice(0, 200);
        const ext = filename.includes(".") ? filename.slice(filename.lastIndexOf(".")).toLowerCase() : "";
        const contentType = String(att.contentType || "application/octet-stream").split(";")[0].trim().toLowerCase();
        const sizeBytes = att.size || att.content?.length || 0;

        let isAllowed = true;
        let quarantineReason = null;
        if (BLOCKED_EXT.has(ext)) {
          isAllowed = false;
          quarantineReason = `Blocked extension: ${ext}`;
        } else if (sizeBytes <= 0 || sizeBytes > 10 * 1024 * 1024) {
          isAllowed = false;
          quarantineReason = `Invalid attachment size: ${sizeBytes}`;
        } else if (!ALLOWED_MIME.has(contentType)) {
          isAllowed = false;
          quarantineReason = `Disallowed MIME type: ${contentType}`;
        }

        const safeKey = `attachments/${threadId}/${messageId}/${filename.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        const sha256 = att.content
          ? crypto.createHash("sha256").update(att.content).digest("hex")
          : null;

        if (isAllowed && att.content) {
          await s3.send(
            new PutObjectCommand({
              Bucket: bucket,
              Key: safeKey,
              Body: att.content,
              ContentType: contentType,
            })
          );
        }

        await client.query(
          `INSERT INTO "EmailAttachment" (id, "messageId", filename, "contentType", "sizeBytes", "s3Bucket", "s3Key", "isAllowed", "quarantineReason", sha256, "createdAt")
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())`,
          [cuidLike(), messageId, filename, contentType, sizeBytes, bucket, safeKey, isAllowed, quarantineReason, sha256]
        );
      }
    }

    await client.query(
      `INSERT INTO "EmailEvent" (id, "messageId", "providerMessageId", "eventType", "providerEventId", "detailJson", "occurredAt", "createdAt")
       VALUES ($1, $2, $3, 'RECEIVED', $4, $5, $6, NOW())
       ON CONFLICT ("providerEventId") DO NOTHING`,
      [
        cuidLike(),
        messageId,
        providerMessageId,
        snsMessageId || `RECEIVED:${providerMessageId}`,
        JSON.stringify({ spamVerdict, virusVerdict }),
        receivedAt,
      ]
    );

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  if (
    !isMalicious &&
    FORWARD_TO_EMAIL &&
    FORWARDABLE_MAILBOXES.has(mailboxAddress)
  ) {
    try {
      const fwdPrefix = `[Fwd from ${mailboxAddress}] ${subject}`;
      const senderLine = fromName ? `${fromName} <${fromAddr}>` : fromAddr;
      await sesv2.send(
        new SendEmailCommand({
          FromEmailAddress: mailboxAddress,
          Destination: { ToAddresses: [FORWARD_TO_EMAIL] },
          ReplyToAddresses: [fromAddr],
          Content: {
            Simple: {
              Subject: { Data: fwdPrefix.slice(0, 250), Charset: "UTF-8" },
              Body: {
                Text: {
                  Data: `Original From: ${senderLine}\nOriginal To: ${mailboxAddress}\n\n${textBody || "(No plain-text content)"}`,
                  Charset: "UTF-8",
                },
                ...(sanitizedHtml
                  ? {
                      Html: {
                        Data: `<p><strong>Original From:</strong> ${senderLine}<br/><strong>Original To:</strong> ${mailboxAddress}</p><hr/>${sanitizedHtml}`,
                        Charset: "UTF-8",
                      },
                    }
                  : {}),
              },
            },
          },
        })
      );
    } catch (fwdErr) {
      console.error("Forward to Gmail failed (non-fatal):", fwdErr?.message || fwdErr);
    }
  }
}

export async function handler(event) {
  const pool = await getPool();
  const records = event.Records || [];
  for (const record of records) {
    const sns = record.Sns;
    if (!sns?.Message) continue;
    const payload = JSON.parse(sns.Message);
    if (payload.notificationType === "Received" || payload.receipt) {
      await handleInboundEmail(pool, payload, sns.MessageId);
    } else if (payload.eventType || payload.notificationType) {
      await handleOutboundEvent(pool, payload, sns.MessageId);
    }
  }
  return { status: "ok", processed: records.length };
}
