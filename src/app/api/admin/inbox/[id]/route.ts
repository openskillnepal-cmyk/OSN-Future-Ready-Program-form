import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";

const patchThreadSchema = z.object({
  isRead: z.boolean().optional(),
  isArchived: z.boolean().optional(),
});

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin("inbox:read", req);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const prisma = getPrisma();

  const thread = await prisma.emailThread.findUnique({
    where: { id },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
        include: {
          recipients: true,
          attachments: {
            select: {
              id: true,
              filename: true,
              contentType: true,
              sizeBytes: true,
              isAllowed: true,
              quarantineReason: true,
              createdAt: true,
            },
          },
          events: {
            orderBy: { occurredAt: "desc" },
          },
          sentByAdmin: {
            select: { id: true, fullName: true, email: true },
          },
        },
      },
    },
  });

  if (!thread) {
    return NextResponse.json({ error: "THREAD_NOT_FOUND" }, { status: 404 });
  }

  if (!thread.isRead) {
    await prisma.emailThread.update({
      where: { id: thread.id },
      data: { isRead: true },
    });
    thread.isRead = true;
  }

  return NextResponse.json({ thread });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin("inbox:read", req);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = patchThreadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", message: "Invalid update payload." },
      { status: 400 }
    );
  }

  const prisma = getPrisma();
  const existing = await prisma.emailThread.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "THREAD_NOT_FOUND" }, { status: 404 });
  }

  const updated = await prisma.emailThread.update({
    where: { id },
    data: {
      ...(parsed.data.isRead !== undefined ? { isRead: parsed.data.isRead } : {}),
      ...(parsed.data.isArchived !== undefined
        ? { isArchived: parsed.data.isArchived }
        : {}),
    },
  });

  await prisma.emailAuditLog.create({
    data: {
      adminId: auth.admin.id,
      threadId: id,
      action: "THREAD_UPDATED",
      metadataJson: parsed.data,
      ipAddress:
        req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null,
    },
  });

  return NextResponse.json({ thread: updated });
}
