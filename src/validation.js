class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "ValidationError";
    this.status = 400;
  }
}

function objectBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ValidationError("A JSON object is required.");
  }
  return body;
}

function text(value, field, { required = false, max = 5000 } = {}) {
  if (value === undefined || value === null || value === "") {
    if (required) throw new ValidationError(`${field} is required.`);
    return null;
  }
  if (typeof value !== "string") throw new ValidationError(`${field} must be text.`);
  const trimmed = value.trim();
  if (required && !trimmed) throw new ValidationError(`${field} is required.`);
  if (trimmed.length > max) throw new ValidationError(`${field} must be ${max} characters or fewer.`);
  return trimmed || null;
}

function email(value, field) {
  const result = text(value, field, { required: true, max: 254 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result)) {
    throw new ValidationError(`${field} must be a valid email address.`);
  }
  return result.toLowerCase();
}

function optionalUrl(value, field) {
  const result = text(value, field, { max: 2048 });
  if (result === null) return null;
  if (result.startsWith("/") && !result.startsWith("//")) return result;
  let parsed;
  try {
    parsed = new URL(result);
  } catch {
    throw new ValidationError(`${field} must be a valid URL.`);
  }
  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new ValidationError(`${field} must use HTTP or HTTPS.`);
  }
  return parsed.toString();
}

function boolean(value, field, defaultValue = false) {
  if (value === undefined) return defaultValue;
  if (typeof value !== "boolean") throw new ValidationError(`${field} must be true or false.`);
  return value;
}

