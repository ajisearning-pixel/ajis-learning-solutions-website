const main = document.querySelector("#main");
const nav = document.querySelector(".main-nav");
const appScriptPath = new URL(document.querySelector('script[src$="/app.js"]')?.getAttribute("src") || "/app.js", location.origin).pathname;
const appBasePath = appScriptPath.replace(/\/app\.js$/, "").replace(/\/$/, "");
let tuitionSubmissionKey;
document.querySelector("#current-year").textContent = new Date().getFullYear();

function normalizeRoute(path) {
  let pathname = new URL(path, location.origin).pathname;
  if (appBasePath && (pathname === appBasePath || pathname.startsWith(`${appBasePath}/`))) {
    pathname = pathname.slice(appBasePath.length) || "/";
  }
  return pathname.replace(/\/+$/, "") || "/";
}

function updateNavigation(path) {
  const route = normalizeRoute(path);
  const founderRoute = String.fromCharCode(47) + "about-founder";
  const servicesRoute = String.fromCharCode(47) + "our-services";
  let founderLink = Array.from(nav.querySelectorAll("a[data-route]"))
    .find((link) => normalizeRoute(link.dataset.route) === founderRoute);

  if (route === "/") {
    founderLink?.remove();
    nav.classList.remove("main-nav--with-founder");
  } else {
    if (!founderLink) {
      founderLink = document.createElement("a");
      founderLink.href = "/about-founder";
      founderLink.dataset.route = "/about-founder";
      founderLink.textContent = "About the Founder";
      const servicesLink = Array.from(nav.querySelectorAll("a[data-route]"))
        .find((link) => normalizeRoute(link.dataset.route) === servicesRoute);
      if (servicesLink) servicesLink.after(founderLink);
      else nav.append(founderLink);
    }
    nav.classList.add("main-nav--with-founder");
  }

  nav.querySelectorAll("a[data-route]").forEach((link) => {
    const current = normalizeRoute(link.dataset.route) === route;
    link.classList.toggle("active", current);
    if (current) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

document.addEventListener("click", (event) => {
  const link = event.target.closest("a");
  if (!link) return;
  if (link.origin === location.origin && link.pathname === location.pathname && link.hash) return;
  if (link.origin === location.origin) {
    event.preventDefault();
    navigate(link.pathname);
  }
});

function navigate(path, replace = false) {
  if (location.pathname !== path) history[replace ? "replaceState" : "pushState"]({}, "", path);
  const route = normalizeRoute(path);
  document.body.classList.toggle("home-page", route === "/");
  updateNavigation(route);
  window.scrollTo(0, 0);
  render(route);
}
window.addEventListener("popstate", () => navigate(location.pathname, true));

function page(title, eyebrow, body) {
  document.title = `${title} | AJIS Learning Solutions`;
  return `<section class="page"><div class="page-header"><span class="eyebrow">${eyebrow}</span><h1>${title}</h1></div>${body}</section>`;
}
function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[char]);
}

async function render(path) {
  if (path === "/tuition") return renderTuition();
  if (path === "/training") return renderTraining();
  if (path === "/consultation") return renderConsultation();
  if (path === "/insights") return renderInsights();
  if (path === "/our-services") return renderServices();
  if (path === "/about-ajis") return renderAboutAjis();
  if (path === "/about-founder") return renderFounder();
  if (path === "/testimonials") return renderTestimonials();
  if (path === "/admin") return renderAdmin();
  if (path !== "/") {
    main.innerHTML = page("Page not found", "AJIS Learning Solutions", `<div class="card"><p>The requested page could not be found.</p><a class="button" href="/">Return Home</a></div>`);
    return;
  }
  await renderHome();
}

async function renderHome() {
  const defaultIntro = "AJIS Learning Solutions works with learners, families, educators, schools, organisations and communities to shape purposeful, inclusive learning experiences.";
  let content = { homeIntro:defaultIntro, homeImage:"/assets/images/website-updates/classroom.jpg" };
  try { content = await (await fetch("/api/content")).json(); } catch (_) {}
  const customIntro = content.homeIntro?.trim() && content.homeIntro.trim() !== defaultIntro
    ? `<p class="hero-intro">${escapeHtml(content.homeIntro)}</p>`
    : "";
  main.innerHTML = `
    <section class="home-hero" aria-labelledby="home-title">
      <div class="hero-academics" aria-hidden="true">
        <svg class="hero-academics__cap" viewBox="0 0 48 48"><path d="m4 18 20-11 20 11-20 11L4 18Z M12 23v10c7 6 17 6 24 0V23 M44 19v13"/></svg>
        <svg class="hero-academics__book" viewBox="0 0 48 48"><path d="M24 15c-5-5-12-6-20-4v25c8-2 15-1 20 4 5-5 12-6 20-4V11c-8-2-15-1-20 4Z M24 15v25"/></svg>
        <span class="hero-academics__words">LEARN <i></i> GROW <i></i> DISCOVER</span>
        <span class="hero-academics__spark hero-academics__spark--one"></span>
        <span class="hero-academics__spark hero-academics__spark--two"></span>
        <span class="hero-academics__spark hero-academics__spark--three"></span>
        <span class="hero-academics__particle hero-academics__particle--gold-one"></span>
        <span class="hero-academics__particle hero-academics__particle--red-one"></span>
        <span class="hero-academics__particle hero-academics__particle--gold-two"></span>
        <span class="hero-academics__particle hero-academics__particle--red-two"></span>
        <span class="hero-academics__thread hero-academics__thread--one"></span>
        <span class="hero-academics__thread hero-academics__thread--two"></span>
      </div>
      <div class="home-hero__inner">
        <div class="hero-copy">
          <h1 id="home-title">IGNITING MINDS.</h1>
          <p class="hero-subtitle">EMPOWERING FUTURES.</p>
          <p class="hero-positioning">Transforming learning through expert educational consultancy, innovative learning solutions and professional development.</p>
          ${customIntro}
        </div>
        <div class="hero-stage">
          <picture class="hero-students">
            <img src="/assets/images/homepage/smiling-students.webp" alt="Three smiling students with books and backpacks" fetchpriority="high" decoding="async" width="1629" height="1043">
          </picture>
        </div>
      </div>
    </section>
    <section class="home-cta" aria-label="Contact AJIS">
      <p>Let's talk about learning.</p>
      <a href="/consultation">Start a conversation <span aria-hidden="true">→</span></a>
    </section>
    `;
  const hero = document.querySelector(".home-hero");
  if (hero) {
    hero.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
      const bounds = hero.getBoundingClientRect();
      hero.style.setProperty("--pointer-x", `${((event.clientX - bounds.left) / bounds.width) * 100}%`);
      hero.style.setProperty("--pointer-y", `${((event.clientY - bounds.top) / bounds.height) * 100}%`);
    }, { passive:true });
  }
  document.title = "Home | AJIS Learning Solutions";
}

const tuitionStepTitles = ["Programme", "Tuition details", "Learner information", "Parent & confirmation"];
const tuitionGoogleFormUrl = "https://docs.google.com/forms/d/e/1FAIpQLSfo7YT3ZyhEgLpbCTe6orCuCqQblbXHYLRFlg9VoIKtDKLnPw/viewform?usp=header";

