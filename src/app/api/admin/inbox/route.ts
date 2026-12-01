import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin("inbox:read", req);
  if (auth.errorResponse) return auth.errorResponse;

  const url = new URL(req.url);
  const mailbox = url.searchParams.get("mailbox")?.trim().toLowerCase() || "";
  const search = url.searchParams.get("search")?.trim() || "";
  const archivedParam = url.searchParams.get("archived");
  const unreadOnly = url.searchParams.get("unread") === "true";
  const statusParam = url.searchParams.get("status")?.trim().toUpperCase() || "";
  const fromDate = url.searchParams.get("fromDate")?.trim() || "";
  const toDate = url.searchParams.get("toDate")?.trim() || "";
  const page = Math.max(1, Number(url.searchParams.get("page") || "1") || 1);
  const pageSize = Math.min(
    50,
    Math.max(1, Number(url.searchParams.get("pageSize") || "20") || 20)
  );

  const where: Prisma.EmailThreadWhereInput = {};
  if (mailbox) {
    where.mailboxAddress = mailbox;
  }
  if (archivedParam === "true") {
    where.isArchived = true;
  } else if (archivedParam === "false" || !archivedParam) {
    where.isArchived = false;
  }
  if (unreadOnly) {
    where.isRead = false;
  }
  if (search) {
    where.OR = [
      { subject: { contains: search, mode: "insensitive" } },
      { participantEmail: { contains: search, mode: "insensitive" } },
      { participantName: { contains: search, mode: "insensitive" } },
      { mailboxAddress: { contains: search, mode: "insensitive" } },
    ];
  }
  if (fromDate || toDate) {
    where.lastMessageAt = {};
    if (fromDate) {
      where.lastMessageAt.gte = new Date(fromDate);
    }
    if (toDate) {
      const end = new Date(toDate);
      end.setHours(23, 59, 59, 999);
      where.lastMessageAt.lte = end;
    }
  }
  if (statusParam) {
    where.messages = {
      some: {
        status: statusParam as Prisma.EnumEmailMessageStatusFilter,
      },
    };
  }

  const prisma = getPrisma();
  const [total, threads, accounts] = await Promise.all([
    prisma.emailThread.count({ where }),
    prisma.emailThread.findMany({
      where,
      orderBy: { lastMessageAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            id: true,
            direction: true,
            status: true,
            fromEmail: true,
            subject: true,
            createdAt: true,
          },
        },
        _count: {
          select: { messages: true },
        },
      },
    }),
    prisma.emailAccount.findMany({
      where: { isActive: true },
      orderBy: { address: "asc" },
    }),
  ]);

  const sendableAccounts = accounts.filter((a) => {
    if (!a.canSend) return false;
    if (auth.admin.roleName === "SUPER_ADMIN") return true;
    const allowed = Array.isArray(a.allowedRoleNames)
      ? a.allowedRoleNames.map(String)
      : [];
    return allowed.includes(auth.admin.roleName);
  });

  return NextResponse.json({
    threads,
    accounts: sendableAccounts.map((a) => ({
      id: a.id,
      address: a.address,
      displayName: a.displayName,
    })),
    allMailboxes: accounts.map((a) => a.address),
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  });
}
