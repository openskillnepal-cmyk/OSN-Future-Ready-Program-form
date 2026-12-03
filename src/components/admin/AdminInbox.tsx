"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Archive,
  ArrowLeft,
  Download,
  Inbox,
  Mail,
  MailOpen,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
} from "lucide-react";
import type { AdminSessionUser } from "@/lib/auth/session";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { withBasePath } from "@/lib/config/paths";

interface EmailAccountOption {
  id: string;
  address: string;
  displayName: string;
}

interface ThreadSummary {
  id: string;
  subject: string;
  mailboxAddress: string;
  participantEmail: string;
  participantName: string | null;
  isRead: boolean;
  isArchived: boolean;
  lastMessageAt: string;
  _count: { messages: number };
  messages: Array<{
    id: string;
    direction: "INBOUND" | "OUTBOUND";
    status: string;
    fromEmail: string;
    subject: string;
    createdAt: string;
  }>;
}

interface ThreadDetail {
  id: string;
  subject: string;
  mailboxAddress: string;
  participantEmail: string;
  participantName: string | null;
  isRead: boolean;
  isArchived: boolean;
  messages: Array<{
    id: string;
    direction: "INBOUND" | "OUTBOUND";
    status: string;
    fromEmail: string;
    fromName: string | null;
    subject: string;
    textBody: string | null;
    sanitizedHtml: string | null;
    spamVerdict: string | null;
    virusVerdict: string | null;
    createdAt: string;
    recipients: Array<{ id: string; type: string; address: string }>;
    attachments: Array<{
      id: string;
      filename: string;
      contentType: string;
      sizeBytes: number;
      isAllowed: boolean;
      quarantineReason: string | null;
    }>;
    events: Array<{
      id: string;
      eventType: string;
      occurredAt: string;
    }>;
    sentByAdmin: { id: string; fullName: string; email: string } | null;
  }>;
}