function tuitionReviewMarkup(form) {
  const read = (name) => {
    const control = form.elements.namedItem(name);
    if (!control) return "Not provided";
    return control.value || "Not provided";
  };
  const sections = [
    {
      title: "Learning programme",
      fields: [
        ["Select Learning program", "programme"],
        ["Other tuition details", "otherProgramme"]
      ]
    },
    {
      title: "Tuition details",
      fields: [
        ["Select Subject", "subject"],
        ["Child's Year group or Class", "yearGroup"]
      ]
    },
    {
      title: "Child Information",
      fields: [
        ["First Name", "childFirstName"],
        ["Last Name", "childLastName"],
        ["Gender", "gender"],
        ["Address", "address"],
        ["Phone", "childPhone"],
        ["Email", "childEmail"],
        ["Special Needs (physical, emotional or medical)", "specialNeeds"]
      ]
    },
    {
      title: "Parent and registration information",
      fields: [
        ["Parent's name", "guardianName"],
        ["Parent's phone number", "guardianPhone"],
        ["Parent's Email", "guardianEmail"],
        ["I understand the information above", "acknowledged"],
        ["Date of registration", "registrationDate"]
      ]
    }
  ];

  return sections.map(({ title, fields }, sectionIndex) => {
    const visibleFields = fields.filter(([label, name]) =>
      name !== "otherProgramme" || read("programme") === "Other"
    );
    return `<section class="tuition-review-section">
      <h4>${escapeHtml(title)}</h4>
      <dl>${visibleFields.map(([label, name]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(read(name))}</dd></div>`).join("")}</dl>
      <button class="tuition-edit-button" type="button" data-tuition-edit="${sectionIndex}" aria-label="Edit ${escapeHtml(title)}">Edit section</button>
    </section>`;
  }).join("");
}

function renderTuition() {
  tuitionSubmissionKey = crypto.randomUUID();
  document.title = "Tuition | AJIS Learning Solutions";
  main.innerHTML = `
    <section class="page tuition-page" id="tuition-dashboard" aria-labelledby="tuition-title">
      <header class="tuition-hero">
        <div class="tuition-hero__copy">
          <span class="eyebrow">AJIS LEARNING SOLUTIONS <i aria-hidden="true"></i> PERSONAL TUITION</span>
          <h1 id="tuition-title">AJIS TUITION SERVICES</h1>
          <p class="tuition-hero__lead">Personalised Learning. Better Understanding. Greater Confidence.</p>
          <p class="tuition-hero__intro">AJIS Learning Solutions provides tuition support designed to help learners strengthen their knowledge, improve academic performance, and develop confidence through personalised learning experiences.</p>
          <button class="button tuition-register-button" type="button" data-tuition-start aria-expanded="false" aria-controls="tuition-registration">CLICK TO REGISTER <span aria-hidden="true">→</span></button>
          <a class="tuition-google-form-link" href="${tuitionGoogleFormUrl}" target="_blank" rel="noopener noreferrer">Prefer the original Google Form? Open it in a new tab.</a>
        </div>
        <div class="tuition-hero__visual" data-tuition-carousel role="region" aria-roledescription="carousel" aria-label="Adult learners and professional education">
          <div class="tuition-hero__slides">
            <figure class="tuition-hero__slide" data-tuition-slide="0" data-slide-title="Student interns at summer orientation" aria-label="1 of 5">
              <img src="/assets/images/website-updates/tuition-student-orientation.jpg" alt="A diverse group of adult university student interns at a summer orientation." width="1600" height="1200" fetchpriority="high">
              <figcaption class="tuition-photo-credit">Student interns at summer orientation, USDA Headquarters · USDAgov / Paul Sale · Public domain · <a href="https://commons.wikimedia.org/wiki/File:USDA-HEP-CAMP_Internship_Summer_2024_Orientation_(20240529-USDA-OSEC-PAS-0478).jpg" target="_blank" rel="noopener noreferrer">Source</a></figcaption>
            </figure>
            <figure class="tuition-hero__slide" data-tuition-slide="1" data-slide-title="University students in class" aria-label="2 of 5" hidden>
              <img src="/assets/images/website-updates/tulane-classroom-2010.jpg" alt="Adult university students attending an anthropology class at Tulane University." width="1920" height="1271" loading="lazy" decoding="async">
              <figcaption class="tuition-photo-credit">Classroom in Dinwiddie Hall, Tulane University, 2010 · Tulane Public Relations · <a href="https://commons.wikimedia.org/wiki/File:Classroom_in_Dinwiddie_Hall,_Tulane_University,_November_2010.jpg" target="_blank" rel="noopener noreferrer">Source</a> · <a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noopener noreferrer">CC BY 2.0</a></figcaption>
            </figure>
            <figure class="tuition-hero__slide" data-tuition-slide="2" data-slide-title="Graduate students on a university visit" aria-label="3 of 5" hidden>
              <img src="/assets/images/website-updates/tuition-graduate-students.jpg" alt="Adult graduate students and hosts outside a U.S. Navy medical facility." width="1280" height="835" loading="lazy" decoding="async">
              <figcaption class="tuition-photo-credit">Graduate students on a university visit, Yokosuka, 2025 · U.S. Navy / AI HAZAMA · Public domain · <a href="https://commons.wikimedia.org/wiki/File:USNMRTC_Yokosuka_Hosts_Tour_for_St_Luke’s_International_University_Graduate_Students_(8839178).jpg" target="_blank" rel="noopener noreferrer">Source</a></figcaption>
            </figure>
            <figure class="tuition-hero__slide" data-tuition-slide="3" data-slide-title="Educators at a professional development session" aria-label="4 of 5" hidden>
              <img src="/assets/images/website-updates/training-educators-workshop.jpg" alt="Adult educators taking notes during a professional development session." width="1280" height="854" loading="lazy" decoding="async">
              <figcaption class="tuition-photo-credit">Educators' professional development day, Ramstein Air Base, 2025 · U.S. Air Force / Senior Airman Tabatha Chapman · Public domain · <a href="https://commons.wikimedia.org/wiki/File:Ramstein_Child_and_Youth_Program_educators_gain_professional_development_with_workshops_(8959495).jpg" target="_blank" rel="noopener noreferrer">Source</a></figcaption>
            </figure>
            <figure class="tuition-hero__slide" data-tuition-slide="4" data-slide-title="Professional learning facilitator" aria-label="5 of 5" hidden>
              <img src="/assets/images/website-updates/consultation-educator-session.jpg" alt="An adult facilitator speaking with professional development participants." width="1280" height="854" loading="lazy" decoding="async">
              <figcaption class="tuition-photo-credit">Professional learning session, Ramstein Air Base, 2025 · U.S. Air Force / Senior Airman Tabatha Chapman · Public domain · <a href="https://commons.wikimedia.org/wiki/File:Ramstein_Child_and_Youth_Program_educators_gain_professional_development_with_workshops_(8959494).jpg" target="_blank" rel="noopener noreferrer">Source</a></figcaption>
            </figure>
          </div>
          <div class="tuition-hero__controls">
            <button type="button" class="tuition-hero__arrow tuition-hero__arrow--previous" data-tuition-slide-previous aria-label="Show previous photo">←</button>
            <span class="tuition-hero__slide-status" data-tuition-slide-status aria-live="polite">Photo 1 of 5: Student interns at summer orientation</span>
            <div class="tuition-hero__dots" role="group" aria-label="Choose a photo">
              ${Array.from({length:5},(_,index)=>`<button type="button" data-tuition-slide-to="${index}" aria-label="Show photo ${index+1}" ${index===0?'aria-current="true"':""}></button>`).join("")}
            </div>
            <button type="button" class="tuition-hero__arrow tuition-hero__arrow--next" data-tuition-slide-next aria-label="Show next photo">→</button>
          </div>
        </div>
      </header>

      <section class="tuition-services" aria-label="Tuition services">
        <ul class="tuition-service-list">
          <li><span aria-hidden="true">01</span>Online Tuition</li>
          <li><span aria-hidden="true">02</span>Face-to-Face Tuition</li>
          <li><span aria-hidden="true">03</span>Special Needs Tuition</li>
          <li><span aria-hidden="true">04</span>Other Tuition Options</li>
        </ul>
      </section>

      <section class="tuition-registration" id="tuition-registration" aria-labelledby="tuition-registration-title" hidden>
        <div class="tuition-registration__heading">
          <span class="eyebrow">REGISTRATION</span>
          <h2 id="tuition-registration-title" tabindex="-1">Tuition registration</h2>
          <p>Complete the form below. Your answers are saved securely before the email notification and WhatsApp handoff.</p>
        </div>
        <div class="tuition-form-shell">
          <div class="tuition-progress" aria-label="Registration progress">
            <ol class="tuition-progress__steps">
              ${tuitionStepTitles.map((title, index) => `<li data-tuition-progress="${index}">
                <span class="tuition-progress__marker" aria-hidden="true">${index + 1}</span>
                <span class="tuition-progress__label">${escapeHtml(title)}</span>
                <span class="tuition-progress__state">${index === 0 ? "Current" : "Not started"}</span>
              </li>`).join("")}
            </ol>
            <div class="tuition-progress__bar" id="tuition-progress-bar" role="progressbar" aria-label="Registration progress" aria-valuemin="1" aria-valuemax="4" aria-valuenow="1" aria-valuetext="Step 1 of 4: Programme">
              <span></span>
            </div>
            <p class="tuition-progress__announcement" id="tuition-step-announcement" aria-live="polite">Step 1 of 4 — Programme</p>
          </div>

          <form class="tuition-form" id="tuition-form" novalidate>
            <div class="tuition-form__error" id="tuition-step-error" role="alert" aria-live="assertive"></div>
            <fieldset class="tuition-step" data-tuition-step="0" aria-labelledby="tuition-step-title-0">
              <legend class="tuition-sr-only">Step 1: Select Learning program</legend>
              <span class="tuition-step__count">STEP 01 / 04</span>
              <h3 id="tuition-step-title-0" tabindex="-1">Select Learning program <span aria-hidden="true">*</span></h3>
              <p class="tuition-step__intro">Choose the tuition option that best suits the learner.</p>
              <div class="tuition-choice-list">
                <label class="tuition-choice"><input type="radio" name="programme" value="Online Tuition" required><span>Online Tuition</span></label>
                <label class="tuition-choice"><input type="radio" name="programme" value="Face 2 Face Tuition" required><span>Face 2 Face Tuition</span></label>
                <label class="tuition-choice"><input type="radio" name="programme" value="Special Needs Tuition" required><span>Special Needs Tuition</span></label>
                <label class="tuition-choice"><input type="radio" name="programme" value="Other" required><span>Other:</span></label>
                <label class="tuition-field tuition-other-programme" id="other-programme" hidden>
                  <span class="tuition-sr-only">Please specify the other tuition option</span>
                  <input name="otherProgramme" maxlength="300" autocomplete="off" placeholder="Please specify" aria-label="Other tuition option">
                </label>
              </div>
            </fieldset>

            <fieldset class="tuition-step" data-tuition-step="1" aria-labelledby="tuition-step-title-1" hidden>
              <legend class="tuition-sr-only">Step 2: Tuition details</legend>
              <span class="tuition-step__count">STEP 02 / 04</span>
              <h3 id="tuition-step-title-1" tabindex="-1">Tuition details</h3>
              <div class="tuition-fields">
                <label class="tuition-field tuition-field--wide">Select Subject: <span aria-hidden="true">*</span>
                  <select name="subject" required>
                    <option value="">Choose a subject</option>
                    <option>English</option><option>Maths /English</option><option>Grammar School Prep</option>
                    <option>GCSE English/Literature</option><option>SATs Prep</option><option>Maths</option>
                  </select>
                </label>
                <label class="tuition-field tuition-field--wide">Child's Year group or Class
                  <input name="yearGroup" maxlength="80" autocomplete="off">
                </label>
              </div>
            </fieldset>

            <fieldset class="tuition-step" data-tuition-step="2" aria-labelledby="tuition-step-title-2" hidden>
              <legend class="tuition-sr-only">Step 3: Child Information</legend>
              <span class="tuition-step__count">STEP 03 / 04</span>
              <h3 id="tuition-step-title-2" tabindex="-1">Child Information</h3>
              <p class="tuition-step__intro">Please fill out the learner's information.</p>
              <div class="tuition-fields">
                <label class="tuition-field">First Name: <span aria-hidden="true">*</span><input name="childFirstName" maxlength="120" autocomplete="given-name" required></label>
                <label class="tuition-field">Last Name <span aria-hidden="true">*</span><input name="childLastName" maxlength="120" autocomplete="family-name" required></label>
                <fieldset class="tuition-fieldset tuition-field tuition-field--wide">
                  <legend>Gender <span aria-hidden="true">*</span></legend>
                  <div class="tuition-inline-choices">
                    <label><input type="radio" name="gender" value="Female" required> Female</label>
                    <label><input type="radio" name="gender" value="Male" required> Male</label>
                    <label><input type="radio" name="gender" value="Prefer not to say" required> Prefer not to say</label>
                  </div>
                </fieldset>
                <label class="tuition-field tuition-field--wide">Address <span aria-hidden="true">*</span><input name="address" maxlength="1000" autocomplete="street-address" required></label>
                <label class="tuition-field">Phone <span aria-hidden="true">*</span><input name="childPhone" maxlength="80" autocomplete="tel" required></label>
                <label class="tuition-field">Email <span aria-hidden="true">*</span><input name="childEmail" type="email" maxlength="254" autocomplete="email" required></label>
                <label class="tuition-field tuition-field--wide">Special Needs(physical, emotional or medical) <span aria-hidden="true">*</span>
                  <textarea name="specialNeeds" maxlength="2000" rows="3" required></textarea>
                </label>
              </div>
            </fieldset>

            <fieldset class="tuition-step" data-tuition-step="3" aria-labelledby="tuition-step-title-3" hidden>
              <legend class="tuition-sr-only">Step 4: Parent and registration information</legend>
              <span class="tuition-step__count">STEP 04 / 04</span>
              <h3 id="tuition-step-title-3" tabindex="-1">Parent and registration information</h3>
              <div class="tuition-fields">
                <label class="tuition-field">Parent's name <span aria-hidden="true">*</span><input name="guardianName" maxlength="160" autocomplete="name" required></label>
                <label class="tuition-field">Parent's phone number: <span aria-hidden="true">*</span><input name="guardianPhone" maxlength="80" autocomplete="tel" required></label>
                <label class="tuition-field tuition-field--wide">Parent's Email: <span aria-hidden="true">*</span><input name="guardianEmail" type="email" maxlength="254" autocomplete="email" required></label>
              </div>
              <section class="tuition-registration-info" aria-labelledby="tuition-info-title">
                <h4 id="tuition-info-title">Registration Information</h4>
                <p>Thank you for choosing AJIS Tuition. We look forward to working with you/your child to achieve their academic goals. Please read the following information carefully before submitting your application.</p>
                <p>You will receive a confirmation of your booking and payment details through the email address you have provided in the next 24 hours.</p>
                <p>All payments must be made in advance. Access codes or centre details/time tables for lessons will be sent to you as soon as your payment is confirmed (Please allow up to 24 hours for this). Lessons can be rescheduled on condition that they are claimed within 2 weeks or forfeited.</p>
                <p>To access online lessons, learners will need:</p>
                <ul><li>A table and chair</li><li>A computer or laptop</li><li>zoom app</li><li>Headphones if sharing learning space</li><li>Notebooks, pens, pencils, erasers etc.</li></ul>
                <p>For lessons in centre, learners will need: Notebooks, pens, pencils, erasers etc.</p>
                <p>You can reach us on +447853237530 or <a href="mailto:ajis.tuition@gmail.com">ajis.tuition@gmail.com</a>.</p>
              </section>
              <div class="tuition-review" id="tuition-review" aria-label="Review your answers"></div>
              <fieldset class="tuition-fieldset tuition-field tuition-consent">
                <legend>I understand the information above: <span aria-hidden="true">*</span></legend>
                <label class="tuition-inline-choice"><input type="radio" name="acknowledged" value="Yes" required> Yes</label>
              </fieldset>
              <label class="tuition-field tuition-date-field">Date of registration
                <input name="registrationDate" type="date">
              </label>
            </fieldset>

            <div class="tuition-controls">
              <button class="tuition-secondary-button" type="button" data-tuition-previous hidden><span aria-hidden="true">←</span> Previous</button>
              <span class="tuition-controls__spacer"></span>
              <button class="button tuition-next-button" type="button" data-tuition-next>Continue <span aria-hidden="true">→</span></button>
              <button class="button tuition-submit-button" type="submit" hidden>Submit application <span aria-hidden="true">→</span></button>
            </div>
          </form>
          <section id="tuition-confirmation" class="tuition-confirmation" tabindex="-1" aria-labelledby="tuition-confirmation-title" aria-live="polite" hidden></section>
        </div>
      </section>
    </section>`;

  const registration = main.querySelector("#tuition-registration");
  const carousel = main.querySelector("[data-tuition-carousel]");
  const slides = Array.from(carousel.querySelectorAll("[data-tuition-slide]"));
  const slideDots = Array.from(carousel.querySelectorAll("[data-tuition-slide-to]"));
  const slideStatus = carousel.querySelector("[data-tuition-slide-status]");
  let activeSlide = 0;
  function showTuitionSlide(index) {
    activeSlide = (index + slides.length) % slides.length;
    slides.forEach((slide, slideIndex) => {
      slide.hidden = slideIndex !== activeSlide;
    });
    slideDots.forEach((dot, dotIndex) => {
      if (dotIndex === activeSlide) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
    slideStatus.textContent = `Photo ${activeSlide + 1} of ${slides.length}: ${slides[activeSlide].dataset.slideTitle}`;
  }
  carousel.querySelector("[data-tuition-slide-previous]").addEventListener("click", () => showTuitionSlide(activeSlide - 1));
  carousel.querySelector("[data-tuition-slide-next]").addEventListener("click", () => showTuitionSlide(activeSlide + 1));
  slideDots.forEach((dot) => dot.addEventListener("click", () => showTuitionSlide(Number(dot.dataset.tuitionSlideTo))));
  carousel.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      showTuitionSlide(activeSlide - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      showTuitionSlide(activeSlide + 1);
    }
  });

  main.querySelector("[data-tuition-start]").addEventListener("click", () => {
    registration.hidden = false;
    main.querySelector("[data-tuition-start]").setAttribute("aria-expanded", "true");
    registration.scrollIntoView({
      behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start"
    });
    registration.querySelector("h2").focus({ preventScroll: true });
  });

  const form = document.querySelector("#tuition-form");
  const panels = Array.from(form.querySelectorAll("[data-tuition-step]"));
  const progressItems = Array.from(document.querySelectorAll("[data-tuition-progress]"));
  const previousButton = form.querySelector("[data-tuition-previous]");
  const nextButton = form.querySelector("[data-tuition-next]");
  const submitButton = form.querySelector(".tuition-submit-button");
  const stepError = form.querySelector("#tuition-step-error");
  const progressBar = document.querySelector("#tuition-progress-bar");
  const stepAnnouncement = document.querySelector("#tuition-step-announcement");
  let currentStep = 0;

  function updateReview() {
    const review = document.querySelector("#tuition-review");
    review.innerHTML = tuitionReviewMarkup(form);
    review.querySelectorAll("[data-tuition-edit]").forEach((button) => {
      button.addEventListener("click", () => showStep(Number(button.dataset.tuitionEdit)));
    });
  }

  function showStep(index, { focus = true } = {}) {
    currentStep = index;
    panels.forEach((panel, panelIndex) => {
      panel.hidden = panelIndex !== index;
    });
    progressItems.forEach((item, itemIndex) => {
      const completed = itemIndex < index;
      const current = itemIndex === index;
      item.classList.toggle("is-complete", completed);
      item.classList.toggle("is-current", current);
      item.querySelector(".tuition-progress__marker").textContent = completed ? "✓" : String(itemIndex + 1);
      item.querySelector(".tuition-progress__state").textContent = current ? "Current" : completed ? "Complete" : "Not started";
      if (current) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
    });
    const title = tuitionStepTitles[index];
    stepAnnouncement.textContent = `Step ${index + 1} of ${panels.length} — ${title}`;
    progressBar.setAttribute("aria-valuenow", String(index + 1));
    progressBar.setAttribute("aria-valuetext", `Step ${index + 1} of ${panels.length}: ${title}`);
    progressBar.querySelector("span").style.width = `${((index + 1) / panels.length) * 100}%`;
    previousButton.hidden = index === 0;
    nextButton.hidden = index === panels.length - 1;
    submitButton.hidden = index !== panels.length - 1;
    stepError.textContent = "";
    if (index === panels.length - 1) updateReview();
    if (focus) panels[index].querySelector("h3").focus({ preventScroll: true });
  }

  function validatePanel(panel) {
    const invalid = Array.from(panel.querySelectorAll("input, select, textarea"))
      .find((field) => !field.checkValidity());
    if (!invalid) return true;
    stepError.textContent = "Please complete the required information and correct any highlighted fields to continue.";
    invalid.focus();
    invalid.reportValidity();
    return false;
  }

  function validateApplication() {
    for (let index = 0; index < panels.length; index += 1) {
      const invalid = Array.from(panels[index].querySelectorAll("input, select, textarea"))
        .find((field) => !field.checkValidity());
      if (!invalid) continue;
      showStep(index);
      stepError.textContent = "Please complete the required information and correct any highlighted fields before submitting.";
      invalid.focus();
      invalid.reportValidity();
      return false;
    }
    return true;
  }

  form.querySelectorAll('[name="programme"]').forEach((input) => {
    input.addEventListener("change", () => {
      const other = form.querySelector("#other-programme");
      const isOther = form.querySelector('[name="programme"]:checked')?.value === "Other";
      other.hidden = !isOther;
      other.querySelector("input").required = isOther;
    });
  });
  form.addEventListener("change", () => {
    if (currentStep === panels.length - 1) updateReview();
  });
  previousButton.addEventListener("click", () => showStep(currentStep - 1));
  nextButton.addEventListener("click", () => {
    if (validatePanel(panels[currentStep])) showStep(currentStep + 1);
  });
  form.addEventListener("submit", (event) => submitTuition(event, { validateApplication }));
  showStep(0, { focus: false });
}

function emailNotificationDescription(status) {
  if (status === "accepted") return "The email provider accepted the notification. Final delivery is not confirmed.";
  if (status === "failed") return "Email could not be sent. Your registration is saved; please contact AJIS directly.";
  if (status === "sending") return "The email notification is being processed.";
  return "The email outcome could not be confirmed. Your registration is saved.";
}

function renderTuitionConfirmation(result, { whatsappOpened = false } = {}) {
  const emailStatus = result.notifications?.email || "unknown";
  const handoff = result.whatsappHandoff;
  const submittedAt = result.submittedAt && !Number.isNaN(new Date(result.submittedAt).valueOf())
    ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(result.submittedAt)) + " UTC"
    : "Recorded by AJIS";
  const whatsappControl = handoff?.url
    ? `<a class="button tuition-whatsapp-button" href="${escapeHtml(handoff.url)}" target="_blank" rel="noopener noreferrer">Open WhatsApp message <span aria-hidden="true">↗</span></a>
       <p class="tuition-whatsapp-note">${whatsappOpened ? "WhatsApp is open with your message ready. Review it and tap Send when you are ready." : "Open WhatsApp to review the pre-filled message, then tap Send. No message is sent automatically."}</p>`
    : `<p class="tuition-whatsapp-note">Your message is too long to open as a pre-filled WhatsApp link. Copy the complete message below, then paste it into WhatsApp.</p>
       <textarea id="tuition-whatsapp-message" class="tuition-whatsapp-message" readonly rows="10" aria-label="Complete WhatsApp registration message">${escapeHtml(handoff?.message || "")}</textarea>
       <p id="tuition-copy-status" role="status" aria-live="polite"></p>
       <div class="tuition-whatsapp-actions"><button class="tuition-secondary-button" type="button" data-copy-whatsapp>Copy complete message</button><a class="tuition-secondary-button" href="https://wa.me/447882665968" target="_blank" rel="noopener noreferrer">Open WhatsApp</a></div>`;

  return `<div class="tuition-confirmation__mark" aria-hidden="true">✓</div>
    <span class="eyebrow">REGISTRATION SAVED</span>
    <h3 id="tuition-confirmation-title" tabindex="-1">Thank you. Your registration was saved successfully.</h3>
    <p class="tuition-confirmation__lead">Your information has been stored securely. The email and WhatsApp handoff statuses are shown below.</p>
    <div class="tuition-reference-card">
      <span>APPLICATION REFERENCE</span>
      <strong>${escapeHtml(result.reference)}</strong>
      <small>Submitted ${escapeHtml(submittedAt)}</small>
    </div>
    <section class="tuition-confirmation__status" aria-labelledby="tuition-email-status-title">
      <h4 id="tuition-email-status-title">Email notification</h4>
      <p>${escapeHtml(emailNotificationDescription(emailStatus))}</p>
      ${emailStatus === "failed" ? '<p><a href="mailto:ajis.tuition@gmail.com">Email AJIS tuition directly</a></p>' : ""}
    </section>
    <section class="tuition-confirmation__whatsapp" aria-labelledby="tuition-whatsapp-title">
      <h4 id="tuition-whatsapp-title">WhatsApp handoff</h4>
      ${whatsappControl}
    </section>
    <p class="tuition-confirmation__fineprint">WhatsApp will not send anything until you review the message and manually tap Send.</p>`;
}

async function submitTuition(event, { validateApplication } = {}) {
  event.preventDefault();
  const form = event.currentTarget;
  if (validateApplication && !validateApplication()) return;
  const data = Object.fromEntries(new FormData(form));
  data.acknowledged = data.acknowledged === "Yes";
  const message = form.querySelector("#tuition-step-error");
  const submitButton = form.querySelector(".tuition-submit-button");
  const previousButton = form.querySelector("[data-tuition-previous]");
  const whatsappTab = window.open("about:blank", "_blank");
  if (whatsappTab) {
    whatsappTab.opener = null;
    whatsappTab.document.title = "AJIS tuition registration";
    const status = whatsappTab.document.createElement("p");
    status.textContent = "Your registration is being saved. WhatsApp will open here after it is confirmed.";
    status.style.cssText = "font:16px sans-serif;margin:3rem auto;max-width:36rem;padding:0 1rem;color:#183b35";
    whatsappTab.document.body.replaceChildren(status);
  }
  submitButton.disabled = true;
  previousButton.disabled = true;
  submitButton.setAttribute("aria-busy", "true");
  submitButton.textContent = "Saving registration…";
  message.textContent = "Saving your registration securely and preparing the email notification. Please keep this page open.";
  let response;
  let result;
  try {
    response = await fetch("/api/tuition", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": tuitionSubmissionKey },
      body: JSON.stringify(data)
    });
    result = await response.json();
  } catch {
    whatsappTab?.close();
    submitButton.disabled = false;
    previousButton.disabled = false;
    submitButton.removeAttribute("aria-busy");
    submitButton.innerHTML = 'Submit registration <span aria-hidden="true">→</span>';
    message.textContent = "We could not confirm the save. Your answers are retained; retrying will not create a duplicate registration.";
    return;
  }

  if (!response.ok || result.stored !== true || !result.reference || !result.whatsappHandoff) {
    whatsappTab?.close();
    submitButton.disabled = false;
    previousButton.disabled = false;
    submitButton.removeAttribute("aria-busy");
    submitButton.innerHTML = 'Submit registration <span aria-hidden="true">→</span>';
    message.textContent = response.ok
      ? "We could not confirm that the registration was saved. Your answers are retained; please retry."
      : result.message || result.error || "Your registration could not be saved. Your answers are retained.";
    return;
  }

  let whatsappOpened = false;
  if (whatsappTab && result.whatsappHandoff.url) {
    try {
      whatsappTab.location.replace(result.whatsappHandoff.url);
      whatsappOpened = true;
    } catch {
      whatsappTab.close();
    }
  } else {
    whatsappTab?.close();
  }
  form.hidden = true;
  const confirmation = document.querySelector("#tuition-confirmation");
  confirmation.innerHTML = renderTuitionConfirmation(result, { whatsappOpened });
  confirmation.hidden = false;
  confirmation.querySelector("[data-copy-whatsapp]")?.addEventListener("click", async () => {
    const whatsappMessage = confirmation.querySelector("#tuition-whatsapp-message");
    const copyStatus = confirmation.querySelector("#tuition-copy-status");
    try {
      await navigator.clipboard.writeText(whatsappMessage.value);
      copyStatus.textContent = "Complete message copied. Paste it into the AJIS WhatsApp chat.";
    } catch {
      whatsappMessage.focus();
      whatsappMessage.select();
      copyStatus.textContent = "Copy the selected message, then paste it into the AJIS WhatsApp chat.";
    }
  });
  confirmation.querySelector("h3").focus({ preventScroll: true });
}

function renderTraining() {
  const programmes = [
    ["Inclusive practice","Approaches that recognise difference and remove barriers to learning."],
    ["Early Years learning","Purposeful early learning, curriculum awareness and developmentally appropriate practice."],
    ["Literacy development","Evidence-informed strategies for language, reading and literacy growth."],
    ["Curriculum and learning design","Coherent programmes aligned with learner needs and organisational goals."],
    ["Learner support","Inclusive systems for identifying needs and improving learner outcomes."]
  ];
  main.innerHTML = page("Professional Training", "Training", `
    <div class="training-page">
      <section class="training-hero" aria-labelledby="training-hero-title">
        <div class="training-hero__copy">
          <span class="eyebrow">Staff Training • Professional Development • Community Learning</span>
          <h2 id="training-hero-title">Practical learning for stronger educational practice.</h2>
          <p class="lead">AJIS provides practical, purposeful training for educators, schools, school teams, organisations and communities.</p>
          <ul class="training-audiences" aria-label="Who training is for">
            <li>Educators</li><li>Schools and teams</li><li>Organisations</li><li>Communities</li>
          </ul>
          <a class="button" href="/consultation">Enquire About Training <span aria-hidden="true">→</span></a>
        </div>
        <figure class="training-hero__visual">
          <img src="/assets/images/website-updates/training-educators-workshop.jpg" alt="Adult educators taking notes during a professional development session" width="1280" height="854" fetchpriority="high">
          <figcaption>Illustrative photo: educators at a professional development day, Ramstein Air Base, 2025. U.S. Air Force / Senior Airman Tabatha Chapman · Public domain · <a href="https://commons.wikimedia.org/wiki/File:Ramstein_Child_and_Youth_Program_educators_gain_professional_development_with_workshops_(8959495).jpg" target="_blank" rel="noopener noreferrer">Source</a></figcaption>
        </figure>
      </section>
      <section class="training-programmes" aria-labelledby="training-programmes-title">
        <div class="section-heading">
          <span class="eyebrow">Training areas</span>
          <h2 id="training-programmes-title">Learning shaped around practice</h2>
          <p>Explore the focus areas currently offered by AJIS.</p>
        </div>
        <div class="grid grid-3 training-grid">${programmes.map(([title,description],index)=>`<article class="card training-card">
          <span class="card-kicker">${String(index+1).padStart(2,"0")} / ${["Practice","Foundations","Literacy","Design","Outcomes"][index]}</span>
          <h3>${escapeHtml(title)}</h3>
          <details class="training-card__details"><summary>Explore this focus area <span aria-hidden="true">+</span></summary>
            <p>${escapeHtml(description)}</p>
            <a class="text-link" href="/consultation">Ask about this training <span aria-hidden="true">→</span></a>
          </details>
        </article>`).join("")}</div>
        <aside class="training-card training-card--closing">
          <span class="card-kicker">Working together</span><h3>Confident teams. Better learning.</h3>
          <p>Practical learning that strengthens professional confidence and supports lasting outcomes.</p>
          <a class="button" href="/consultation">Discuss your training needs <span aria-hidden="true">→</span></a>
        </aside>
      </section>
    </div>`);
}

function renderConsultation() {
  main.innerHTML = page("Educational & Organisational Consultation", "Consultation", `
    <div class="consultation-page">
      <section class="consultation-overview" aria-labelledby="consultation-overview-title">
        <span class="eyebrow">A thoughtful partner in progress</span>
        <h2 id="consultation-overview-title">Expert insight for leaders and organisations</h2>
        <p>We help education professionals and organisations make sense of complex learning challenges and shape practical next steps.</p>
        <ul class="consultation-audiences">
          <li>School and organisational leaders</li>
          <li>Educational professionals</li>
          <li>Organisations seeking expert insight</li>
        </ul>
        <p>Support can focus on inclusion, literacy, curriculum, learning design, learner support and professional practice.</p>
        <div class="consultation-focus" aria-label="Consultation focus areas">
          <span>Inclusion</span><span>Literacy</span><span>Curriculum</span>
          <span>Learning design</span><span>Learner support</span><span>Professional practice</span>
        </div>
        <figure class="consultation-image">
          <img src="/assets/images/website-updates/consultation-educator-session.jpg" alt="An adult facilitator speaking with professional development participants" width="1280" height="854" loading="lazy" decoding="async">
          <figcaption>Illustrative photo: a professional learning session at Ramstein Air Base, 2025. U.S. Air Force / Senior Airman Tabatha Chapman · Public domain · <a href="https://commons.wikimedia.org/wiki/File:Ramstein_Child_and_Youth_Program_educators_gain_professional_development_with_workshops_(8959494).jpg" target="_blank" rel="noopener noreferrer">Source</a></figcaption>
        </figure>
      </section>
      <form class="form-panel consultation-form" id="consultation-form" aria-labelledby="consultation-form-title">
        <div class="consultation-form__heading">
          <span class="eyebrow">Let's explore what you need</span>
          <h2 id="consultation-form-title">Book a consultation</h2>
          <p>Tell us a little about your organisation and the support you are looking for.</p>
        </div>
        <div id="consultation-message" role="status" aria-live="polite"></div>
        <div class="form-grid">
          <label>Full name *<input name="name" required></label>
          <label>Email address *<input name="email" type="email" required></label>
          <label class="full">Organisation<input name="organisation"></label>
          <label class="full">How can AJIS support you? *<textarea name="message" required></textarea></label>
          <div class="full"><button class="button" type="submit">Send enquiry <span aria-hidden="true">→</span></button></div>
        </div>
      </form>
    </div>`);
  document.querySelector("#consultation-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('button[type="submit"]');
    const message = document.querySelector("#consultation-message");
    const data = Object.fromEntries(new FormData(form));
    button.disabled = true;
    message.textContent = "";
    try {
      const response = await fetch("/api/consultation",{method:"POST",headers:{ "Content-Type":"application/json" },body:JSON.stringify(data)});
      const result = await response.json();
      const text = result.message || result.error || (response.ok ? "Thank you. Your enquiry has been received." : "We could not submit your enquiry. Please try again.");
      message.innerHTML = `<div class="notice ${response.ok?"success":"error"}">${escapeHtml(text)}</div>`;
      if (response.ok) form.reset();
    } catch (error) {
      message.innerHTML = `<div class="notice error">${escapeHtml("We could not confirm that your enquiry was received. Please try again or email ajis.tuition@gmail.com.")}</div>`;
    } finally {
      button.disabled = false;
    }
  });
}

async function renderInsights() {
  let articles = [];
  let loadError = false;
  try {
    const response = await fetch("/api/blog");
    if (!response.ok) throw new Error(`Insights request failed with status ${response.status}`);
    articles = await response.json();
  } catch (error) {
    loadError = true;
    console.error("Unable to load AJIS Insights articles.", error);
  }
  if (!Array.isArray(articles)) articles = [];
  const isEditorialFallback = articles.length === 0;
  if (isEditorialFallback) {
    articles = [
      {
        category:"General guidance",
        title:"Build a learning routine that fits adult life",
        description:"A practical way to make room for learning alongside work, family and other commitments.",
        body:"Start with a clear, practical goal, such as completing one module or becoming comfortable with one workplace process.\n\nChoose a regular weekly window that fits your existing commitments. A manageable, repeatable plan can be easier to keep than an ambitious schedule that leaves no room for change.\n\nKeep your materials in one place, note questions as they arise and review what you can apply after each session.\n\nIf you need support, discuss a format that fits your availability and access needs."
      },
      {
        category:"General guidance",
        title:"A practical checklist for planning staff training",
        description:"Use a clear need, an observable outcome and time to practise as a starting point for a session.",
        body:"Start from a real task or challenge participants need to handle.\n\nDescribe what people should be able to do after the session in clear, observable language.\n\nUse a scenario or activity that mirrors the work, allow time to try it and collect questions.\n\nAgree what follow-up resource or conversation could help people use the learning in their role.\n\nReview what worked and what still needs support."
      },
      {
        category:"General guidance",
        title:"Make learning materials easier to use",
        description:"Small choices in structure and presentation can make information clearer to navigate.",
        body:"Use clear headings, short paragraphs, plain language and consistent formatting. Check that colour contrast is readable and that images have useful alternative text.\n\nFor live sessions, make materials available in advance where possible. Explain activities in both spoken and written form, and allow time for people to read and respond.\n\nAsk participants what helps them access the content, then use that feedback when preparing the next version."
      }
    ];
  }
  main.innerHTML = page("Insights", "Ideas and resources for brighter learning", `
    <div class="insights-page">
      <div class="insights-intro">
        <div><p class="lead">Thoughtful educational advice, current perspectives and practical resources for families, learners and education communities.</p></div>
        <div class="insights-tags" aria-label="Resources for"><span>Parents & carers</span><span>Schools & teachers</span><span>Learners</span><span>Organisations</span></div>
      </div>
      ${isEditorialFallback ? `<p class="insights-editorial-note">${loadError ? "Published articles could not be loaded. The practical guides below are general guidance, not news, research results, case studies or formal policies." : "Practical general guidance from AJIS. These guides are not news, research results, case studies or formal policies."}</p>` : ""}
      <div class="article-grid">${articles.map(articleTemplate).join("")}</div>
      <dialog class="article-reader" id="article-reader" aria-labelledby="article-reader-title"></dialog>
    </div>`);
  const reader = main.querySelector("#article-reader");
  main.querySelectorAll("[data-article-open]").forEach((button) => {
    button.addEventListener("click", () => {
      const article = articles[Number(button.dataset.articleOpen)];
      if (!article) return;
      reader.innerHTML = articleReaderTemplate(article);
      reader.showModal();
      reader.querySelector("[data-article-close]").focus();
    });
  });
  reader.addEventListener("click", (event) => {
    if (event.target === reader || event.target.closest("[data-article-close]")) reader.close();
  });
}
function articleBodyMarkup(body) {
  return String(body || "").split(/\r?\n\s*\r?\n/).map((paragraph) => paragraph.trim()).filter(Boolean)
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\r?\n/g,"<br>")}</p>`).join("");
}
function articleReaderTemplate(article) {
  return `<div class="article-reader__panel">
    <button class="article-reader__close" type="button" data-article-close aria-label="Close article">×</button>
    <span class="eyebrow">${escapeHtml(article.category || "AJIS Insights")}</span>
    <h2 id="article-reader-title">${escapeHtml(article.title || "Article")}</h2>
    ${article.publicationDate ? `<time>${escapeHtml(article.publicationDate)}</time>` : ""}
    ${article.description ? `<p class="lead">${escapeHtml(article.description)}</p>` : ""}
    ${articleBodyMarkup(article.body)}
    ${article.caption ? `<p class="article-reader__caption">${escapeHtml(article.caption)}</p>` : ""}
  </div>`;
}
function articleTemplate(article, index) {
  let media = "";
  if (article.image) media = `<img src="${escapeHtml(article.image)}" alt="${escapeHtml(article.title || "Article")}" loading="lazy" decoding="async">`;
  if (article.videoUrl) media += videoEmbed(article.videoUrl);
  const preview = article.description || String(article.body || "").slice(0,200);
  return `<article class="article">${media}<div class="article-body">
    ${article.category ? `<span class="article-category">${escapeHtml(article.category)}</span>` : ""}
    ${article.publicationDate ? `<time>${escapeHtml(article.publicationDate)}</time>` : ""}
    <h3>${escapeHtml(article.title || "Article")}</h3>
    ${preview ? `<p>${escapeHtml(preview)}</p>` : ""}
    <button class="text-link article-read-button" type="button" data-article-open="${index}">Read article <span aria-hidden="true">→</span></button>
  </div></article>`;
}
function videoEmbed(url) {
  if (!url) return "";
  const youtube = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/))([^?&/]+)/);
  if (youtube) return `<iframe src="https://www.youtube.com/embed/${escapeHtml(youtube[1])}" title="AJIS video" allowfullscreen></iframe>`;
  return `<video controls><source src="${escapeHtml(url)}"></video>`;
}

