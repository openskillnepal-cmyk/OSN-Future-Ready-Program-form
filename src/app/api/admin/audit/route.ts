import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";

export async function GET() {
  const auth = await requireAdmin("audit:read");
  if (auth.errorResponse) return auth.errorResponse;

  const prisma = getPrisma();
  const logs = await prisma.auditLog.findMany({
    take: 100,
    orderBy: { createdAt: "desc" },
    include: {
      admin: {
        select: { fullName: true, email: true },
      },
    },
  });

  return NextResponse.json({ logs });
}
