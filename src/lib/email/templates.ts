export type NotificationTemplateKey =
  | "APPLICATION_SUBMITTED"
  | "STATUS_UPDATED"
  | "SELECTED_PHYSICAL"
  | "SELECTED_ONLINE"
  | "PROGRAMME_ANNOUNCEMENT"
  | "ADMIN_NEW_APPLICATION_ALERT";

export interface RenderedEmail {
  subject: string;
  textBody: string;
  htmlBody: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Renders programme transactional email templates (HTML + plain-text).
 */
export function renderNotificationTemplate(
  key: NotificationTemplateKey,
  vars: {
    applicantName?: string;
    referenceNumber?: string;
    statusLabel?: string;
    title?: string;
    message?: string;
    wardName?: string;
  }
): RenderedEmail {
  const name = escapeHtml(vars.applicantName || "Participant");
  const ref = escapeHtml(vars.referenceNumber || "");

  switch (key) {
    case "APPLICATION_SUBMITTED":
      return {
        subject: `Application Received (${vars.referenceNumber ?? "OSN 2026"}) — OSN Future Ready Programme 2026`,
        textBody: `Dear ${vars.applicantName || "Applicant"},\n\nYour application for OSN Future Ready Programme 2026 (Urlabari Municipality) has been received.\nReference Number: ${vars.referenceNumber ?? ""}\n\nYou can check your application status anytime at https://openskillnepal.com/osn-training-urlabari/application-status using your Reference Number and Registered Mobile Number.\n\nOpen Skill Nepal Pvt. Ltd.`,
        htmlBody: `<p>Dear ${name},</p><p>Your application for <strong>OSN Future Ready Programme 2026</strong> (Urlabari Municipality) has been received.</p><p><strong>Reference Number:</strong> <code>${ref}</code></p><p>Track your status anytime at <a href="https://openskillnepal.com/osn-training-urlabari/application-status">openskillnepal.com/osn-training-urlabari/application-status</a>.</p><p>Open Skill Nepal Pvt. Ltd.</p>`,
      };

    case "STATUS_UPDATED":
      return {
        subject: `Application Status Update (${vars.referenceNumber ?? ""}) — OSN Future Ready Programme 2026`,
        textBody: `Dear ${vars.applicantName || "Applicant"},\n\nYour application (${vars.referenceNumber ?? ""}) status has been updated to: ${vars.statusLabel ?? "Updated"}.\n\nVisit https://openskillnepal.com/osn-training-urlabari/application-status for details.\n\nOpen Skill Nepal Pvt. Ltd.`,
        htmlBody: `<p>Dear ${name},</p><p>Your application (<code>${ref}</code>) status has been updated to: <strong>${escapeHtml(vars.statusLabel || "Updated")}</strong>.</p><p>Visit <a href="https://openskillnepal.com/osn-training-urlabari/application-status">openskillnepal.com/osn-training-urlabari/application-status</a> for details.</p><p>Open Skill Nepal Pvt. Ltd.</p>`,
      };

    case "SELECTED_PHYSICAL":
      return {
        subject: `Selected for Physical Training (${vars.referenceNumber ?? ""}) — OSN Future Ready Programme 2026`,
        textBody: `Dear ${vars.applicantName || "Applicant"},\n\nCongratulations! You have been selected for the Physical Training Cohort of OSN Future Ready Programme 2026 in Urlabari Municipality.\nReference Number: ${vars.referenceNumber ?? ""}\n\nIndividual laptops/devices are not required during the two-day physical training. Further schedule and venue instructions will be shared by Open Skill Nepal.\n\nOpen Skill Nepal Pvt. Ltd.`,
        htmlBody: `<p>Dear ${name},</p><p>Congratulations! You have been selected for the <strong>Physical Training Cohort</strong> of OSN Future Ready Programme 2026 in Urlabari Municipality.</p><p><strong>Reference Number:</strong> <code>${ref}</code></p><p>Individual laptops or devices are not required during the two-day physical sessions. Schedule and venue details will be shared via official announcements.</p><p>Open Skill Nepal Pvt. Ltd.</p>`,
      };

    case "SELECTED_ONLINE":
      return {
        subject: `Assigned to Online Training Pathway (${vars.referenceNumber ?? ""}) — OSN Future Ready Programme 2026`,
        textBody: `Dear ${vars.applicantName || "Applicant"},\n\nYou have been assigned to the OSN Online Training Pathway for OSN Future Ready Programme 2026.\nReference Number: ${vars.referenceNumber ?? ""}\n\nJoining instructions will be shared by Open Skill Nepal prior to the online cohort launch.\n\nOpen Skill Nepal Pvt. Ltd.`,
        htmlBody: `<p>Dear ${name},</p><p>You have been assigned to the <strong>OSN Online Training Pathway</strong> for OSN Future Ready Programme 2026.</p><p><strong>Reference Number:</strong> <code>${ref}</code></p><p>Joining instructions will be shared by Open Skill Nepal prior to the online cohort launch.</p><p>Open Skill Nepal Pvt. Ltd.</p>`,
      };

    case "PROGRAMME_ANNOUNCEMENT":
      return {
        subject: `${vars.title || "Programme Announcement"} — OSN Future Ready Programme 2026`,
        textBody: `Dear ${vars.applicantName || "Participant"},\n\n${vars.message || ""}\n\nOpen Skill Nepal Pvt. Ltd.`,
        htmlBody: `<p>Dear ${name},</p><p>${escapeHtml(vars.message || "").replace(/\n/g, "<br/>")}</p><p>Open Skill Nepal Pvt. Ltd.</p>`,
      };

    case "ADMIN_NEW_APPLICATION_ALERT":
      return {
        subject: `New Application Submitted (${vars.referenceNumber ?? ""}) — OSN Future Ready 2026`,
        textBody: `A new application has been submitted.\n\nApplicant: ${vars.applicantName || "Applicant"}\nReference: ${vars.referenceNumber ?? ""}\nWard: ${vars.wardName || "N/A"}\n\nReview in the Admin Portal: https://openskillnepal.com/osn-training-urlabari/admin`,
        htmlBody: `<p>A new application has been submitted to <strong>OSN Future Ready Programme 2026</strong>.</p><ul><li><strong>Applicant:</strong> ${name}</li><li><strong>Reference:</strong> <code>${ref}</code></li><li><strong>Ward:</strong> ${escapeHtml(vars.wardName || "N/A")}</li></ul><p><a href="https://openskillnepal.com/osn-training-urlabari/admin">Open Admin Portal</a></p>`,
      };
  }
}
