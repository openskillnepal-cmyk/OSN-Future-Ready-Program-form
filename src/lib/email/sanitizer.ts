import sanitizeHtml from "sanitize-html";

const ALLOWED_ATTACHMENT_MIME_TYPES = new Set([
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

const BLOCKED_EXTENSIONS = new Set([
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

export const MAX_ATTACHMENT_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

/**
 * Sanitizes incoming or rendered HTML email bodies to prevent XSS and script execution.
 */
export function sanitizeEmailHtml(rawHtml: string): string {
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
    allowedAttributes: {
      a: ["href", "title", "target", "rel"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", {
        target: "_blank",
        rel: "noopener noreferrer nofollow",
      }),
    },
    disallowedTagsMode: "discard",
  });
}

/**
 * Validates attachment filename, MIME type, and byte size against safe allowlists.
 */
export function validateAttachmentSafety(params: {
  filename: string;
  contentType: string;
  sizeBytes: number;
}): { isAllowed: boolean; quarantineReason?: string } {
  const cleanName = params.filename.trim().toLowerCase();
  const extIdx = cleanName.lastIndexOf(".");
  const ext = extIdx >= 0 ? cleanName.slice(extIdx) : "";

  if (ext && BLOCKED_EXTENSIONS.has(ext)) {
    return {
      isAllowed: false,
      quarantineReason: `Blocked potentially unsafe file extension: ${ext}`,
    };
  }

  if (params.sizeBytes <= 0 || params.sizeBytes > MAX_ATTACHMENT_SIZE_BYTES) {
    return {
      isAllowed: false,
      quarantineReason: `Attachment size (${params.sizeBytes} bytes) exceeds 10 MB limit`,
    };
  }

  const normalizedMime =
    params.contentType.split(";")[0]?.trim().toLowerCase() ?? "";
  if (!ALLOWED_ATTACHMENT_MIME_TYPES.has(normalizedMime)) {
    return {
      isAllowed: false,
      quarantineReason: `Unsupported attachment MIME type: ${normalizedMime}`,
    };
  }

  return { isAllowed: true };
}

/**
 * Normalizes email subjects for thread grouping by stripping Re:/Fwd: prefixes.
 */
export function normalizeEmailSubject(subject: string): string {
  return subject
    .replace(/^(?:(?:re|fw|fwd)\s*:\s*)+/i, "")
    .trim()
    .toLowerCase();
}
