import { NextRequest, NextResponse } from "next/server";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { requireAdmin } from "@/lib/auth/session";
import { getAppConfig } from "@/lib/config/env";
import { getPrisma } from "@/lib/db/prisma";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ attachmentId: string }> }
) {
  const auth = await requireAdmin("inbox:read", req);
  if (auth.errorResponse) return auth.errorResponse;

  const { attachmentId } = await context.params;
  const prisma = getPrisma();
  const attachment = await prisma.emailAttachment.findUnique({
    where: { id: attachmentId },
    include: {
      message: { select: { id: true, threadId: true } },
    },
  });

  if (!attachment) {
    return NextResponse.json({ error: "ATTACHMENT_NOT_FOUND" }, { status: 404 });
  }

  if (!attachment.isAllowed) {
    return NextResponse.json(
      {
        error: "ATTACHMENT_QUARANTINED",
        message:
          attachment.quarantineReason ||
          "This attachment was blocked by security policy.",
      },
      { status: 403 }
    );
  }

  const cfg = getAppConfig();
  const s3 = new S3Client({ region: cfg.AWS_REGION });
  const safeFilename = attachment.filename.replace(/["\r\n]/g, "_");
  const command = new GetObjectCommand({
    Bucket: attachment.s3Bucket,
    Key: attachment.s3Key,
    ResponseContentDisposition: `attachment; filename="${safeFilename}"`,
  });

  const presignedUrl = await getSignedUrl(s3, command, { expiresIn: 60 });

  await prisma.emailAuditLog.create({
    data: {
      adminId: auth.admin.id,
      threadId: attachment.message.threadId,
      messageId: attachment.message.id,
      action: "ATTACHMENT_DOWNLOAD_URL_ISSUED",
      metadataJson: {
        attachmentId: attachment.id,
        filename: attachment.filename,
      },
      ipAddress:
        req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null,
    },
  });

  return NextResponse.json({
    url: presignedUrl,
    expiresInSeconds: 60,
    filename: attachment.filename,
  });
}