function renderServices() {
  const services = [
    {name:"Tuition",description:"Personalised learning for learners at key stages and beyond.",link:"/tuition",group:"Learners and families"},
    {name:"Educational Consultancy",description:"Practical educational insight for schools and organisations.",link:"/consultation",group:"Schools, educators and organisations"},
    {name:"Curriculum Development",description:"Coherent curriculum planning responsive to learners and context.",link:"/consultation",group:"Schools, educators and organisations"},
    {name:"Learning Design",description:"Purposeful learning experiences that support clear outcomes.",link:"/consultation",group:"Schools, educators and organisations"},
    {name:"Early Years Education",description:"Inclusive and developmentally appropriate early learning support.",link:"/training",group:"Learners and families"},
    {name:"Literacy Development",description:"Focused support for reading, writing and communication.",link:"/training",group:"Learners and families"},
    {name:"SEND and Inclusive Education",description:"Approaches that support access, participation and belonging.",link:"/training",group:"Schools, educators and organisations"},
    {name:"Staff Training and Professional Development",description:"Focused training for professional and organisational growth.",link:"/training",group:"Schools, educators and organisations"},
    {name:"Learner Support",description:"Individual support that strengthens confidence and progress.",link:"/tuition",group:"Learners and families"},
    {name:"Parent and Community Learning",description:"Learning opportunities for families and communities.",link:"/training",group:"Learners and families"},
    {name:"Educational Programme Design",description:"Structured programmes shaped around defined needs and aims.",link:"/consultation",group:"Schools, educators and organisations"}
  ];
  const groups = ["Learners and families","Schools, educators and organisations"];
  main.innerHTML = page("Our Services", "Purposeful support for learners and learning communities", `
    <div class="services-page">
      <section class="services-hero" aria-labelledby="services-hero-title">
        <div class="services-hero__copy">
          <span class="eyebrow">Connected learning support</span>
          <h2 id="services-hero-title">A thoughtful approach, shaped around your learning needs.</h2>
          <p class="lead">From individual tuition to organisational learning support, AJIS brings an inclusive approach to every service.</p>
          <div class="services-hero__actions"><span class="services-count"><strong>11</strong><small>connected services</small></span><a class="button" href="/consultation">Discuss your needs <span aria-hidden="true">→</span></a></div>
        </div>
        <figure class="services-hero__visual">
          <img src="/assets/images/website-updates/services-professional-learning.jpg" alt="An adult educator taking part in a hands-on professional learning workshop" width="1280" height="1707" loading="lazy" decoding="async">
          <figcaption>Illustrative photo: professional development workshop · MOAeducation · <a href="https://commons.wikimedia.org/wiki/File:Professional_development_workshop.jpg" target="_blank" rel="noopener noreferrer">Source</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a></figcaption>
        </figure>
      </section>
      ${groups.map((group) => `<section class="service-group" aria-labelledby="service-group-${groups.indexOf(group)}">
        <div class="service-group__heading"><span class="eyebrow">${group === "Learners and families" ? "Personal and community learning" : "Professional and organisational learning"}</span><h2 id="service-group-${groups.indexOf(group)}">${escapeHtml(group)}</h2></div>
        <div class="grid grid-3 services-grid">${services.filter((service)=>service.group===group).map((service)=>`<article class="card service-card">
          <span class="service-card__number">${String(services.indexOf(service)+1).padStart(2,"0")}</span>
          <h3>${escapeHtml(service.name)}</h3>
          <details class="service-card__details"><summary>Explore service <span aria-hidden="true">+</span></summary>
            <p>${escapeHtml(service.description)}</p>
            <a class="text-link" href="${escapeHtml(service.link)}">Go to ${escapeHtml(service.link === "/tuition" ? "Tuition" : service.link === "/training" ? "Training" : "Consultation")} <span aria-hidden="true">→</span></a>
          </details>
        </article>`).join("")}</div>
      </section>`).join("")}
    </div>`);
}

