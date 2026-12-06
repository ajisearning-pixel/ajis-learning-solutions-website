const EMAIL_RECIPIENT = "ajis.tuition@gmail.com";
const WHATSAPP_PHONE = "447882665968";
const MAX_WHATSAPP_URL_LENGTH = 7000;

class NotificationProviderError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "NotificationProviderError";
    this.status = status;
  }
}

function valueOrNotProvided(value) {
  return value === null || value === undefined || value === "" ? "Not provided" : String(value);
}

function submissionDate(createdAt) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC"
  }).format(new Date(createdAt));
}

function applicationSections(application) {
  return [
    {
      title: "TUITION INFORMATION",
      rows: [
        ["Select Learning program", application.programme],
        ["Other tuition details", application.programme === "Other" ? application.other_programme : "Not applicable"],
        ["Select Subject", application.subject],
        ["Child's Year group or Class", application.year_group]
      ]
    },
    {
      title: "APPLICANT INFORMATION",
      rows: [
        ["First Name", application.child_first_name],
        ["Last Name", application.child_last_name],
        ["Gender", application.gender],
        ["Address", application.child_address],
        ["Phone", application.child_phone],
        ["Email", application.child_email]
      ]
    },
    {
      title: "PARENT/GUARDIAN INFORMATION",
      rows: [
        ["Parent's name", application.guardian_name],
        ["Parent's phone number", application.guardian_phone],
        ["Parent's Email", application.guardian_email]
      ]
    },
    {
      title: "ADDITIONAL INFORMATION",
      rows: [
        ["Special Needs (physical, emotional or medical)", application.special_needs],
        ["I understand the information above", application.acknowledged ? "Yes" : "No"],
        ["Date of registration", application.registration_date]
      ]
    }
  ];
}

function applicationDetails(application) {
  return applicationSections(application)
    .map(({ title, rows }) => `${title}\n${rows.map(([label, value]) => `${label}: ${valueOrNotProvided(value)}`).join("\n")}`)
    .join("\n\n");
}

function plainText(application) {
  return [
    "AJIS LEARNING SOLUTIONS",
    "NEW TUITION REGISTRATION",
    `APPLICATION REFERENCE: ${application.reference}`,
    `SUBMISSION DATE: ${submissionDate(application.created_at)} UTC`,
    "",
    applicationDetails(application),
    "",
    "This registration was submitted through the AJIS website."
  ].join("\n");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function emailHtml(application) {
  const sections = applicationSections(application).map(({ title, rows }) => `
    <h2 style="margin:28px 0 10px;font-size:16px;color:#183b35">${escapeHtml(title)}</h2>
    <table role="presentation" style="width:100%;border-collapse:collapse">
      ${rows.map(([label, value]) => `<tr>
        <th align="left" style="width:38%;padding:9px 10px;border-bottom:1px solid #e6ece9;vertical-align:top;color:#52635e">${escapeHtml(label)}</th>
        <td style="padding:9px 10px;border-bottom:1px solid #e6ece9;white-space:pre-wrap;overflow-wrap:anywhere">${escapeHtml(valueOrNotProvided(value))}</td>
      </tr>`).join("")}
    </table>`).join("");

  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f4f7f5;font-family:Arial,Helvetica,sans-serif;color:#24312d;line-height:1.5">
    <main style="max-width:720px;margin:0 auto;padding:28px;background:#ffffff;border:1px solid #e1e9e5;border-radius:12px">
      <p style="margin:0;color:#52756a;font-size:13px;font-weight:bold;letter-spacing:.08em">AJIS LEARNING SOLUTIONS</p>
      <h1 style="margin:8px 0 20px;font-size:24px;color:#183b35">New tuition registration</h1>
      <table role="presentation" style="width:100%;border-collapse:collapse;background:#f7faf8">
        <tr><th align="left" style="padding:10px">Application reference</th><td style="padding:10px">${escapeHtml(application.reference)}</td></tr>
        <tr><th align="left" style="padding:10px">Submission date (UTC)</th><td style="padding:10px">${escapeHtml(submissionDate(application.created_at))}</td></tr>
      </table>
      ${sections}
      <p style="margin:28px 0 0;padding-top:16px;border-top:1px solid #e6ece9;color:#52635e">
        This registration was submitted through the AJIS website.
      </p>
    </main>
  </body>
</html>`;
}

function whatsappHandoff(application) {
  const message = [
    "AJIS LEARNING SOLUTIONS",
    "NEW TUITION REGISTRATION",
    "",
    `APPLICATION REFERENCE: ${application.reference}`,
    `SUBMISSION DATE: ${submissionDate(application.created_at)} UTC`,
    "",
    applicationDetails(application)
  ].join("\n");
  const url = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`;
  return {
    message,
    url: url.length <= MAX_WHATSAPP_URL_LENGTH ? url : null
  };
}

function createTuitionNotificationProviders(config, fetchImpl = fetch) {
  return {
    async sendEmail(application) {
      if (!config.resendApiKey || !config.notificationFromEmail) {
        throw new NotificationProviderError("failed", "Email provider is not configured.");
      }

      let response;
      try {
        response = await fetchImpl("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${config.resendApiKey}`,
            "Content-Type": "application/json",
            "Idempotency-Key": `ajis-tuition-${application.id}-email`
          },
          body: JSON.stringify({
            from: `AJIS Learning Solutions <${config.notificationFromEmail}>`,
            to: [EMAIL_RECIPIENT],
            subject: `New AJIS Tuition Application — ${application.reference}`,
            html: emailHtml(application),
            text: plainText(application)
          }),
          signal: AbortSignal.timeout(10000)
        });
      } catch {
        throw new NotificationProviderError("unknown", "Email provider request outcome is unknown.");
      }

      if (!response.ok) {
        const status = response.status >= 500 ? "unknown" : "failed";
        throw new NotificationProviderError(status, `Email provider returned HTTP ${response.status}.`);
      }

      let result;
      try {
        result = await response.json();
      } catch {
        throw new NotificationProviderError("unknown", "Email provider response could not be confirmed.");
      }
      if (typeof result.id !== "string" || !result.id) {
        throw new NotificationProviderError("unknown", "Email provider response did not include a message ID.");
      }
      return { providerMessageId: result.id };
    }
  };
}

module.exports = {
  EMAIL_RECIPIENT,
  WHATSAPP_PHONE,
  MAX_WHATSAPP_URL_LENGTH,
  NotificationProviderError,
  applicationSections,
  createTuitionNotificationProviders,
  emailHtml,
  plainText,
  submissionDate,
  whatsappHandoff
};
