import { config as loadEnv } from "dotenv";
import { spawn, type ChildProcess } from "child_process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getPrisma } from "@/lib/db/prisma";

loadEnv({ path: ".env.test.local", override: true });

const BASE_ORIGIN = "http://127.0.0.1:3105";
const BASE_URL = "http://127.0.0.1:3105/osn-training-urlabari";

async function waitForServer(url: string, timeoutMs = 25_000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${url}/api/health`);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("Test Next.js server did not start in time.");
}

describe("End-to-End Portal, Auth, RBAC, Communication & Audit Tests", () => {
  let serverProc: ChildProcess | null = null;
  const reviewerEmail = "test-reviewer@openskillnepal.com";
  const coordinatorEmail = "test-coordinator@openskillnepal.com";
  const superAdminEmail = "test-super@openskillnepal.com";
  const testMobile = "9876543210";
  let submittedRef = "";

  beforeAll(async () => {
    const prisma = getPrisma();
    const roles = await prisma.adminRole.findMany();
    const roleByName = new Map(roles.map((r) => [r.name, r.id]));

    await prisma.administrator.upsert({
      where: { email: reviewerEmail },
      update: { isActive: true },
      create: {
        cognitoSub: "test-reviewer-sub",
        email: reviewerEmail,
        fullName: "Test Reviewer",
        roleId: roleByName.get("REVIEWER")!,
        isActive: true,
      },
    });
    await prisma.administrator.upsert({
      where: { email: coordinatorEmail },
      update: { isActive: true },
      create: {
        cognitoSub: "test-coordinator-sub",
        email: coordinatorEmail,
        fullName: "Test Coordinator",
        roleId: roleByName.get("COORDINATOR")!,
        isActive: true,
      },
    });
    await prisma.administrator.upsert({
      where: { email: superAdminEmail },
      update: { isActive: true },
      create: {
        cognitoSub: "test-super-sub",
        email: superAdminEmail,
        fullName: "Test Super Admin",
        roleId: roleByName.get("SUPER_ADMIN")!,
        isActive: true,
      },
    });

    serverProc = spawn(
      process.execPath,
      ["node_modules/next/dist/bin/next", "start", "-p", "3105"],
      {
        env: {
          ...process.env,
          NODE_ENV: "production",
          APP_ENV: "development",
          NEXT_PUBLIC_APP_URL: BASE_URL,
          EMAIL_ADAPTER: "dev",
        },
        stdio: "ignore",
      }
    );

    await waitForServer(BASE_URL);
  });

  afterAll(async () => {
    if (serverProc && !serverProc.killed) {
      serverProc.kill("SIGTERM");
    }
    const prisma = getPrisma();
    if (submittedRef) {
      await prisma.notification.deleteMany({
        where: { recipientEmail: "e2e-applicant@example.com" },
      });
      await prisma.application.deleteMany({
        where: { referenceNumber: submittedRef },
      });
      await prisma.applicant.deleteMany({
        where: { mobileNumber: testMobile },
      });
    }
    await prisma.administrator.deleteMany({
      where: {
        email: { in: [reviewerEmail, coordinatorEmail, superAdminEmail] },
      },
    });
  });

  it("serves public pages and completes full applicant submission & status lookup", async () => {
    const homeRes = await fetch(`${BASE_URL}/`);
    expect(homeRes.status).toBe(200);

    const applyPageRes = await fetch(`${BASE_URL}/apply`);
    expect(applyPageRes.status).toBe(200);

    const privacyRes = await fetch(`${BASE_URL}/privacy`);
    expect(privacyRes.status).toBe(200);

    // Invalid submission rejected
    const invalidRes = await fetch(`${BASE_URL}/api/applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName: "A" }),
    });
    expect(invalidRes.status).toBe(400);

    // Valid submission succeeds
    const validPayload = {
      fullName: "E2E Applicant",
      dateOfBirth: "2001-03-20",
      mobileNumber: testMobile,
      email: "e2e-applicant@example.com",
      citizenshipNumber: "05-01-78-00456",
      fatherName: "E2E Father",
      motherName: "E2E Mother",
      grandfatherName: "E2E Grandfather",
      wardNumber: 5,
      municipality: "Urlabari Municipality",
      highestQualification: "BACHELOR",
      currentStatusOrOccupation: "Graduate",
      motivationStatement:
        "I want to build practical AI micro-tools for Urlabari community.",
      aiExperienceLevel: "BEGINNER",
    };

    const submitRes = await fetch(`${BASE_URL}/api/applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(validPayload),
    });
    expect(submitRes.status).toBe(201);
    const submitData = (await submitRes.json()) as {
      referenceNumber: string;
      status: string;
    };
    expect(submitData.referenceNumber).toMatch(/^OSN-2026-[A-Z0-9]{6}$/);
    expect(submitData.status).toBe("SUBMITTED");
    submittedRef = submitData.referenceNumber;

    // Duplicate rejected
    const dupRes = await fetch(`${BASE_URL}/api/applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(validPayload),
    });
    expect(dupRes.status).toBe(409);

    // Status lookup succeeds with matching Ref + Mobile
    const statusRes = await fetch(`${BASE_URL}/api/applications/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        referenceNumber: submittedRef,
        mobileNumber: testMobile,
      }),
    });
    expect(statusRes.status).toBe(200);
    const statusData = (await statusRes.json()) as { currentStatus: string };
    expect(statusData.currentStatus).toBe("SUBMITTED");

    // Wrong mobile rejected (enumeration protection)
    const wrongStatusRes = await fetch(`${BASE_URL}/api/applications/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        referenceNumber: submittedRef,
        mobileNumber: "9800000999",
      }),
    });
    expect(wrongStatusRes.status).toBe(404);
  });

  it("enforces authentication, RBAC roles, selection, notification & audit log", async () => {
    // Unauthenticated & invalid session rejected
    const unauthRes = await fetch(`${BASE_URL}/api/admin/overview`);
    expect(unauthRes.status).toBe(401);

    const badCookieRes = await fetch(`${BASE_URL}/api/admin/overview`, {
      headers: { Cookie: "osn_admin_session=invalid.jwt.token" },
    });
    expect(badCookieRes.status).toBe(401);

    // Login as REVIEWER
    const revLogin = await fetch(`${BASE_URL}/api/auth/dev-login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: reviewerEmail }),
    });
    expect(revLogin.status).toBe(200);
    const revCookie = revLogin.headers.get("set-cookie")!.split(";")[0]!;

    // REVIEWER can read applications
    const listRes = await fetch(
      `${BASE_URL}/api/admin/applications?q=${submittedRef}`,
      { headers: { Cookie: revCookie } }
    );
    expect(listRes.status).toBe(200);
    const listData = (await listRes.json()) as {
      items: Array<{ id: string }>;
    };
    const appId = listData.items[0]!.id;

    // REVIEWER can evaluate
    const evalRes = await fetch(
      `${BASE_URL}/api/admin/applications/${appId}/evaluate`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: revCookie,
        },
        body: JSON.stringify({
          criteriaScores: {
            motivation: 26,
            readiness: 22,
            application_potential: 20,
            ward_representation: 18,
          },
          recommendation: "STRONGLY_RECOMMEND",
        }),
      }
    );
    expect(evalRes.status).toBe(200);

    // REVIEWER is DENIED selection, CSV export, and settings
    const revSelect = await fetch(
      `${BASE_URL}/api/admin/applications/${appId}/select`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: revCookie,
        },
        body: JSON.stringify({ decision: "SELECTED_PHYSICAL" }),
      }
    );
    expect(revSelect.status).toBe(403);

    const revBulkSelect = await fetch(
      `${BASE_URL}/api/admin/applications/bulk-select`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: revCookie,
        },
        body: JSON.stringify({
          applicationIds: [appId],
          decision: "WAITLISTED",
        }),
      }
    );
    expect(revBulkSelect.status).toBe(403);

    const revExport = await fetch(`${BASE_URL}/api/admin/export`, {
      headers: { Cookie: revCookie },
    });
    expect(revExport.status).toBe(403);

    const revBroadcast = await fetch(
      `${BASE_URL}/api/admin/notifications/broadcast`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: revCookie,
        },
        body: JSON.stringify({
          pathway: "PHYSICAL",
          title: "Unauthorized Broadcast",
          message: "Reviewer should not be allowed to broadcast.",
        }),
      }
    );
    expect(revBroadcast.status).toBe(403);

    // Login as COORDINATOR -> can approve selection, denied settings & audit
    const coordLogin = await fetch(`${BASE_URL}/api/auth/dev-login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: coordinatorEmail }),
    });
    const coordCookie = coordLogin.headers.get("set-cookie")!.split(";")[0]!;

    const coordSettings = await fetch(`${BASE_URL}/api/admin/settings`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: coordCookie,
      },
      body: JSON.stringify({
        registrationOpen: true,
        contactEmail: "info@openskillnepal.com",
        contactPhone: "021-000000",
        contentEnJson: { datesText: "TBA" },
        contentNeJson: { datesText: "TBA" },
      }),
    });
    expect(coordSettings.status).toBe(403);

    const coordAudit = await fetch(`${BASE_URL}/api/admin/audit`, {
      headers: { Cookie: coordCookie },
    });
    expect(coordAudit.status).toBe(403);

    // Cross-origin CSRF mutation rejected (403) even with valid session cookie
    const csrfBlocked = await fetch(
      `${BASE_URL}/api/admin/applications/${appId}/select`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "https://evil.example",
          Cookie: coordCookie,
        },
        body: JSON.stringify({ decision: "SELECTED_PHYSICAL" }),
      }
    );
    expect(csrfBlocked.status).toBe(403);

    const coordSelect = await fetch(
      `${BASE_URL}/api/admin/applications/${appId}/select`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: BASE_ORIGIN,
          Cookie: coordCookie,
        },
        body: JSON.stringify({
          decision: "SELECTED_PHYSICAL",
          rationale: "E2E coordinator physical approval",
        }),
      }
    );
    expect(coordSelect.status).toBe(200);

    // Login as SUPER_ADMIN -> can export CSV, broadcast, and read AuditLog
    const superLogin = await fetch(`${BASE_URL}/api/auth/dev-login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: superAdminEmail }),
    });
    const superCookie = superLogin.headers.get("set-cookie")!.split(";")[0]!;

    // SUPER_ADMIN can bulk-select applications (and partial failures are reported)
    const bulkWaitlistRes = await fetch(
      `${BASE_URL}/api/admin/applications/bulk-select`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: BASE_ORIGIN,
          Cookie: superCookie,
        },
        body: JSON.stringify({
          applicationIds: [appId, "non-existent-app-id"],
          decision: "WAITLISTED",
          rationale: "E2E bulk waitlist check",
        }),
      }
    );
    expect(bulkWaitlistRes.status).toBe(200);
    const bulkWaitlistData = (await bulkWaitlistRes.json()) as {
      succeeded: string[];
      failed: Array<{ id: string; code: string }>;
    };
    expect(bulkWaitlistData.succeeded).toEqual([appId]);
    expect(bulkWaitlistData.failed[0]?.id).toBe("non-existent-app-id");
    expect(bulkWaitlistData.failed[0]?.code).toBe("APPLICATION_NOT_FOUND");

    // Restore back to SELECTED_PHYSICAL via bulk-select
    const bulkPhysicalRes = await fetch(
      `${BASE_URL}/api/admin/applications/bulk-select`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: BASE_ORIGIN,
          Cookie: superCookie,
        },
        body: JSON.stringify({
          applicationIds: [appId],
          decision: "SELECTED_PHYSICAL",
          rationale: "E2E bulk physical restore",
        }),
      }
    );
    expect(bulkPhysicalRes.status).toBe(200);

    // Invalid broadcast payload rejected (400)
    const badBroadcast = await fetch(
      `${BASE_URL}/api/admin/notifications/broadcast`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: BASE_ORIGIN,
          Cookie: superCookie,
        },
        body: JSON.stringify({
          pathway: "INVALID_PATHWAY",
          title: "Hi",
          message: "Short",
        }),
      }
    );
    expect(badBroadcast.status).toBe(400);

    // Valid broadcast succeeds and records DEV_LOGGED notification
    const okBroadcast = await fetch(
      `${BASE_URL}/api/admin/notifications/broadcast`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: BASE_ORIGIN,
          Cookie: superCookie,
        },
        body: JSON.stringify({
          pathway: "PHYSICAL",
          title: "Physical Cohort Orientation",
          message: "Welcome to the Urlabari Physical Training Cohort.",
        }),
      }
    );
    expect(okBroadcast.status).toBe(200);
    const broadcastData = (await okBroadcast.json()) as {
      ok: boolean;
      dispatched: number;
    };
    expect(broadcastData.ok).toBe(true);
    expect(broadcastData.dispatched).toBeGreaterThanOrEqual(1);

    const exportRes = await fetch(`${BASE_URL}/api/admin/export`, {
      headers: { Cookie: superCookie },
    });
    expect(exportRes.status).toBe(200);
    const csvText = await exportRes.text();
    expect(csvText).toContain(submittedRef);

    const auditRes = await fetch(`${BASE_URL}/api/admin/audit`, {
      headers: { Cookie: superCookie },
    });
    expect(auditRes.status).toBe(200);
    const auditData = (await auditRes.json()) as {
      logs: Array<{ action: string }>;
    };
    expect(
      auditData.logs.some((l) => l.action === "SELECTION_DECISION_APPLIED")
    ).toBe(true);
    expect(
      auditData.logs.some((l) => l.action === "COHORT_ANNOUNCEMENT_SENT")
    ).toBe(true);

    // Notification recorded as DEV_LOGGED (no real email sent)
    const prisma = getPrisma();
    const notifications = await prisma.notification.findMany({
      where: { applicationId: appId },
    });
    expect(notifications.length).toBeGreaterThanOrEqual(3);
    expect(notifications.every((n) => n.status === "DEV_LOGGED")).toBe(true);

    // Logout clears session
    const logoutRes = await fetch(`${BASE_URL}/api/auth/logout`, {
      method: "POST",
      headers: { Cookie: superCookie },
    });
    expect(logoutRes.status).toBe(200);
  });

  it("enforces Admin Email Inbox RBAC, threading, attachment quarantine & audit", async () => {
    const prisma = getPrisma();

    // Ensure inbox permissions and EmailAccounts exist in test DB
    await prisma.adminRole.update({
      where: { name: "SUPER_ADMIN" },
      data: {
        permissionsJson: [
          "applications:read",
          "applications:write",
          "applications:export",
          "evaluations:write",
          "selection:approve",
          "cohorts:manage",
          "settings:manage",
          "audit:read",
          "admins:manage",
          "inbox:read",
          "inbox:send",
        ],
      },
    });
    await prisma.adminRole.update({
      where: { name: "COORDINATOR" },
      data: {
        permissionsJson: [
          "applications:read",
          "applications:write",
          "applications:export",
          "evaluations:write",
          "selection:approve",
          "cohorts:manage",
          "inbox:read",
          "inbox:send",
        ],
      },
    });
    await prisma.emailAccount.upsert({
      where: { address: "info@openskillnepal.com" },
      update: { allowedRoleNames: ["SUPER_ADMIN", "COORDINATOR"], isActive: true },
      create: {
        address: "info@openskillnepal.com",
        displayName: "Open Skill Nepal Info",
        canSend: true,
        canReceive: true,
        allowedRoleNames: ["SUPER_ADMIN", "COORDINATOR"],
      },
    });
    await prisma.emailAccount.upsert({
      where: { address: "admin@openskillnepal.com" },
      update: { allowedRoleNames: ["SUPER_ADMIN"], isActive: true },
      create: {
        address: "admin@openskillnepal.com",
        displayName: "Open Skill Nepal Admin",
        canSend: true,
        canReceive: true,
        allowedRoleNames: ["SUPER_ADMIN"],
      },
    });

    const thread = await prisma.emailThread.create({
      data: {
        subject: "E2E Inbox Thread",
        normalizedSubject: "e2e inbox thread",
        mailboxAddress: "info@openskillnepal.com",
        participantEmail: "enquirer@example.com",
        participantName: "Enquirer",
        isRead: false,
      },
    });
    const msg = await prisma.emailMessage.create({
      data: {
        threadId: thread.id,
        direction: "INBOUND",
        status: "RECEIVED",
        fromEmail: "enquirer@example.com",
        subject: "E2E Inbox Thread",
        textBody: "Question about dates",
        sanitizedHtml: "<p>Question about dates</p>",
        messageIdHeader: `<${thread.id}@example.com>`,
        recipients: { create: [{ type: "TO", address: "info@openskillnepal.com" }] },
        attachments: {
          create: [
            {
              filename: "malware.exe",
              contentType: "application/octet-stream",
              sizeBytes: 128,
              s3Bucket: "osn-ses-inbound-948588893494-ap-southeast-2",
              s3Key: `attachments/${thread.id}/malware.exe`,
              isAllowed: false,
              quarantineReason: "Blocked extension: .exe",
            },
          ],
        },
      },
      include: { attachments: true },
    });
    const blockedAttId = msg.attachments[0]!.id;

    try {
      // Unauthenticated rejected
      const unauth = await fetch(`${BASE_URL}/api/admin/inbox`);
      expect(unauth.status).toBe(401);

      // REVIEWER forbidden (403)
      const revLogin = await fetch(`${BASE_URL}/api/auth/dev-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: reviewerEmail }),
      });
      const revCookie = revLogin.headers.get("set-cookie")!.split(";")[0]!;
      const revInbox = await fetch(`${BASE_URL}/api/admin/inbox`, {
        headers: { Cookie: revCookie },
      });
      expect(revInbox.status).toBe(403);

      // COORDINATOR can list, read, and reply from info@ but NOT admin@
      const coordLogin = await fetch(`${BASE_URL}/api/auth/dev-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: coordinatorEmail }),
      });
      const coordCookie = coordLogin.headers.get("set-cookie")!.split(";")[0]!;

      const listRes = await fetch(`${BASE_URL}/api/admin/inbox?search=Enquirer`, {
        headers: { Cookie: coordCookie },
      });
      expect(listRes.status).toBe(200);
      const listData = (await listRes.json()) as {
        threads: Array<{ id: string }>;
        accounts: Array<{ address: string }>;
      };
      expect(listData.threads.some((t) => t.id === thread.id)).toBe(true);
      expect(listData.accounts.some((a) => a.address === "info@openskillnepal.com")).toBe(true);
      expect(listData.accounts.some((a) => a.address === "admin@openskillnepal.com")).toBe(false);

      const readRes = await fetch(`${BASE_URL}/api/admin/inbox/${thread.id}`, {
        headers: { Cookie: coordCookie },
      });
      expect(readRes.status).toBe(200);

      // Quarantined attachment blocked (403)
      const attRes = await fetch(
        `${BASE_URL}/api/admin/inbox/attachments/${blockedAttId}`,
        { headers: { Cookie: coordCookie } }
      );
      expect(attRes.status).toBe(403);

      // Forbidden sender identity (admin@) rejected for COORDINATOR (403)
      const badReply = await fetch(`${BASE_URL}/api/admin/inbox/${thread.id}/reply`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: BASE_ORIGIN,
          Cookie: coordCookie,
        },
        body: JSON.stringify({
          fromAddress: "admin@openskillnepal.com",
          textBody: "Unauthorized sender test",
        }),
      });
      expect(badReply.status).toBe(403);

      // Authorized sender identity (info@) succeeds (201) with threading headers
      const okReply = await fetch(`${BASE_URL}/api/admin/inbox/${thread.id}/reply`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: BASE_ORIGIN,
          Cookie: coordCookie,
        },
        body: JSON.stringify({
          fromAddress: "info@openskillnepal.com",
          textBody: "Training dates will be announced soon.",
        }),
      });
      expect(okReply.status).toBe(201);
      const replyData = (await okReply.json()) as {
        message: { inReplyTo: string | null; direction: string };
      };
      expect(replyData.message.direction).toBe("OUTBOUND");
      expect(replyData.message.inReplyTo).toBe(`<${thread.id}@example.com>`);

      const auditCount = await prisma.emailAuditLog.count({
        where: { threadId: thread.id, action: "INBOX_REPLY_SENT" },
      });
      expect(auditCount).toBe(1);
    } finally {
      await prisma.emailAuditLog.deleteMany({ where: { threadId: thread.id } });
      await prisma.emailThread.delete({ where: { id: thread.id } }).catch(() => {});
    }
  });
});