function renderAboutAjis() {
  main.innerHTML = page("About AJIS", "The people-first approach behind our work", `
    <div class="about-hero">
      <div class="about-hero__copy">
        <div class="about-brand-lockup"><img src="/assets/images/branding/ajis-logo.jpg" alt="AJIS Learning Solutions logo" width="160" height="160" loading="lazy" decoding="async"><span><strong>AJIS</strong><small>Learning Solutions</small></span></div>
        <span class="eyebrow">Who we are</span><h2>Learning should make room for every learner to grow.</h2>
        <p class="lead">AJIS Learning Solutions transforms learning through expert educational consultancy, innovative learning solutions and professional development.</p>
        <a class="text-link" href="/about-founder">Meet our founder <span aria-hidden="true">→</span></a>
      </div>
      <figure class="about-hero__image">
        <img src="/assets/images/website-updates/tulane-classroom-2010.jpg" alt="Students attending an anthropology class in Dinwiddie Hall at Tulane University" width="1920" height="1271" loading="lazy" decoding="async">
        <figcaption>“Classroom in Dinwiddie Hall, Tulane University, November 2010” · Tulane Public Relations · <a href="https://commons.wikimedia.org/wiki/File:Classroom_in_Dinwiddie_Hall,_Tulane_University,_November_2010.jpg" target="_blank" rel="noopener noreferrer">Source</a> · <a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noopener noreferrer">CC BY 2.0</a> · Illustrative image, not an AJIS classroom.</figcaption>
      </figure>
    </div>
    <section class="about-purpose" aria-labelledby="about-purpose-title">
      <div><span class="eyebrow">Our purpose and focus</span><h2 id="about-purpose-title">Purposeful, inclusive learning experiences.</h2></div>
      <p>AJIS works with learners, families, educators, schools, organisations and communities to shape purposeful, inclusive learning experiences. Its work includes educational consultancy, learning solutions and professional development.</p>
    </section>
    <div class="about-values">
      <article class="mission-card"><span class="eyebrow">Our mission</span><h2>Inspire Confidence.<br>Unlock Potential.</h2></article>
      <article class="vision-card"><span class="eyebrow">Our vision</span><h3>A trusted educational partner.</h3><p>To be a trusted educational partner that supports purposeful, inclusive and meaningful learning outcomes.</p></article>
    </div>
    <section class="values-section"><div class="section-heading"><span class="eyebrow">What guides us</span><h2>Our values</h2></div><div class="grid grid-4">
      <article class="value-item"><span>01</span><h3>People first</h3></article><article class="value-item"><span>02</span><h3>Inclusive by design</h3></article><article class="value-item"><span>03</span><h3>Purposeful learning</h3></article><article class="value-item"><span>04</span><h3>Partnership and collaboration</h3></article>
    </div></section>`);
}