function optionalDate(value, field) {
  const result = text(value, field, { max: 10 });
  if (result === null) return null;
  const parsed = new Date(`${result}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(result) || Number.isNaN(parsed.valueOf()) ||
      parsed.toISOString().slice(0, 10) !== result) {
    throw new ValidationError(`${field} must be a valid date.`);
  }
  return result;
}

function pickOptionalText(source, fields) {
  return Object.fromEntries(fields.map(([input, column, max]) => [column, text(source[input], input, { max })]));
}

function tuitionPayload(body) {
  const source = objectBody(body);
  const programme = text(source.programme, "Select Learning program", { required: true, max: 120 });
  if (!["Online Tuition", "Face 2 Face Tuition", "Special Needs Tuition", "Other"].includes(programme)) {
    throw new ValidationError("Select a valid learning program.");
  }
  const subject = text(source.subject, "Select Subject", { required: true, max: 160 });
  if (!["English", "Maths /English", "Maths", "GCSE English/Literature", "SATs Prep", "Grammar School Prep"].includes(subject)) {
    throw new ValidationError("Select a valid subject.");
  }
  const gender = text(source.gender, "Gender", { required: true, max: 40 });
  if (!["Female", "Male", "Prefer not to say"].includes(gender)) {
    throw new ValidationError("Select a valid gender response.");
  }

  const otherProgramme = text(source.otherProgramme, "Other tuition details", { max: 300 });
  if (programme === "Other" && !otherProgramme) {
    throw new ValidationError("Please enter the other tuition option.");
  }

  const payload = {
    programme,
    other_programme: otherProgramme,
    subject,
    year_group: text(source.yearGroup, "Child's Year group or Class", { max: 80 }),
    child_first_name: text(source.childFirstName, "First Name", { required: true, max: 120 }),
    child_last_name: text(source.childLastName, "Last Name", { required: true, max: 120 }),
    gender,
    child_address: text(source.address, "Address", { required: true, max: 1000 }),
    child_phone: text(source.childPhone, "Phone", { required: true, max: 80 }),
    child_email: email(source.childEmail, "Email"),
    special_needs: text(source.specialNeeds, "Special Needs (physical, emotional or medical)", { required: true, max: 2000 }),
    guardian_name: text(source.guardianName, "Parent's name", { required: true, max: 160 }),
    guardian_phone: text(source.guardianPhone, "Parent's phone number", { required: true, max: 80 }),
    registration_date: optionalDate(source.registrationDate, "Date of registration"),
    acknowledged: source.acknowledged === true
  };
  if (!payload.acknowledged) throw new ValidationError("Please confirm that you understand the registration information.");
  payload.guardian_email = email(source.guardianEmail, "guardianEmail");
  return payload;
}

function consultationPayload(body) {
  const source = objectBody(body);
  return {
    name: text(source.name, "name", { required: true, max: 160 }),
    email: email(source.email, "email"),
    organisation: text(source.organisation, "organisation", { max: 200 }),
    message: text(source.message, "message", { required: true, max: 10000 })
  };
}

function blogPayload(body, { creating = false } = {}) {
  const source = objectBody(body);
  const fields = [
    ["title", "title", 240],
    ["category", "category", 120],
    ["publicationDate", "publication_date"],
    ["description", "description", 5000],
    ["body", "body", 50000],
    ["image", "image"],
    ["videoUrl", "video_url"],
    ["caption", "caption", 1000]
  ];
  const payload = {};
  for (const [input, column, max] of fields) {
    if (!creating && !Object.hasOwn(source, input)) continue;
    if (input === "publicationDate") payload[column] = optionalDate(source[input], input);
    else if (input === "image" || input === "videoUrl") payload[column] = optionalUrl(source[input], input);
    else payload[column] = text(source[input], input, { required: input === "title" && creating, max });
  }
  if (creating || Object.hasOwn(source, "published")) {
    payload.published = boolean(source.published, "published", false);
  }
  if (creating || Object.hasOwn(source, "archived")) {
    payload.archived = boolean(source.archived, "archived", false);
  }
  if (Object.keys(payload).length === 0) throw new ValidationError("At least one editable field is required.");
  return payload;
}

function testimonialPayload(body, { creating = false } = {}) {
  const source = objectBody(body);
  const fields = [
    ["name", "name", 160],
    ["service", "service", 160],
    ["review", "review", 10000],
    ["image", "image"],
    ["videoUrl", "video_url"],
    ["caption", "caption", 1000]
  ];
  const payload = {};
  for (const [input, column, max] of fields) {
    if (!creating && !Object.hasOwn(source, input)) continue;
    if (input === "image" || input === "videoUrl") payload[column] = optionalUrl(source[input], input);
    else payload[column] = text(source[input], input, { max });
  }
  if (creating || Object.hasOwn(source, "published")) {
    payload.published = boolean(source.published, "published", false);
  }
  if (creating || Object.hasOwn(source, "name")) {
    if (creating && !payload.name && !payload.review && !payload.image && !payload.video_url) {
      throw new ValidationError("A testimonial needs a name, review, image, or video.");
    }
  }
  if (Object.keys(payload).length === 0) throw new ValidationError("At least one editable field is required.");
  return payload;
}

function contentPayload(body) {
  const source = objectBody(body);
  const homeIntro = text(source.homeIntro, "homeIntro", { required: true, max: 2000 });
  const homeImage = optionalUrl(source.homeImage, "homeImage");
  if (!homeImage) throw new ValidationError("homeImage is required.");
  return { homeIntro, homeImage };
}

function mapBlog(row) {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    publicationDate: row.publication_date,
    description: row.description,
    body: row.body,
    image: row.image,
    videoUrl: row.video_url,
    caption: row.caption,
    published: row.published,
    archived: row.archived,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapTestimonial(row) {
  return {
    id: row.id,
    name: row.name,
    service: row.service,
    review: row.review,
    image: row.image,
    videoUrl: row.video_url,
    caption: row.caption,
    published: row.published,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapEnquiry(row, type) {
  const common = { id: row.reference, type, receivedAt: row.created_at, status: row.status };
  if (type === "tuition") {
    return {
      ...common,
      programme: row.programme,
      otherProgramme: row.other_programme,
      subject: row.subject,
      childFirstName: row.child_first_name,
      childLastName: row.child_last_name,
      gender: row.gender,
      yearGroup: row.year_group,
      address: row.child_address,
      childPhone: row.child_phone,
      childEmail: row.child_email,
      specialNeeds: row.special_needs,
      guardianName: row.guardian_name,
      guardianPhone: row.guardian_phone,
      guardianEmail: row.guardian_email,
      registrationDate: row.registration_date,
      acknowledged: row.acknowledged
    };
  }
  return {
    ...common,
    name: row.name,
    email: row.email,
    organisation: row.organisation,
    message: row.message
  };
}

module.exports = {
  ValidationError,
  objectBody,
  email,
  tuitionPayload,
  consultationPayload,
  blogPayload,
  testimonialPayload,
  contentPayload,
  mapBlog,
  mapTestimonial,
  mapEnquiry
};