export function AdminInbox({ admin }: { admin: AdminSessionUser }) {
  const [threads, setThreads] = useState<ThreadSummary[]>([]);
  const [accounts, setAccounts] = useState<EmailAccountOption[]>([]);
  const [allMailboxes, setAllMailboxes] = useState<string[]>([]);
  const [selectedThread, setSelectedThread] = useState<ThreadDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const [mailboxFilter, setMailboxFilter] = useState("");
  const [search, setSearch] = useState("");
  const [archivedFilter, setArchivedFilter] = useState<"false" | "true">("false");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [replyFrom, setReplyFrom] = useState("");
  const [replyBody, setReplyBody] = useState("");
  const [sendingReply, setSendingReply] = useState(false);

  const fetchInbox = useCallback(async () => {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: "20",
      archived: archivedFilter,
    });
    if (mailboxFilter) params.set("mailbox", mailboxFilter);
    if (search.trim()) params.set("search", search.trim());
    if (unreadOnly) params.set("unread", "true");
    if (statusFilter) params.set("status", statusFilter);
    if (fromDate) params.set("fromDate", fromDate);
    if (toDate) params.set("toDate", toDate);

    const res = await fetch(withBasePath(`/api/admin/inbox?${params.toString()}`));
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.message || "Unable to load inbox.");
      setLoading(false);
      return;
    }
    setErrorMsg(null);
    setThreads(data.threads || []);
    setAccounts(data.accounts || []);
    setAllMailboxes(data.allMailboxes || []);
    setTotalPages(data.pagination?.totalPages || 1);
    if (data.accounts?.length && !replyFrom) {
      setReplyFrom(data.accounts[0].address);
    }
    setLoading(false);
  }, [
    page,
    archivedFilter,
    mailboxFilter,
    search,
    unreadOnly,
    statusFilter,
    fromDate,
    toDate,
    replyFrom,
  ]);

  const loadThreads = useCallback(async () => {
    setLoading(true);
    try {
      await fetchInbox();
    } catch {
      setErrorMsg("Network error while loading inbox.");
      setLoading(false);
    }
  }, [fetchInbox]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      page: String(page),
      pageSize: "20",
      archived: archivedFilter,
    });
    if (mailboxFilter) params.set("mailbox", mailboxFilter);
    if (search.trim()) params.set("search", search.trim());
    if (unreadOnly) params.set("unread", "true");
    if (statusFilter) params.set("status", statusFilter);
    if (fromDate) params.set("fromDate", fromDate);
    if (toDate) params.set("toDate", toDate);

    fetch(withBasePath(`/api/admin/inbox?${params.toString()}`))
      .then(async (res) => {
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setErrorMsg(data.message || "Unable to load inbox.");
          setLoading(false);
          return;
        }
        setErrorMsg(null);
        setThreads(data.threads || []);
        setAccounts(data.accounts || []);
        setAllMailboxes(data.allMailboxes || []);
        setTotalPages(data.pagination?.totalPages || 1);
        if (data.accounts?.length && !replyFrom) {
          setReplyFrom(data.accounts[0].address);
        }
        setLoading(false);
      })
      .catch(() => {
        if (active) {
          setErrorMsg("Network error while loading inbox.");
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [
    page,
    archivedFilter,
    mailboxFilter,
    search,
    unreadOnly,
    statusFilter,
    fromDate,
    toDate,
    replyFrom,
  ]);

  const openThread = async (threadId: string) => {
    setFeedbackMsg(null);
    const res = await fetch(withBasePath(`/api/admin/inbox/${threadId}`));
    const data = await res.json();
    if (res.ok && data.thread) {
      setSelectedThread(data.thread);
      setThreads((prev) =>
        prev.map((t) => (t.id === threadId ? { ...t, isRead: true } : t))
      );
      const matchingAccount = accounts.find(
        (a) => a.address === data.thread.mailboxAddress
      );
      if (matchingAccount) {
        setReplyFrom(matchingAccount.address);
      }
    }
  };

  const handleToggleThreadFlag = async (
    threadId: string,
    patch: { isRead?: boolean; isArchived?: boolean }
  ) => {
    const res = await fetch(withBasePath(`/api/admin/inbox/${threadId}`), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      loadThreads();
      if (selectedThread?.id === threadId) {
        setSelectedThread((prev) => (prev ? { ...prev, ...patch } : null));
      }
    }
  };

  const handleDownloadAttachment = async (attachmentId: string) => {
    const res = await fetch(withBasePath(`/api/admin/inbox/attachments/${attachmentId}`));
    const data = await res.json();
    if (res.ok && data.url) {
      window.open(data.url, "_blank", "noopener,noreferrer");
    } else {
      setFeedbackMsg(data.message || "Unable to download attachment.");
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedThread || !replyFrom || !replyBody.trim()) return;
    setSendingReply(true);
    setFeedbackMsg(null);
    try {
      const res = await fetch(withBasePath(`/api/admin/inbox/${selectedThread.id}/reply`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromAddress: replyFrom,
          textBody: replyBody.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedbackMsg(data.message || "Failed to send reply.");
        return;
      }
      setReplyBody("");
      setFeedbackMsg("Reply dispatched and recorded.");
      await openThread(selectedThread.id);
      loadThreads();
    } finally {
      setSendingReply(false);
    }
  };

  const canSend =
    admin.roleName === "SUPER_ADMIN" ||
    admin.permissions.includes("inbox:send");

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Admin Portal
            </Link>
            <span>/</span>
            <span>OSN Email Inbox</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            OSN Official Email Management
          </h1>
          <p className="text-sm text-slate-600">
            Signed in as {admin.fullName} ({admin.roleName})
          </p>
        </div>
        <Button variant="secondary" onClick={loadThreads}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>

      {errorMsg && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {errorMsg}
        </div>
      )}
      {feedbackMsg && (
        <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
          {feedbackMsg}
        </div>
      )}

      {/* Filters */}
      <div className="mb-6 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search sender, recipient, or subject..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={mailboxFilter}
          onChange={(e) => {
            setPage(1);
            setMailboxFilter(e.target.value);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All OSN Mailboxes</option>
          {allMailboxes.map((addr) => (
            <option key={addr} value={addr}>
              {addr}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="RECEIVED">Received</option>
          <option value="SENT">Sent</option>
          <option value="DELIVERED">Delivered</option>
          <option value="BOUNCED">Bounced</option>
          <option value="COMPLAINED">Complained</option>
          <option value="FAILED">Failed</option>
        </select>
        <input
          type="date"
          value={fromDate}
          onChange={(e) => {
            setPage(1);
            setFromDate(e.target.value);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          aria-label="From date"
        />
        <input
          type="date"
          value={toDate}
          onChange={(e) => {
            setPage(1);
            setToDate(e.target.value);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          aria-label="To date"
        />
        <div className="flex items-center gap-2">
          <select
            value={archivedFilter}
            onChange={(e) => {
              setPage(1);
              setArchivedFilter(e.target.value as "false" | "true");
            }}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="false">Inbox</option>
            <option value="true">Archived</option>
          </select>
          <label className="flex items-center gap-1 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(e) => {
                setPage(1);
                setUnreadOnly(e.target.checked);
              }}
            />
            Unread
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Thread list */}
        <div className="rounded-xl border border-slate-200 bg-white lg:col-span-5">
          <div className="border-b border-slate-200 px-4 py-3 text-sm font-semibold text-slate-800">
            Conversations ({threads.length})
          </div>
          {loading ? (
            <div className="p-6 text-center text-sm text-slate-500">
              Loading conversations...
            </div>
          ) : threads.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              <Inbox className="mx-auto mb-2 h-8 w-8 text-slate-300" />
              No email conversations match your filters yet.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {threads.map((t) => {
                const latest = t.messages[0];
                const isSelected = selectedThread?.id === t.id;
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => openThread(t.id)}
                      className={`w-full px-4 py-3 text-left transition hover:bg-slate-50 ${
                        isSelected ? "bg-blue-50/70" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`truncate text-sm ${
                            t.isRead
                              ? "font-medium text-slate-700"
                              : "font-bold text-slate-900"
                          }`}
                        >
                          {t.participantName || t.participantEmail}
                        </span>
                        <span className="shrink-0 text-xs text-slate-500">
                          {new Date(t.lastMessageAt).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-sm text-slate-800">
                        {t.subject}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                        <Badge tone="neutral">{t.mailboxAddress}</Badge>
                        {!t.isRead && <Badge tone="navy">Unread</Badge>}
                        {latest && <Badge tone="neutral">{latest.status}</Badge>}
                        <span className="text-slate-400">
                          {t._count.messages} msg
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-2 text-xs text-slate-600">
            <Button
              variant="secondary"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Prev
            </Button>
            <span>
              Page {page} of {totalPages}
            </span>
            <Button
              variant="secondary"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>

        {/* Thread Detail & Reply */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
          {!selectedThread ? (
            <div className="flex h-64 flex-col items-center justify-center text-sm text-slate-500">
              <Mail className="mb-2 h-8 w-8 text-slate-300" />
              Select a conversation to inspect messages and reply.
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {selectedThread.subject}
                  </h2>
                  <p className="text-xs text-slate-600">
                    Mailbox: {selectedThread.mailboxAddress} • Participant:{" "}
                    {selectedThread.participantEmail}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    onClick={() =>
                      handleToggleThreadFlag(selectedThread.id, {
                        isRead: !selectedThread.isRead,
                      })
                    }
                  >
                    {selectedThread.isRead ? (
                      <>
                        <Mail className="mr-1.5 h-4 w-4" />
                        Mark Unread
                      </>
                    ) : (
                      <>
                        <MailOpen className="mr-1.5 h-4 w-4" />
                        Mark Read
                      </>
                    )}
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() =>
                      handleToggleThreadFlag(selectedThread.id, {
                        isArchived: !selectedThread.isArchived,
                      })
                    }
                  >
                    <Archive className="mr-1.5 h-4 w-4" />
                    {selectedThread.isArchived ? "Unarchive" : "Archive"}
                  </Button>
                </div>
              </div>

              <div className="space-y-4">
                {selectedThread.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-lg border p-4 ${
                      m.direction === "OUTBOUND"
                        ? "border-blue-200 bg-blue-50/40"
                        : "border-slate-200 bg-slate-50/60"
                    }`}
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                      <div>
                        <span className="font-semibold text-slate-900">
                          {m.fromName ? `${m.fromName} <${m.fromEmail}>` : m.fromEmail}
                        </span>
                        <span className="ml-2">
                          → {m.recipients.map((r) => r.address).join(", ")}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone="neutral">{m.direction}</Badge>
                        <Badge
                          tone={
                            m.status === "BOUNCED" ||
                            m.status === "COMPLAINED" ||
                            m.status === "FAILED"
                              ? "amber"
                              : "emerald"
                          }
                        >
                          {m.status}
                        </Badge>
                        <span>{new Date(m.createdAt).toLocaleString()}</span>
                      </div>
                    </div>

                    {m.sanitizedHtml ? (
                      <iframe
                        title={`Email message ${m.id}`}
                        sandbox=""
                        srcDoc={m.sanitizedHtml}
                        className="h-56 w-full rounded border border-slate-200 bg-white"
                      />
                    ) : (
                      <pre className="whitespace-pre-wrap font-sans text-sm text-slate-800">
                        {m.textBody || "(Empty message body)"}
                      </pre>
                    )}

                    {m.attachments.length > 0 && (
                      <div className="mt-3 space-y-1.5 border-t border-slate-200 pt-2">
                        <div className="text-xs font-semibold text-slate-700">
                          Attachments
                        </div>
                        {m.attachments.map((att) => (
                          <div
                            key={att.id}
                            className="flex items-center justify-between rounded border border-slate-200 bg-white px-3 py-1.5 text-xs"
                          >
                            <span>
                              {att.filename} ({Math.ceil(att.sizeBytes / 1024)} KB)
                            </span>
                            {att.isAllowed ? (
                              <button
                                type="button"
                                onClick={() => handleDownloadAttachment(att.id)}
                                className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline"
                              >
                                <Download className="h-3.5 w-3.5" />
                                Download
                              </button>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-amber-700">
                                <ShieldAlert className="h-3.5 w-3.5" />
                                Quarantined
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {canSend && accounts.length > 0 && (
                <form
                  onSubmit={handleSendReply}
                  className="space-y-3 border-t border-slate-200 pt-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-sm font-semibold text-slate-800">
                      Reply via Amazon SES
                    </label>
                    <select
                      value={replyFrom}
                      onChange={(e) => setReplyFrom(e.target.value)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    >
                      {accounts.map((acct) => (
                        <option key={acct.id} value={acct.address}>
                          {acct.displayName} &lt;{acct.address}&gt;
                        </option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    rows={4}
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                    placeholder="Write your reply..."
                    required
                    className="w-full rounded-lg border border-slate-300 p-3 text-sm"
                  />
                  <div className="flex justify-end">
                    <Button type="submit" disabled={sendingReply}>
                      <Send className="mr-2 h-4 w-4" />
                      {sendingReply ? "Sending..." : "Send Reply"}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