function renderFounder() {
  main.innerHTML = page("About the Founder", "Meet the person behind AJIS Learning Solutions", `
    <div class="founder-profile">
      <div class="founder-image-wrap"><img class="founder-portrait" src="/assets/images/founder/itoro-akie.jpg" alt="Portrait of Itoro- Akie" width="899" height="1080" fetchpriority="high"><span class="founder-image-caption">AJIS Learning Solutions</span></div>
      <div class="founder-copy">
        <span class="eyebrow">Founder & educational professional</span><h2>Itoro- Akie</h2>
        <p class="lead">Learning Solutions Specialist, Educational Consultant and Early Years Professional.</p>
        <p>Itoro- Akie has extensive experience designing and delivering impactful learning experiences for children, young people, educators and communities. Her work is grounded in meaningful learning, stronger educational practice and the potential of every learner.</p>
        <div class="founder-roles"><span>Learning Solutions Specialist</span><span>Educational Consultant</span><span>Early Years Professional</span></div>
        <a class="button" href="/our-services">Explore AJIS Services <span aria-hidden="true">→</span></a>
      </div>
    </div>
    <div class="founder-background">
      <article class="founder-detail"><span class="eyebrow">Professional background</span><h3>Experience across UK educational settings</h3><p>Teaching, educational leadership, consultancy, curriculum development, training and educational programme design.</p></article>
      <article class="founder-detail founder-detail--expertise"><span class="eyebrow">Areas of expertise</span><div class="expertise-list"><span>Educational consultancy</span><span>Learning and curriculum design</span><span>Literacy development</span><span>Early Years Education</span><span>SEND and inclusive education</span><span>Staff training</span><span>Learner support</span></div></article>
      <article class="founder-detail"><span class="eyebrow">Her educational philosophy</span><h3>Confidence, capability and progress</h3><p>Itoro- Akie is passionate about helping individuals and organisations unlock potential, strengthen educational practice and create meaningful learning experiences.</p></article>
    </div>`);
}

