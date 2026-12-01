import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";
import { getEmailAdapter } from "@/lib/email/adapter";
import { sanitizeEmailHtml } from "@/lib/email/sanitizer";

const replySchema = z.object({
  fromAddress: z.string().email(),
  subject: z.string().min(1).max(300).optional(),
  textBody: z.string().min(1).max(20000),
});

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin("inbox:send", req);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = replySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", message: "Invalid reply payload." },
      { status: 400 }
    );
  }

  const prisma = getPrisma();
  const [thread, account] = await Promise.all([
    prisma.emailThread.findUnique({
      where: { id },
      include: {
        messages: {
          orderBy: { createdAt: "desc" },
          take: 5,
          select: {
            messageIdHeader: true,
            referencesHeader: true,
          },
        },
      },
    }),
    prisma.emailAccount.findUnique({
      where: { address: parsed.data.fromAddress.toLowerCase() },
    }),
  ]);

  if (!thread) {
    return NextResponse.json({ error: "THREAD_NOT_FOUND" }, { status: 404 });
  }
  if (!account || !account.isActive || !account.canSend) {
    return NextResponse.json(
      { error: "INVALID_SENDER", message: "Sender account is not active." },
      { status: 400 }
    );
  }

  const allowedRoles = Array.isArray(account.allowedRoleNames)
    ? account.allowedRoleNames.map(String)
    : [];
  if (
    auth.admin.roleName !== "SUPER_ADMIN" &&
    !allowedRoles.includes(auth.admin.roleName)
  ) {
    return NextResponse.json(
      {
        error: "FORBIDDEN",
        message: "You are not permitted to send from this email identity.",
      },
      { status: 403 }
    );
  }

  const latestMsgWithId = thread.messages.find((m) => Boolean(m.messageIdHeader));
  const inReplyTo = latestMsgWithId?.messageIdHeader || undefined;
  const references = [
    latestMsgWithId?.referencesHeader,
    latestMsgWithId?.messageIdHeader,
  ]
    .filter(Boolean)
    .join(" ")
    .trim() || undefined;

  const replySubject =
    parsed.data.subject ||
    (thread.subject.toLowerCase().startsWith("re:")
      ? thread.subject
      : `Re: ${thread.subject}`);

  const rawHtml = `<p>${escapeHtml(parsed.data.textBody).replace(/\n/g, "<br/>")}</p>`;
  const sanitizedHtml = sanitizeEmailHtml(rawHtml);

  const adapter = getEmailAdapter();
  const sendRes = await adapter.send({
    fromEmail: `${account.displayName} <${account.address}>`,
    to: thread.participantEmail,
    subject: replySubject,
    textBody: parsed.data.textBody,
    htmlBody: sanitizedHtml,
    replyTo: account.address,
    inReplyTo,
    references,
  });

  const message = await prisma.emailMessage.create({
    data: {
      threadId: thread.id,
      accountId: account.id,
      direction: "OUTBOUND",
      status: sendRes.status === "FAILED" ? "FAILED" : "SENT",
      fromEmail: account.address,
      fromName: account.displayName,
      subject: replySubject,
      textBody: parsed.data.textBody,
      sanitizedHtml,
      inReplyTo: inReplyTo ?? null,
      referencesHeader: references ?? null,
      providerMessageId: sendRes.providerMessageId ?? null,
      sentByAdminId: auth.admin.id,
      sentAt: sendRes.status === "FAILED" ? null : new Date(),
      recipients: {
        create: [
          {
            type: "TO",
            address: thread.participantEmail,
            displayName: thread.participantName,
          },
        ],
      },
    },
  });

  await Promise.all([
    prisma.emailThread.update({
      where: { id: thread.id },
      data: { lastMessageAt: new Date(), isRead: true },
    }),
    prisma.emailAuditLog.create({
      data: {
        adminId: auth.admin.id,
        threadId: thread.id,
        messageId: message.id,
        action: "INBOX_REPLY_SENT",
        metadataJson: {
          from: account.address,
          to: thread.participantEmail,
          status: sendRes.status,
        },
        ipAddress:
          req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null,
      },
    }),
  ]);

  if (sendRes.status === "FAILED") {
    return NextResponse.json(
      {
        error: "EMAIL_SEND_FAILED",
        message: sendRes.errorMessage || "Failed to send email via SES.",
        messageRecord: message,
      },
      { status: 502 }
    );
  }

  return NextResponse.json({ message }, { status: 201 });
}
