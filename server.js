const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const rateLimit = require("express-rate-limit").rateLimit;
const path = require("node:path");
const { randomUUID, timingSafeEqual } = require("node:crypto");
const { loadConfig } = require("./src/config");
const { createSupabaseClients } = require("./src/supabase");
const { SupabaseSessionStore } = require("./src/supabase-session-store");
const { SupabaseRateLimitStore } = require("./src/supabase-rate-limit-store");
const {
  createTuitionNotificationProviders,
  NotificationProviderError,
  whatsappHandoff
} = require("./src/tuition-notifications");
const {
  ValidationError,
  objectBody,
  tuitionPayload,
  consultationPayload,
  blogPayload,
  testimonialPayload,
  contentPayload,
  mapBlog,
  mapTestimonial,
  mapEnquiry
} = require("./src/validation");

const publicDir = path.join(__dirname, "public");
const DEFAULT_CONTENT = {
  homeIntro: "AJIS Learning Solutions works with learners, families, educators, schools, organisations and communities to shape purposeful, inclusive learning experiences.",
  homeImage: "/assets/images/website-updates/classroom.jpg"
};
const MEDIA_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
  "video/mp4",
  "video/webm",
  "video/quicktime"
]);

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function assertDatabaseResult(result) {
  if (result.error) {
    const error = new HttpError(503, "The service is temporarily unavailable. Please try again later.");
    error.databaseCode = result.error.code;
    throw error;
  }
  return result.data;
}

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function verifySetupToken(submitted, expected) {
  if (typeof submitted !== "string") return false;
  const submittedBuffer = Buffer.from(submitted);
  const expectedBuffer = Buffer.from(expected);
  return submittedBuffer.length === expectedBuffer.length && timingSafeEqual(submittedBuffer, expectedBuffer);
}

function mapContent(row) {
  if (!row) return DEFAULT_CONTENT;
  return { homeIntro: row.home_intro, homeImage: row.home_image };
}