async function renderTestimonials() {
  let items = [];
  try { items = await (await fetch("/api/testimonials")).json(); } catch (_) {}
  main.innerHTML = page("Testimonials", "Experiences from the AJIS community", `
    <div class="testimonial-intro"><div><span class="eyebrow">Experiences from the AJIS community</span><p class="lead">Every learning journey is personal. This space is for the voices and experiences of the people and organisations AJIS works with.</p></div><span class="testimonial-mark" aria-hidden="true">“</span></div>
    ${items.length ? `<div class="grid grid-2">${items.map(testimonialTemplate).join("")}</div>` : `<div class="testimonial-empty"><div class="testimonial-empty__icon" aria-hidden="true">“</div><div><span class="eyebrow">A space for your story</span><h2>Customer testimonials</h2><p>Written and video testimonials will be shared here as customers choose to contribute. No reviews are shown until they are added and approved by AJIS.</p></div><a class="text-link" href="/consultation">Get in touch with AJIS <span aria-hidden="true">→</span></a></div>`}`);
}
function testimonialTemplate(item) {
  return `<article class="card testimonial">${item.image ? `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name||"Customer")}" loading="lazy" decoding="async">` : ""}${item.videoUrl ? videoEmbed(item.videoUrl) : ""}<blockquote>“${escapeHtml(item.review||item.description||"")}”</blockquote><strong>${escapeHtml(item.name||"")} </strong><span>${escapeHtml(item.service||"")}</span>${item.caption ? `<small>${escapeHtml(item.caption)}</small>` : ""}</article>`;
}

