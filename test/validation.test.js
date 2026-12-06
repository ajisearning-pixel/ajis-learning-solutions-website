const test = require("node:test");
const assert = require("node:assert/strict");
const {
  ValidationError,
  tuitionPayload,
  consultationPayload,
  blogPayload,
  testimonialPayload,
  contentPayload,
  mapBlog,
  mapTestimonial,
  mapEnquiry
} = require("../src/validation");

function validTuitionInput() {
  return {
    programme: "Online Tuition",
    subject: "Maths",
    childFirstName: "Ada",
    childLastName: "Learner",
    gender: "Female",
    yearGroup: "",
    address: "1 Learning Street",
    childPhone: "07123456789",
    childEmail: "ada@example.com",
    specialNeeds: "Extra time and a quiet learning space",
    guardianName: "Parent",
    guardianPhone: "0123456789",
    guardianEmail: "PARENT@example.com",
    registrationDate: "",
    acknowledged: true
  };
}

test("tuition payload keeps only validated applicant fields", () => {
  const result = tuitionPayload({
    ...validTuitionInput(),
    id: "forged-id",
    status: "closed",
    createdAt: "2000-01-01"
  });

  assert.equal(result.guardian_email, "parent@example.com");
  assert.equal(result.child_email, "ada@example.com");
  assert.equal(result.special_needs, "Extra time and a quiet learning space");
  assert.equal(result.year_group, null);
  assert.equal(result.registration_date, null);
  assert.equal(result.acknowledged, true);
  assert.equal("id" in result, false);
  assert.equal("status" in result, false);
  assert.equal("created_at" in result, false);
});

test("tuition validation enforces Google Form choices, required fields and conditional Other text", () => {
  assert.throws(() => tuitionPayload({ ...validTuitionInput(), acknowledged: false }), /understand/i);
  assert.throws(() => tuitionPayload({ ...validTuitionInput(), programme: "On-site" }), /learning program/i);
  assert.throws(() => tuitionPayload({ ...validTuitionInput(), subject: "A-Level English" }), /valid subject/i);
  assert.throws(() => tuitionPayload({ ...validTuitionInput(), gender: "Other" }), /valid gender/i);
  assert.throws(() => tuitionPayload({ ...validTuitionInput(), address: "" }), /Address is required/i);
  assert.throws(() => tuitionPayload({ ...validTuitionInput(), registrationDate: "2026-02-31" }), /valid date/i);
  assert.throws(() => tuitionPayload({ ...validTuitionInput(), programme: "Other", otherProgramme: "" }), /other tuition option/i);

  const otherProgramme = tuitionPayload({
    ...validTuitionInput(),
    programme: "Other",
    otherProgramme: "  Reading support  "
  });
  assert.equal(otherProgramme.other_programme, "Reading support");
});

test("consultation payload validates email and omits server-controlled fields", () => {
  assert.throws(
    () => consultationPayload({ name: "A", email: "not-an-email", message: "Help", status: "closed" }),
    /valid email/
  );
  const result = consultationPayload({
    name: " AJIS Client ",
    email: "client@example.com",
    organisation: "",
    message: "Support needed",
    id: "forged"
  });
  assert.deepEqual(result, {
    name: "AJIS Client",
    email: "client@example.com",
    organisation: null,
    message: "Support needed"
  });
});

test("blog updates change only explicitly submitted editable fields", () => {
  assert.deepEqual(blogPayload({
    published: true,
    id: "forged",
    createdAt: "2000-01-01",
    updated_at: "2000-01-01"
  }), { published: true });

  assert.throws(() => blogPayload({ id: "forged" }), ValidationError);
  assert.throws(() => blogPayload({ title: "Bad date", publicationDate: "2026-02-31" }, { creating: true }), ValidationError);
});

test("testimonial payload rejects metadata injection and empty new entries", () => {
  assert.deepEqual(testimonialPayload({ published: true, id: "forged" }), { published: true });
  assert.throws(() => testimonialPayload({ id: "forged" }, { creating: true }), ValidationError);
});

test("homepage content accepts the existing same-origin image path", () => {
  assert.deepEqual(contentPayload({
    homeIntro: "A short introduction",
    homeImage: "/assets/images/website-updates/classroom.jpg",
    updatedAt: "forged"
  }), {
    homeIntro: "A short introduction",
    homeImage: "/assets/images/website-updates/classroom.jpg"
  });
  assert.throws(() => contentPayload({ homeIntro: "Text", homeImage: "//example.com/image.jpg" }), ValidationError);
});

test("database rows map to the existing public and admin API shapes", () => {
  assert.deepEqual(mapBlog({
    id: "blog-id",
    title: "Title",
    category: null,
    publication_date: null,
    description: null,
    body: null,
    image: null,
    video_url: null,
    caption: null,
    published: true,
    archived: false,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z"
  }), {
    id: "blog-id",
    title: "Title",
    category: null,
    publicationDate: null,
    description: null,
    body: null,
    image: null,
    videoUrl: null,
    caption: null,
    published: true,
    archived: false,
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z"
  });

  assert.equal(mapTestimonial({ id: "testimonial-id", video_url: "https://example.com/video.mp4" }).videoUrl, "https://example.com/video.mp4");
  assert.deepEqual(mapEnquiry({
    reference: "CO-REFERENCE",
    created_at: "2026-12-01T00:00:00Z",
    status: "new",
    name: "Client",
    email: "client@example.com",
    organisation: null,
    message: "Enquiry"
  }, "consultation"), {
    id: "CO-REFERENCE",
    type: "consultation",
    receivedAt: "2026-12-01T00:00:00Z",
    status: "new",
    name: "Client",
    email: "client@example.com",
    organisation: null,
    message: "Enquiry"
  });
});