function validSubmissionKey(value) {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function createApp(options = {}) {
  const config = options.config || loadConfig();
  const clients = options.clients || createSupabaseClients(config);
  const serviceClient = clients.serviceClient;
  const publicClient = clients.publicClient;
  const notificationProviders = options.notificationProviders || createTuitionNotificationProviders(config);
  const sessionStore = options.sessionStore || new SupabaseSessionStore(serviceClient);
  const app = express();

  app.disable("x-powered-by");
  if (config.production) app.set("trust proxy", 1);
  app.use((req, res, next) => {
    res.set({
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "X-Frame-Options": "DENY",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=()"
    });
    next();
  });
  app.use(express.json({ limit: "128kb", strict: true }));
  app.use(session({
    name: "ajis.sid",
    store: sessionStore,
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    proxy: config.production,
    cookie: {
      httpOnly: true,
      sameSite: "strict",
      secure: config.production,
      maxAge: 8 * 60 * 60 * 1000
    }
  }));

  const createLimiter = ({ namespace, windowMs, limit, message }) => rateLimit({
    windowMs,
    limit,
    store: new SupabaseRateLimitStore(serviceClient, {
      namespace,
      windowMs,
      secret: config.sessionSecret
    }),
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: message }
  });
  const setupLimiter = createLimiter({
    namespace: "admin-setup",
    windowMs: 15 * 60 * 1000,
    limit: 5,
    message: "Too many setup attempts. Please try again later."
  });
  const loginLimiter = createLimiter({
    namespace: "admin-login",
    windowMs: 15 * 60 * 1000,
    limit: 10,
    message: "Too many login attempts. Please try again later."
  });
  const formLimiter = createLimiter({
    namespace: "public-enquiry",
    windowMs: 60 * 60 * 1000,
    limit: 10,
    message: "Too many requests. Please try again later."
  });
  const uploadLimiter = createLimiter({
    namespace: "editorial-upload",
    windowMs: 60 * 60 * 1000,
    limit: 20,
    message: "Too many uploads. Please try again later."
  });

  const memoryUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 25 * 1024 * 1024, files: 1, fields: 0 },
    fileFilter: (_req, file, callback) => {
      if (file.mimetype.startsWith("image/") || file.mimetype.startsWith("video/")) callback(null, true);
      else callback(new HttpError(400, "Only image and video files are allowed."));
    }
  });
  const query = async (operation) => assertDatabaseResult(await operation);
  const sendTuitionNotification = async (application) => {
    let claimResult;
    try {
      claimResult = await serviceClient.from("tuition_notification_deliveries")
        .update({ status: "sending", attempts: 1, updated_at: new Date().toISOString() })
        .eq("application_id", application.id)
        .eq("channel", "email")
        .eq("status", "pending")
        .select("id")
        .maybeSingle();
    } catch {
      console.error("AJIS notification status could not be claimed.");
      return { status: "unknown" };
    }

    if (claimResult.error) {
      console.error("AJIS notification status could not be claimed.");
      return { status: "unknown" };
    }

    if (!claimResult.data) {
      try {
        const existing = await serviceClient.from("tuition_notification_deliveries")
          .select("status")
          .eq("application_id", application.id)
          .eq("channel", "email")
          .maybeSingle();
        if (existing.error) {
          console.error("AJIS notification status could not be read.");
          return { status: "unknown" };
        }
        return { status: existing.data?.status || "unknown" };
      } catch {
        console.error("AJIS notification status could not be read.");
        return { status: "unknown" };
      }
    }

    let delivery;
    try {
      delivery = await notificationProviders.sendEmail(application);
    } catch (error) {
      const status = error instanceof NotificationProviderError ? error.status : "unknown";
      const lastError = error instanceof NotificationProviderError
        ? error.message
        : "Notification provider request outcome is unknown.";
      try {
        const update = await serviceClient.from("tuition_notification_deliveries")
          .update({ status, last_error: lastError, updated_at: new Date().toISOString() })
          .eq("id", claimResult.data.id)
          .eq("status", "sending")
          .select("id")
          .maybeSingle();
        if (update.error || !update.data) {
          console.error("AJIS notification failure status could not be recorded.");
          return { status: "unknown" };
        }
      } catch {
        console.error("AJIS notification failure status could not be recorded.");
        return { status: "unknown" };
      }
      return { status };
    }

    try {
      const update = await serviceClient.from("tuition_notification_deliveries")
        .update({
          status: "accepted",
          provider_message_id: delivery.providerMessageId,
          last_error: null,
          updated_at: new Date().toISOString()
        })
        .eq("id", claimResult.data.id)
        .eq("status", "sending")
        .select("id")
        .maybeSingle();
      if (update.error || !update.data) {
        console.error("AJIS notification acceptance status could not be recorded.");
        return { status: "unknown" };
      }
      return { status: "accepted" };
    } catch {
      console.error("AJIS notification acceptance status could not be recorded.");
      return { status: "unknown" };
    }
  };
  const dispatchTuitionNotifications = async (application) => {
    const email = await sendTuitionNotification(application);
    return { email: email.status };
  };
  const requireAdmin = (req, _res, next) => {
    const adminId = req.session.adminId;
    if (typeof adminId !== "string") return next(new HttpError(401, "Administrator login required."));
    query(serviceClient.from("admin_users")
      .select("id")
      .eq("id", adminId)
      .eq("is_active", true)
      .maybeSingle())
      .then((admin) => {
        if (admin) return next();
        req.session.destroy((error) => {
          if (error) return next(error);
          next(new HttpError(401, "Administrator login required."));
        });
      })
      .catch(next);
  };

  app.post("/api/admin/setup", setupLimiter, asyncRoute(async (req, res) => {
    const body = objectBody(req.body);
    const existing = await query(serviceClient.from("admin_users").select("id").limit(1).maybeSingle());
    if (existing) throw new HttpError(409, "Administrator already configured.");
    if (!verifySetupToken(body.token, config.setupToken)) {
      throw new HttpError(403, "Invalid setup token.");
    }
    if (typeof body.password !== "string" || body.password.length < 12 || Buffer.byteLength(body.password, "utf8") > 72) {
      throw new ValidationError("Password must be at least 12 characters and no more than 72 UTF-8 bytes.");
    }

    const passwordHash = await bcrypt.hash(body.password, 12);
    const result = await serviceClient.from("admin_users")
      .insert({ username: "AJIS Administrator", password_hash: passwordHash })
      .select("id")
      .single();
    if (result.error?.code === "23505") throw new HttpError(409, "Administrator already configured.");
    assertDatabaseResult(result);
    res.json({ ok: true });
  }));

  app.post("/api/admin/login", loginLimiter, asyncRoute(async (req, res) => {
    const body = objectBody(req.body);
    const admin = await query(serviceClient.from("admin_users")
      .select("id, password_hash")
      .eq("username", "AJIS Administrator")
      .eq("is_active", true)
      .maybeSingle());
    if (!admin) throw new HttpError(428, "Administrator setup required.");
    const password = typeof body.password === "string" ? body.password : "";
    if (Buffer.byteLength(password, "utf8") > 72 || !await bcrypt.compare(password, admin.password_hash)) {
      throw new HttpError(401, "Incorrect password.");
    }

    await new Promise((resolve, reject) => {
      req.session.regenerate((error) => error ? reject(error) : resolve());
    });
    req.session.adminId = admin.id;
    await new Promise((resolve, reject) => {
      req.session.save((error) => error ? reject(error) : resolve());
    });
    res.json({ ok: true });
  }));

  app.post("/api/admin/logout", (req, res, next) => {
    req.session.destroy((error) => {
      if (error) return next(error);
      res.clearCookie("ajis.sid", {
        httpOnly: true,
        sameSite: "strict",
        secure: config.production
      });
      res.json({ ok: true });
    });
  });

  app.get("/api/admin/status", asyncRoute(async (req, res) => {
    const admin = await query(serviceClient.from("admin_users").select("id").limit(1).maybeSingle());
    const activeSessionAdmin = typeof req.session.adminId === "string"
      ? await query(serviceClient.from("admin_users")
        .select("id")
        .eq("id", req.session.adminId)
        .eq("is_active", true)
        .maybeSingle())
      : null;
    if (req.session.adminId && !activeSessionAdmin) {
      await new Promise((resolve, reject) => {
        req.session.destroy((error) => error ? reject(error) : resolve());
      });
    }
    res.json({
      configured: Boolean(admin),
      authenticated: Boolean(activeSessionAdmin)
    });
  }));

  app.get("/api/blog", asyncRoute(async (_req, res) => {
    const rows = await query(publicClient.from("blog_posts")
      .select("*")
      .eq("published", true)
      .eq("archived", false)
      .order("publication_date", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false }));
    res.json(rows.map(mapBlog));
  }));

  app.get("/api/testimonials", asyncRoute(async (_req, res) => {
    const rows = await query(publicClient.from("testimonials")
      .select("*")
      .eq("published", true)
      .order("created_at", { ascending: false }));
    res.json(rows.map(mapTestimonial));
  }));

  app.get("/api/content", asyncRoute(async (_req, res) => {
    const row = await query(publicClient.from("site_content")
      .select("home_intro, home_image")
      .eq("content_key", "home")
      .maybeSingle());
    res.json(mapContent(row));
  }));

  app.post("/api/tuition", formLimiter, asyncRoute(async (req, res) => {
    const payload = tuitionPayload(req.body);
    const submissionKey = req.get("Idempotency-Key");
    if (!validSubmissionKey(submissionKey)) {
      throw new ValidationError("A valid application submission key is required. Please reload the form and try again.");
    }

    const result = await serviceClient.rpc("ajis_submit_tuition_application", {
      p_payload: payload,
      p_submission_key: submissionKey
    });
    const application = assertDatabaseResult(result);
    const notifications = await dispatchTuitionNotifications(application);
    const emailAccepted = notifications.email === "accepted";
    res.status(201).json({
      ok: true,
      stored: true,
      reference: application.reference,
      submittedAt: application.created_at,
      notifications,
      whatsappHandoff: whatsappHandoff(application),
      message: emailAccepted
        ? "Your registration is saved. The email provider accepted the notification; final delivery is not confirmed."
        : `Your registration is saved as ${application.reference}, but the email notification was not confirmed.`
    });
  }));

  app.post("/api/consultation", formLimiter, asyncRoute(async (req, res) => {
    const payload = consultationPayload(req.body);
    const result = await serviceClient.from("consultation_enquiries").insert(payload).select("reference").single();
    assertDatabaseResult(result);
    res.status(201).json({ ok: true, message: "Thank you. Your consultation enquiry has been submitted." });
  }));

  app.get("/api/admin/blog", requireAdmin, asyncRoute(async (_req, res) => {
    const rows = await query(serviceClient.from("blog_posts").select("*").order("created_at", { ascending: false }));
    res.json(rows.map(mapBlog));
  }));

  app.post("/api/admin/blog", requireAdmin, asyncRoute(async (req, res) => {
    const payload = blogPayload(req.body, { creating: true });
    const result = await serviceClient.from("blog_posts").insert(payload).select("*").single();
    res.status(201).json(mapBlog(assertDatabaseResult(result)));
  }));

  app.put("/api/admin/blog/:id", requireAdmin, asyncRoute(async (req, res) => {
    const payload = blogPayload(req.body);
    const row = await query(serviceClient.from("blog_posts")
      .update(payload)
      .eq("id", req.params.id)
      .select("*")
      .maybeSingle());
    if (!row) throw new HttpError(404, "Article not found.");
    res.json(mapBlog(row));
  }));

  app.delete("/api/admin/blog/:id", requireAdmin, asyncRoute(async (req, res) => {
    const result = await serviceClient.from("blog_posts").delete().eq("id", req.params.id);
    assertDatabaseResult(result);
    res.json({ ok: true });
  }));

  app.get("/api/admin/testimonials", requireAdmin, asyncRoute(async (_req, res) => {
    const rows = await query(serviceClient.from("testimonials").select("*").order("created_at", { ascending: false }));
    res.json(rows.map(mapTestimonial));
  }));

  app.post("/api/admin/testimonials", requireAdmin, asyncRoute(async (req, res) => {
    const payload = testimonialPayload(req.body, { creating: true });
    const result = await serviceClient.from("testimonials").insert(payload).select("*").single();
    res.status(201).json(mapTestimonial(assertDatabaseResult(result)));
  }));

  app.put("/api/admin/testimonials/:id", requireAdmin, asyncRoute(async (req, res) => {
    const payload = testimonialPayload(req.body);
    const row = await query(serviceClient.from("testimonials")
      .update(payload)
      .eq("id", req.params.id)
      .select("*")
      .maybeSingle());
    if (!row) throw new HttpError(404, "Testimonial not found.");
    res.json(mapTestimonial(row));
  }));

  app.delete("/api/admin/testimonials/:id", requireAdmin, asyncRoute(async (req, res) => {
    const result = await serviceClient.from("testimonials").delete().eq("id", req.params.id);
    assertDatabaseResult(result);
    res.json({ ok: true });
  }));

  app.get("/api/admin/submissions", requireAdmin, asyncRoute(async (_req, res) => {
    const [tuitionRows, consultationRows] = await Promise.all([
      query(serviceClient.from("tuition_enquiries").select("*").order("created_at", { ascending: false })),
      query(serviceClient.from("consultation_enquiries").select("*").order("created_at", { ascending: false }))
    ]);
    const submissions = [
      ...tuitionRows.map((row) => mapEnquiry(row, "tuition")),
      ...consultationRows.map((row) => mapEnquiry(row, "consultation"))
    ].sort((a, b) => Date.parse(b.receivedAt) - Date.parse(a.receivedAt));
    res.json(submissions);
  }));

  app.put("/api/admin/content", requireAdmin, asyncRoute(async (req, res) => {
    const payload = contentPayload(req.body);
    const result = await serviceClient.from("site_content")
      .upsert({
        content_key: "home",
        home_intro: payload.homeIntro,
        home_image: payload.homeImage
      }, { onConflict: "content_key" })
      .select("home_intro, home_image")
      .single();
    const row = assertDatabaseResult(result);
    res.json(mapContent(row));
  }));

  app.post("/api/admin/upload", requireAdmin, uploadLimiter, memoryUpload.single("file"), asyncRoute(async (req, res) => {
    if (!req.file) throw new ValidationError("No file uploaded.");
    const { fileTypeFromBuffer } = await import("file-type");
    const detected = await fileTypeFromBuffer(req.file.buffer);
    if (!detected || !MEDIA_TYPES.has(detected.mime)) {
      throw new ValidationError("The uploaded file must be a supported image or video.");
    }

    const objectPath = `editorial/${randomUUID()}.${detected.ext}`;
    const result = await serviceClient.storage.from(config.mediaBucket).upload(objectPath, req.file.buffer, {
      contentType: detected.mime,
      cacheControl: "31536000",
      upsert: false
    });
    if (result.error) {
      const error = new HttpError(502, "The media could not be uploaded. Please try again.");
      error.databaseCode = result.error.statusCode;
      throw error;
    }
    const { data } = serviceClient.storage.from(config.mediaBucket).getPublicUrl(objectPath);
    res.status(201).json({ url: data.publicUrl, type: detected.mime });
  }));

  app.use("/data", (_req, res) => res.status(404).json({ error: "Not found." }));
  app.use("/uploads", (_req, res) => res.status(404).json({ error: "Not found." }));
  app.use(express.static(publicDir, {
    dotfiles: "deny",
    index: false,
    fallthrough: true,
    maxAge: config.production ? "1d" : 0
  }));

  const publicRoutes = [
    "/", "/tuition", "/training", "/consultation", "/insights",
    "/our-services", "/about-ajis", "/about-founder", "/testimonials", "/admin"
  ];
  for (const route of publicRoutes) {
    app.get(route, (_req, res) => res.sendFile(path.join(publicDir, "index.html")));
  }
  app.use("/api", (_req, res) => res.status(404).json({ error: "API endpoint not found." }));
  app.use((_req, res) => res.status(404).sendFile(path.join(publicDir, "index.html")));

  app.use((error, _req, res, _next) => {
    if (error instanceof multer.MulterError) {
      const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
      return res.status(status).json({
        error: status === 413 ? "The uploaded file exceeds the 25 MB limit." : "The uploaded file could not be accepted."
      });
    }
    if (error instanceof ValidationError || error instanceof HttpError) {
      return res.status(error.status).json({ error: error.message });
    }
    if (error?.type === "entity.too.large") {
      return res.status(413).json({ error: "The request exceeds the maximum allowed size." });
    }
    console.error("AJIS request failed.");
    res.status(500).json({ error: "An unexpected error occurred. Please try again later." });
  });

  return app;
}

const app = createApp();
app.createApp = createApp;

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => {
    console.log(`AJIS website running on port ${port}.`);
  });
}

module.exports = app;