async function renderAdmin() {
  const statusResponse = await fetch("/api/admin/status");
  const status = await statusResponse.json();
  if (!status.authenticated) {
    main.innerHTML = `<section class="admin"><div class="form-panel" style="max-width:460px;margin:auto">
      <span class="eyebrow">AJIS secure administration</span><h1>${status.configured ? "Sign in" : "Initial setup"}</h1><div id="admin-message"></div>
      ${status.configured ? `
      <form id="admin-login" class="form-grid"><label class="full">Password *<input name="password" type="password" required></label><div class="full"><button class="button" type="submit">Sign in</button></div></form>` : `
      <form id="admin-setup" class="form-grid">
        <label class="full">One-time setup token *<input name="token" type="password" required></label>
        <label class="full">Create administrator password *<input name="password" type="password" minlength="12" required></label>
        <div class="full"><button class="button" type="submit">Configure administrator</button></div>
      </form>`}
    </div></section>`;
    if (status.configured) {
      document.querySelector("#admin-login").addEventListener("submit", async (event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget));
        const response = await fetch("/api/admin/login",{method:"POST",headers:{ "Content-Type":"application/json" },body:JSON.stringify(data)});
        if (response.ok) renderAdmin();
        else document.querySelector("#admin-message").innerHTML = `<div class="notice error">${escapeHtml((await response.json()).error)}</div>`;
      });
    } else {
      document.querySelector("#admin-setup").addEventListener("submit", async (event) => {
        event.preventEvent?.();
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget));
        const response = await fetch("/api/admin/setup",{method:"POST",headers:{ "Content-Type":"application/json" },body:JSON.stringify(data)});
        if (response.ok) renderAdmin();
        else document.querySelector("#admin-message").innerHTML = `<div class="notice error">${escapeHtml((await response.json()).error)}</div>`;
      });
    }
    document.title = "Administration | AJIS Learning Solutions";
    return;
  }

  main.innerHTML = `<section class="admin">
    <div style="display:flex;justify-content:space-between;align-items:center"><div><span class="eyebrow">Secure administrator area</span><h1>Website Management</h1></div><button class="small-button" id="admin-logout">Sign out</button></div>
    <div class="admin-tabs"><button class="active" data-admin-tab="blog">Blog</button><button data-admin-tab="testimonials">Testimonials</button><button data-admin-tab="content">Homepage content</button><button data-admin-tab="submissions">Private submissions</button></div>
    <div id="admin-content"></div>
  </section>`;
  document.querySelector("#admin-logout").addEventListener("click", async () => {
    await fetch("/api/admin/logout",{method:"POST"});
    renderAdmin();
  });
  document.querySelectorAll("[data-admin-tab]").forEach((button) => button.addEventListener("click", () => {
    document.querySelectorAll("[data-admin-tab]").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    renderAdminPanel(button.dataset.adminTab);
  }));
  renderAdminPanel("blog");
  document.title = "Administration | AJIS Learning Solutions";
}

