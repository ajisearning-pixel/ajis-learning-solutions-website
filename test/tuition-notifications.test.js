const test = require("node:test");
const assert = require("node:assert/strict");
const {
  EMAIL_RECIPIENT,
  WHATSAPP_PHONE,
  NotificationProviderError,
  createTuitionNotificationProviders,
  emailHtml,
  plainText,
  whatsappHandoff
} = require("../src/tuition-notifications");

const application = {
  id: "application-id",
  reference: "TU-ABC123",
  created_at: "2026-12-02T18:30:00.000Z",
  programme: "Other",
  other_programme: "One-to-one reading support",
  subject: "Maths /English",
  child_first_name: "Ada <script>",
  child_last_name: "Learner",
  gender: "Prefer not to say",
  year_group: "Year 6",
  child_address: "1 Learning Street",
  child_phone: "07123456789",
  child_email: "ada@example.com",
  special_needs: "Extra time and a quiet learning space",
  guardian_name: "Parent",
  guardian_phone: "0123456789",
  guardian_email: "parent@example.com",
  registration_date: null,
  acknowledged: true
};

test("email contains every Google Form answer and safely escapes submitted text", () => {
  const html = emailHtml(application);
  const text = plainText(application);

  assert.match(html, /New tuition registration/);
  assert.match(html, /TU-ABC123/);
  assert.match(html, /2 Dec 2026/);
  assert.match(html, /Ada &lt;script&gt;/);
  assert.doesNotMatch(html, /<script>/);
  for (const answer of [
    "Other",
    "One-to-one reading support",
    "Maths /English",
    "Year 6",
    "Prefer not to say",
    "1 Learning Street",
    "07123456789",
    "ada@example.com",
    "Extra time and a quiet learning space",
    "Parent",
    "parent@example.com",
    "I understand the information above",
    "Date of registration"
  ]) {
    assert.ok(html.includes(answer) || text.includes(answer), `missing submitted answer: ${answer}`);
  }
  assert.match(text, /SUBMISSION DATE: 2 Dec 2026, 18:30 UTC/);
  assert.match(text, /Date of registration: Not provided/);
});

test("WhatsApp handoff URL contains the complete encoded message and correct recipient", () => {
  const handoff = whatsappHandoff(application);
  const url = new URL(handoff.url);
  const decodedMessage = url.searchParams.get("text");

  assert.equal(url.hostname, "wa.me");
  assert.equal(url.pathname, `/${WHATSAPP_PHONE}`);
  assert.equal(decodedMessage, handoff.message);
  assert.match(decodedMessage, /AJIS LEARNING SOLUTIONS\nNEW TUITION REGISTRATION/);
  assert.match(decodedMessage, /APPLICATION REFERENCE: TU-ABC123/);
  assert.match(decodedMessage, /SUBMISSION DATE: 2 Dec 2026, 18:30 UTC/);
  assert.match(decodedMessage, /Other tuition details: One-to-one reading support/);
  assert.match(decodedMessage, /Special Needs \(physical, emotional or medical\): Extra time and a quiet learning space/);
  assert.match(decodedMessage, /Parent's Email: parent@example.com/);
  assert.match(decodedMessage, /Date of registration: Not provided/);
  assert.equal(WHATSAPP_PHONE, "447882665968");
});

test("oversized WhatsApp handoffs preserve the full message for copy and paste", () => {
  const handoff = whatsappHandoff({
    ...application,
    special_needs: "Learning support ".repeat(600)
  });

  assert.equal(handoff.url, null);
  assert.match(handoff.message, /Learning support Learning support/);
  assert.match(handoff.message, /Parent's Email: parent@example.com/);
});

test("email provider uses the configured Resend sender and stable idempotency key", async () => {
  let request;
  const providers = createTuitionNotificationProviders({
    resendApiKey: "test-resend-key",
    notificationFromEmail: "notifications@example.com"
  }, async (url, options) => {
    request = { url, options };
    return { ok: true, async json() { return { id: "resend-message-id" }; } };
  });

  const result = await providers.sendEmail(application);
  const body = JSON.parse(request.options.body);
  assert.equal(result.providerMessageId, "resend-message-id");
  assert.equal(request.url, "https://api.resend.com/emails");
  assert.equal(request.options.headers.Authorization, "Bearer test-resend-key");
  assert.equal(request.options.headers["Idempotency-Key"], "ajis-tuition-application-id-email");
  assert.deepEqual(body.to, [EMAIL_RECIPIENT]);
  assert.equal(body.subject, "New AJIS Tuition Application — TU-ABC123");
  assert.match(body.html, /APPLICANT INFORMATION/);
});

test("provider failures expose safe status without provider response content", async () => {
  const providers = createTuitionNotificationProviders({
    resendApiKey: "test-key",
    notificationFromEmail: "notifications@example.com"
  }, async () => ({
    ok: false,
    status: 400,
    async text() { return "private provider response"; }
  }));

  await assert.rejects(
    providers.sendEmail(application),
    (error) => error instanceof NotificationProviderError &&
      error.status === "failed" &&
      error.message === "Email provider returned HTTP 400." &&
      !error.message.includes("private")
  );
});