async function renderAdminPanel(tab) {
  const box = document.querySelector("#admin-content");
  if (tab === "blog") {
    const items = await (await fetch("/api/admin/blog")).json();
    box.innerHTML = `<div class="admin-panel">
      <h2>Blog articles</h2>
      <form id="blog-form" class="form-grid">
        <input type="hidden" name="id">
        <label>Title *<input name="title" required></label>
        <label>Category<input name="category"></label>
        <label>Publication date<input name="publicationDate" type="date"></label>
        <label class="full">Description<textarea name="description"></textarea></label>
        <label class="full">Article content<textarea name="body"></textarea></label>
        <label>Image URL<input name="image"></label>
        <label>Video URL or YouTube link<input name="videoUrl"></label>
        <label class="full">Upload an image or video<input name="upload" type="file" accept="image/*,video/*"></label>
        <label class="full">Video/image caption<input name="caption"></label>
        <label>Publish<select name="published"><option value="false">Unpublished</option><option value="true">Published</option></select></label>
        <label>Archive<select name="archived"><option value="false">Active</option><option value="true">Archived</option></select></label>
        <div class="full"><button class="button" type="submit">Save article</button> <button class="small-button" type="button" id="blog-reset">Clear</button></div>
        <div class="full" id="entry-message" role="status"></div>
      </form>
      ${adminTable(items, ["title","publicationDate","published","archived"], "blog")}
    </div>`;
    bindAdminTable(box, "blog");
  } else if (tab === "testimonials") {
    const items = await (await fetch("/api/admin/testimonials")).json();
    box.innerHTML = `<div class="admin-panel"><h2>Testimonials</h2>
      <form id="testimonial-form" class="form-grid">
        <input type="hidden" name="id">
        <label>Customer name<input name="name"></label>
        <label>Relevant service<input name="service"></label>
        <label class="full">Written experience<textarea name="review"></textarea></label>
        <label>Photograph URL<input name="image"></label>
        <label>Video URL or YouTube link<input name="videoUrl"></label>
        <label class="full">Upload a photograph or video<input name="upload" type="file" accept="image/*,video/*"></label>
        <label class="full">Caption / description<input name="caption"></label>
        <label>Publish<select name="published"><option value="false">Unpublished</option><option value="true">Published</option></select></label>
        <div class="full"><button class="button" type="submit">Save testimonial</button> <button class="small-button" type="button" id="testimonial-reset">Clear</button></div>
        <div class="full" id="entry-message" role="status"></div>
      </form>
      ${adminTable(items, ["name","service","published"], "testimonial")}
    </div>`;
    bindAdminTable(box, "testimonial");
  } else if (tab === "content") {
    const content = await (await fetch("/api/content")).json();
    box.innerHTML = `<div class="admin-panel"><h2>Homepage content</h2><form id="content-form" class="form-grid">
      <label class="full">Short introduction<textarea name="homeIntro" required>${escapeHtml(content.homeIntro||"")}</textarea></label>
      <label class="full">Approved homepage image URL<input name="homeImage" value="${escapeHtml(content.homeImage||"")}" required></label>
      <div class="full"><button class="button" type="submit">Save homepage</button></div>
    </form><div id="content-message"></div></div>`;
    document.querySelector("#content-form").addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(event.currentTarget));
      const response = await fetch("/api/admin/content",{method:"PUT",headers:{ "Content-Type":"application/json" },body:JSON.stringify(data)});
      document.querySelector("#content-message").innerHTML = `<div class="notice ${response.ok?"success":"error"}">${response.ok?"Homepage content saved.":"Unable to save homepage content."}</div>`;
    });
  } else {
    const submissions = await (await fetch("/api/admin/submissions")).json();
    box.innerHTML = `<div class="admin-panel"><h2>Private registrations and enquiries</h2><div class="notice">This information is available only to authenticated administrators.</div><div style="overflow:auto;margin-top:12px"><table class="admin-table"><thead><tr><th>Reference</th><th>Type</th><th>Received</th><th>Details</th></tr></thead><tbody>${submissions.slice().reverse().map((item)=>`<tr><td>${escapeHtml(item.id)}</td><td>${escapeHtml(item.type)}</td><td>${escapeHtml(item.receivedAt)}</td><td><pre style="white-space:pre-wrap;max-width:440px">${escapeHtml(JSON.stringify(item,null,2))}</pre></td></tr>`).join("")}</tbody></table></div></div>`;
  }
}

function adminTable(items, fields, kind) {
  if (!items.length) return `<p>No ${kind === "blog" ? "articles" : "testimonials"} yet.</p>`;
  return `<div style="overflow:auto;margin-top:16px"><table class="admin-table"><thead><tr>${fields.map((field)=>`<th>${escapeHtml(field)}</th>`).join("")}<th>Actions</th></tr></thead><tbody>${items.map((item)=>`<tr>${fields.map((field)=>`<td>${escapeHtml(String(item[field]??""))}</td>`).join("")}<td><div class="admin-row-actions"><button class="small-button" data-edit="${escapeHtml(item.id)}">Edit</button><button class="small-button" data-toggle="${escapeHtml(item.id)}">${item.published?"Unpublish":"Publish"}</button><button class="small-button" data-delete="${escapeHtml(item.id)}">Delete</button></div></td></tr>`).join("")}</tbody></table></div>`;
}

function bindAdminTable(box, kind) {
  const isBlog = kind === "blog";
  const prefix = isBlog ? "blog" : "testimonial";
  const form = box.querySelector(`#${prefix}-form`);
  const reset = box.querySelector(`#${prefix}-reset`);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const upload = data.upload;
    delete data.upload;
    if (upload?.size) {
      const uploadForm = new FormData();
      uploadForm.append("file", upload);
      const mediaResponse = await fetch("/api/admin/upload", { method:"POST", body:uploadForm });
      const media = await mediaResponse.json();
      if (!mediaResponse.ok) {
        box.querySelector("#entry-message").innerHTML = `<div class="notice error">${escapeHtml(media.error || "The media could not be uploaded.")}</div>`;
        return;
      }
      data[upload.type.startsWith("video/") ? "videoUrl" : "image"] = media.url;
    }
    data.published = data.published === "true";
    if (isBlog) data.archived = data.archived === "true";
    const id = data.id;
    delete data.id;
    const response = await fetch(id ? `/api/admin/${isBlog?"blog":"testimonials"}/${encodeURIComponent(id)}` : `/api/admin/${isBlog?"blog":"testimonials"}`,{method:id?"PUT":"POST",headers:{ "Content-Type":"application/json" },body:JSON.stringify(data)});
    if (response.ok) renderAdminPanel(isBlog?"blog":"testimonials");
    else {
      const result = await response.json();
      box.querySelector("#entry-message").innerHTML = `<div class="notice error">${escapeHtml(result.error || "The entry could not be saved.")}</div>`;
    }
  });
  reset?.addEventListener("click", () => form.reset());
  box.querySelectorAll("[data-edit]").forEach((button) => button.addEventListener("click", async () => {
    const items = await (await fetch(`/api/admin/${isBlog?"blog":"testimonials"}`)).json();
    const item = items.find((entry) => entry.id === button.dataset.edit);
    if (!item) return;
    for (const [key,value] of Object.entries(item)) {
      const field = form.elements[key];
      if (field) field.value = value === true ? "true" : value === false ? "false" : (value ?? "");
    }
  }));
  box.querySelectorAll("[data-toggle]").forEach((button) => button.addEventListener("click", async () => {
    const items = await (await fetch(`/api/admin/${isBlog?"blog":"testimonials"}`)).json();
    const item = items.find((entry) => entry.id === button.dataset.toggle);
    if (!item) return;
    await fetch(`/api/admin/${isBlog?"blog":"testimonials"}/${encodeURIComponent(item.id)}`,{method:"PUT",headers:{ "Content-Type":"application/json" },body:JSON.stringify({published:!item.published})});
    renderAdminPanel(isBlog?"blog":"testimonials");
  }));
  box.querySelectorAll("[data-delete]").forEach((button) => button.addEventListener("click", async () => {
    if (!confirm("Delete this entry?")) return;
    await fetch(`/api/admin/${isBlog?"blog":"testimonials"}/${encodeURIComponent(button.dataset.delete)}`,{method:"DELETE"});
    renderAdminPanel(isBlog?"blog":"testimonials");
  }));
}

navigate(location.pathname, true);
