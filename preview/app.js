const main = document.querySelector("#main");
const menuButton = document.querySelector(".menu-button");
const nav = document.querySelector(".main-nav");
document.querySelector("#current-year").textContent = new Date().getFullYear();

menuButton.addEventListener("click", () => {
  const open = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!open));
  menuButton.setAttribute("aria-label", open ? "Open navigation" : "Close navigation");
  nav.hidden = open;
});
menuButton.setAttribute("aria-controls", "site-navigation");
window.addEventListener("resize", () => {
  if (window.innerWidth > 960) {
    nav.hidden = false;
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Open navigation");
  } else if (menuButton.getAttribute("aria-expanded") !== "true") {
    nav.hidden = true;
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && window.innerWidth <= 960 && menuButton.getAttribute("aria-expanded") === "true") {
    nav.hidden = true;
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Open navigation");
    menuButton.focus();
  }
});

document.addEventListener("click", (event) => {
  const link = event.target.closest("a");
  if (!link) return;
  if (link.origin === location.origin && link.pathname === location.pathname && link.hash) return;
  if (link.origin === location.origin) {
    event.preventDefault();
    navigate(link.pathname);
  }
});

function navigate(path, replace = false) { const urlPath = path === "/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/" ? path : `${path.replace(/\/$/, "")}/`; if (path !== "/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/") path = path.replace(/\/$/, "");
  if (location.pathname !== urlPath) history[replace ? "replaceState" : "pushState"]({}, "", urlPath);
  document.body.classList.toggle("home-page", path === "/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/");
  document.querySelectorAll(".main-nav a").forEach((link) => link.classList.toggle("active", link.dataset.route === path));
  nav.hidden = window.innerWidth <= 960;
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-label", "Open navigation");
  window.scrollTo(0, 0);
  render(path);
}
window.addEventListener("popstate", () => render(location.pathname));

function page(title, eyebrow, body) {
  document.title = `${title} | AJIS Learning Solutions`;
  return `<section class="page"><div class="page-header"><span class="eyebrow">${eyebrow}</span><h1>${title}</h1></div>${body}</section>`;
}
function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[char]);
}

async function render(path) { if (path !== "/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/") path = path.replace(/\/$/, "");
  if (path === "/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/tuition") return renderTuition();
  if (path === "/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/training") return renderTraining();
  if (path === "/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/consultation") return renderConsultation();
  if (path === "/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/insights") return renderInsights();
  if (path === "/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/our-services") return renderServices();
  if (path === "/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/about-ajis") return renderAboutAjis();
  if (path === "/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/about-founder") return renderFounder();
  if (path === "/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/testimonials") return renderTestimonials();
  if (path === "/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/admin") { main.innerHTML = page("Preview only", "AJIS Learning Solutions", "<div class=\"card\"><p>The administration area is not available in this client preview.</p></div>"); return; }
  if (path !== "/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/") {
    main.innerHTML = page("Page not found", "AJIS Learning Solutions", `<div class="card"><p>The requested page could not be found.</p><a class="button" href="/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/">Return Home</a></div>`);
    return;
  }
  await renderHome();
}

async function renderHome() {
  const defaultIntro = "AJIS Learning Solutions works with learners, families, educators, schools, organisations and communities to shape purposeful, inclusive learning experiences.";
  let content = { homeIntro:defaultIntro, homeImage:"/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/assets/images/website-updates/classroom.jpg" };
  try { content = await (await fetch("/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/assets/preview/content.json")).json(); } catch (_) {}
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
            <img src="/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/assets/images/homepage/smiling-students.webp" alt="Three smiling students with books and backpacks" fetchpriority="high" decoding="async" width="1629" height="1043">
          </picture>
          <div class="hero-callouts" role="group" aria-label="How AJIS supports learning">
            <svg class="hero-callout-arrow hero-callout-arrow--left" viewBox="0 0 120 90" aria-hidden="true">
              <path d="M5 78C36 69 70 52 105 15M91 15l14-2-2 14"/>
            </svg>
            <svg class="hero-callout-arrow hero-callout-arrow--centre" viewBox="0 0 120 110" aria-hidden="true">
              <path d="M60 104C58 72 53 43 60 12m-9 10 9-10 8 11"/>
            </svg>
            <svg class="hero-callout-arrow hero-callout-arrow--right" viewBox="0 0 120 90" aria-hidden="true">
              <path d="M115 78C84 69 50 52 15 15m14 0-14-2 2 14"/>
            </svg>
            <article class="hero-callout hero-callout--left">
              <span class="hero-callout__icon" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M3 5.5c3.5-1 6.5-.4 9 1.7v12c-2.5-2.1-5.5-2.7-9-1.7v-12ZM21 5.5c-3.5-1-6.5-.4-9 1.7v12c2.5-2.1 5.5-2.7 9-1.7v-12Z"/></svg>
              </span>
              <div><h2>PERSONALISED LEARNING</h2><p>Learning built around every learner's potential.</p></div>
            </article>
            <article class="hero-callout hero-callout--centre">
              <span class="hero-callout__icon" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="m2 9 10-5 10 5-10 5L2 9ZM6 11v5c4 3 8 3 12 0v-5M22 9v7"/></svg>
              </span>
              <div><h2>EXPERT EDUCATIONAL SUPPORT</h2><p>Tuition and inclusive learning.</p></div>
            </article>
            <article class="hero-callout hero-callout--right">
              <span class="hero-callout__icon" aria-hidden="true">
                <svg viewBox="0 0 24 24"><circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2.5 19a5.5 5.5 0 0 1 11 0M14 15a4.5 4.5 0 0 1 7.5 3"/></svg>
              </span>
              <div><h2>EMPOWERING EDUCATORS</h2><p>Professional training and consultancy.</p></div>
            </article>
          </div>
        </div>
      </div>
    </section>
    <section class="home-cta" aria-label="Contact AJIS">
      <p>Let's talk about learning.</p>
      <a href="/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/consultation">Start a conversation <span aria-hidden="true">→</span></a>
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

function renderTuition() {
  main.innerHTML = page("Begin a Learning Journey Built Around Potential.", "Tuition", `
    <div class="tuition-hero-bar"><p>Explore tuition programmes and subjects, then send a registration request securely to AJIS.</p><a class="button" href="#tuition-form">Register for Tuition <span aria-hidden="true">↓</span></a></div>
    <div class="form-layout">
      <aside class="card">
        <span class="eyebrow">Learning levels</span>
        <h2>Tuition programmes</h2>
        <h3>Key Stage 1</h3><p>All National Curriculum subjects.</p>
        <h3>Key Stage 2</h3><p>Reading, writing, grammar and mathematics.</p>
        <h3>Additional tuition</h3>
        <ul><li>GCSE English Language</li><li>GCSE English Literature</li><li>SATs Preparation</li><li>Grammar School Preparation</li><li>Mathematics</li><li>Maths and English</li><li>English only</li><li>A-Level English</li><li>Literary Analysis and Examination Preparation</li></ul>
      </aside>
      <form class="form-panel" id="tuition-form">
        <span class="eyebrow">WELCOME TO AJIS TUITION</span>
        <p><strong>Professional tuition tailored to meet individual learner's needs.</strong></p>
        <div id="tuition-message"></div>
        <div class="form-grid">
          <label class="full">Learning programme *
            <select name="programme" required><option value="">Select one</option><option>Online Tuition</option><option>Face 2 Face Tuition</option><option>Special Needs Tuition</option><option>Other</option></select>
          </label>
          <label class="full" id="other-programme" hidden>Programme details *<input name="otherProgramme"></label>
          <label class="full">Subject *<select name="subject" required><option value="">Select one</option><option>GCSE English Language</option><option>GCSE English Literature</option><option>SATs Preparation</option><option>Grammar School Preparation</option><option>Maths</option><option>Maths and English</option><option>English only</option><option>A-Level English</option><option>Literary Analysis and Examination Preparation</option></select></label>
          <label>Child's first name *<input name="childFirstName" required></label>
          <label>Child's last name *<input name="childLastName" required></label>
          <label>Gender<select name="gender"><option value="">Select</option><option>Female</option><option>Male</option><option>Prefer not to say</option></select></label>
          <label>Year group *<input name="yearGroup" required></label>
          <label class="full">Child's address<input name="address"></label>
          <label>Child's phone number<input name="childPhone" type="tel"></label>
          <label>Child's email address<input name="childEmail" type="email"></label>
          <label class="full">Special needs *<select name="specialNeeds" required><option value="">Select</option><option>Yes</option><option>No</option></select></label>
          <label>Parent/guardian full name *<input name="guardianName" required></label>
          <label>Parent/guardian phone number *<input name="guardianPhone" type="tel" required></label>
          <label class="full">Parent/guardian email address *<input name="guardianEmail" type="email" required></label>
          <label class="full">Registration date *<input name="registrationDate" type="date" required></label>
          <label class="full"><span><input name="acknowledged" type="checkbox" value="Yes" required style="width:auto"> I confirm that I have read and understood the registration information, including advance payment requirements and lesson access code arrangements.</span></label>
          <div class="full"><button class="button" type="submit">Submit application</button></div>
        </div>
        <p class="notice">Your booking will be confirmed through <strong>ajis.tuition@gmail.com</strong> within 24 hours. Advance payment and access codes for lesson access will be provided in the confirmation.</p>
      </form>
    </div>`);

  document.querySelector('[name="programme"]').addEventListener("change", (event) => {
    const other = document.querySelector("#other-programme");
    other.hidden = event.target.value !== "Other";
    other.querySelector("input").required = event.target.value === "Other";
  });
  document.querySelector('[name="registrationDate"]').value = new Date().toISOString().slice(0,10);
  document.querySelector("#tuition-form").addEventListener("submit", submitTuition);
}

async function submitTuition(event) {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.currentTarget));
  data.acknowledged = data.acknowledged === "Yes";
  const box = document.querySelector("#tuition-message");
  box.innerHTML = `<div class="notice">Submitting…</div>`;
  const response = await fetch("/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/api/tuition", { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(data) });
  const result = await response.json();
  box.innerHTML = `<div class="notice ${response.ok ? "success":"error"}">${escapeHtml(result.message || result.error)}</div>`;
  if (response.ok) event.currentTarget.reset();
}

function renderTraining() {
  main.innerHTML = page("Professional Training", "Training", `
    <div class="feature-panel"><div class="feature-copy">
      <span class="eyebrow">Staff Training • Professional Development • Community Learning</span>
      <p class="lead">AJIS provides practical, purposeful training for educators, schools, school teams, organisations and communities.</p>
      <a class="button" href="/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/consultation">Enquire About Training <span aria-hidden="true">→</span></a>
    </div><img class="feature-image" src="/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/assets/images/website-updates/workshop.jpg" alt="Professional learning workshop"></div>
    <div class="grid grid-3" style="margin-top:16px">
      <article class="card"><span class="card-kicker">01 / Practice</span><h3>Inclusive practice</h3><p>Approaches that recognise difference and remove barriers to learning.</p></article>
      <article class="card"><span class="card-kicker">02 / Foundations</span><h3>Early Years learning</h3><p>Purposeful early learning, curriculum awareness and developmentally appropriate practice.</p></article>
      <article class="card"><span class="card-kicker">03 / Literacy</span><h3>Literacy development</h3><p>Evidence-informed strategies for language, reading and literacy growth.</p></article>
      <article class="card"><span class="card-kicker">04 / Design</span><h3>Curriculum and learning design</h3><p>Coherent programmes aligned with learner needs and organisational goals.</p></article>
      <article class="card"><span class="card-kicker">05 / Outcomes</span><h3>Learner support</h3><p>Inclusive systems for identifying needs and improving learner outcomes.</p></article>
      <article class="card card--highlight"><span class="card-kicker">Working together</span><h3>Confident teams. Better learning.</h3><p>Practical learning that strengthens professional confidence and supports lasting outcomes.</p></article>
    </div>`);
}

function renderConsultation() {
  main.innerHTML = page("Educational & Organisational Consultation", "Consultation", `
    <div class="form-layout">
      <aside class="card consultation-card"><span class="eyebrow">A thoughtful partner in progress</span><h2>Expert insight for leaders and organisations</h2><p>We help education professionals and organisations make sense of complex learning challenges and shape practical next steps.</p><ul><li>School and organisational leaders</li><li>Educational professionals</li><li>Organisations seeking expert insight</li></ul><p>Support can focus on inclusion, literacy, curriculum, learning design, learner support and professional practice.</p><div class="consultation-image"><img src="/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/assets/images/website-updates/classroom.jpg" alt="Collaborative learning and education"></div></aside>
      <form class="form-panel" id="consultation-form">
        <span class="eyebrow">Let's explore what you need</span><h2>Book a consultation</h2><p>Tell us a little about your organisation and the support you are looking for.</p><div id="consultation-message"></div>
        <div class="form-grid">
          <label>Full name *<input name="name" required></label>
          <label>Email address *<input name="email" type="email" required></label>
          <label class="full">Organisation<input name="organisation"></label>
          <label class="full">How can AJIS support you? *<textarea name="message" required></textarea></label>
          <div class="full"><button class="button" type="submit">Send enquiry</button></div>
        </div>
      </form>
    </div>`);
  document.querySelector("#consultation-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const response = await fetch("/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/api/consultation",{method:"POST",headers:{ "Content-Type":"application/json" },body:JSON.stringify(data)});
    const result = await response.json();
    document.querySelector("#consultation-message").innerHTML = `<div class="notice ${response.ok?"success":"error"}">${escapeHtml(result.message||result.error)}</div>`;
    if (response.ok) event.currentTarget.reset();
  });
}

async function renderInsights() {
  let articles = [];
  try { articles = await (await fetch("/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/assets/preview/blog.json")).json(); } catch (_) {}
  main.innerHTML = page("Insights", "Ideas and resources for brighter learning", `
    <div class="insights-intro"><div><p class="lead">Thoughtful educational advice, current perspectives and practical resources for families, learners and education communities.</p></div><div class="insights-tags"><span>Parents & carers</span><span>Schools & teachers</span><span>Learners</span><span>Organisations</span></div></div>
    ${articles.length ? `<div class="article-grid">${articles.map(articleTemplate).join("")}</div>` : `<div class="insights-empty"><img src="/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/assets/images/website-updates/learning.jpg" alt="Learners building knowledge together"><div><span class="eyebrow">A growing library</span><h2>Ideas for learning, shared with purpose.</h2><p>Articles, educational advice and video resources will be added here. Visit again to discover new perspectives from AJIS.</p></div></div>`}`);
}
function articleTemplate(article) {
  let media = "";
  if (article.image) media = `<img src="${escapeHtml(article.image)}" alt="${escapeHtml(article.title)}">`;
  if (article.videoUrl) media += videoEmbed(article.videoUrl);
  return `<article class="article">${media}<div class="article-body">${article.category ? `<span class="article-category">${escapeHtml(article.category)}</span>` : ""}<time>${escapeHtml(article.publicationDate || "")}</time><h3>${escapeHtml(article.title)}</h3><p>${escapeHtml(article.description || "")}</p>${article.body ? `<p>${escapeHtml(article.body)}</p>` : ""}${article.caption ? `<p><small>${escapeHtml(article.caption)}</small></p>` : ""}</div></article>`;
}
function videoEmbed(url) {
  if (!url) return "";
  const youtube = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/))([^?&/]+)/);
  if (youtube) return `<iframe src="https://www.youtube.com/embed/${escapeHtml(youtube[1])}" title="AJIS video" allowfullscreen></iframe>`;
  return `<video controls><source src="${escapeHtml(url)}"></video>`;
}

function renderServices() {
  const services = [
    ["Tuition","Personalised learning for learners at key stages and beyond.","/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/tuition"],
    ["Educational Consultancy","Practical educational insight for schools and organisations.","/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/consultation"],
    ["Curriculum Development","Coherent curriculum planning responsive to learners and context.","/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/consultation"],
    ["Learning Design","Purposeful learning experiences that support clear outcomes.","/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/consultation"],
    ["Early Years Education","Inclusive and developmentally appropriate early learning support.","/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/training"],
    ["Literacy Development","Focused support for reading, writing and communication.","/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/training"],
    ["SEND and Inclusive Education","Approaches that support access, participation and belonging.","/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/training"],
    ["Staff Training and Professional Development","Focused training for professional and organisational growth.","/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/training"],
    ["Learner Support","Individual support that strengthens confidence and progress.","/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/tuition"],
    ["Parent and Community Learning","Learning opportunities for families and communities.","/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/training"],
    ["Educational Programme Design","Structured programmes shaped around defined needs and aims.","/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/consultation"]
  ];
  main.innerHTML = page("Our Services", "Purposeful support for learners and learning communities", `<div class="services-intro"><p class="lead">From individual tuition to organisation-wide learning support, AJIS brings a thoughtful, inclusive approach to every service.</p><a class="text-link" href="/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/consultation">Discuss your needs <span aria-hidden="true">→</span></a></div><div class="grid grid-3 services-grid">${services.map(([name,description,link],index)=>`<article class="card service-card"><span class="service-card__number">${String(index+1).padStart(2,"0")}</span><h3>${name}</h3><p>${description}</p><a class="text-link" href="${link}">More Information <span aria-hidden="true">↗</span></a></article>`).join("")}</div>`);
}

function renderAboutAjis() {
  main.innerHTML = page("About AJIS", "The people-first approach behind our work", `
    <div class="about-hero">
      <div><span class="eyebrow">Who we are</span><h2>Learning should make room for every learner to grow.</h2><p class="lead">AJIS Learning Solutions transforms learning through expert educational consultancy, innovative learning solutions and professional development.</p></div>
      <img src="/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/assets/images/website-updates/classroom.jpg" alt="Learners taking part in a supportive classroom">
    </div>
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
      <div class="founder-image-wrap"><img class="founder-portrait" src="/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/assets/images/founder/itoro-akie.jpg" alt="Portrait of Itoro- Akie"><span class="founder-image-caption">AJIS Learning Solutions</span></div>
      <div class="founder-copy"><span class="eyebrow">Founder & educational professional</span><h2>Itoro- Akie</h2><p class="lead">Learning Solutions Specialist, Educational Consultant and Early Years Professional.</p><p>Itoro- Akie has extensive experience designing and delivering impactful learning experiences for children, young people, educators and communities. Her work is grounded in meaningful learning, stronger educational practice and the potential of every learner.</p><div class="founder-roles"><span>Learning Solutions Specialist</span><span>Educational Consultant</span><span>Early Years Professional</span></div><a class="button" href="/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/our-services">Explore AJIS Services <span aria-hidden="true">→</span></a></div>
    </div>
    <div class="founder-background">
      <article class="founder-detail"><span class="eyebrow">Professional background</span><h3>Experience across UK educational settings</h3><p>Teaching, educational leadership, consultancy, curriculum development, training and educational programme design.</p></article>
      <article class="founder-detail founder-detail--expertise"><span class="eyebrow">Areas of expertise</span><div class="expertise-list"><span>Educational consultancy</span><span>Learning and curriculum design</span><span>Literacy development</span><span>Early Years Education</span><span>SEND and inclusive education</span><span>Staff training</span><span>Learner support</span></div></article>
      <article class="founder-detail"><span class="eyebrow">Her educational philosophy</span><h3>Confidence, capability and progress</h3><p>Itoro- Akie is passionate about helping individuals and organisations unlock potential, strengthen educational practice and create meaningful learning experiences.</p></article>
    </div>`);
}

async function renderTestimonials() {
  let items = [];
  try { items = await (await fetch("/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/assets/preview/testimonials.json")).json(); } catch (_) {}
  main.innerHTML = page("Testimonials", "Experiences from the AJIS community", `
    <div class="testimonial-intro"><div><p class="lead">Every learning journey is personal. This space is for the voices and experiences of the people and organisations AJIS works with.</p></div><span class="testimonial-mark" aria-hidden="true">“</span></div>
    ${items.length ? `<div class="grid grid-2">${items.map(testimonialTemplate).join("")}</div>` : `<div class="testimonial-empty"><div class="testimonial-empty__icon" aria-hidden="true">“</div><div><span class="eyebrow">A space for your story</span><h2>Customer testimonials</h2><p>Written and video testimonials will be shared here as customers choose to contribute. No reviews are shown until they are added and approved by AJIS.</p></div><a class="text-link" href="/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/consultation">Get in touch with AJIS <span aria-hidden="true">→</span></a></div>`}`);
}
function testimonialTemplate(item) {
  return `<article class="card testimonial">${item.image ? `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name||"Customer")}" style="width:100%;height:220px;object-fit:cover;border-radius:8px">` : ""}${item.videoUrl ? videoEmbed(item.videoUrl) : ""}<blockquote>“${escapeHtml(item.review||item.description||"")}”</blockquote><strong>${escapeHtml(item.name||"")} </strong><span>${escapeHtml(item.service||"")}</span>${item.caption ? `<small>${escapeHtml(item.caption)}</small>` : ""}</article>`;
}

async function renderAdmin() {
  const statusResponse = await fetch("/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/api/admin/status");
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
        const response = await fetch("/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/api/admin/login",{method:"POST",headers:{ "Content-Type":"application/json" },body:JSON.stringify(data)});
        if (response.ok) renderAdmin();
        else document.querySelector("#admin-message").innerHTML = `<div class="notice error">${escapeHtml((await response.json()).error)}</div>`;
      });
    } else {
      document.querySelector("#admin-setup").addEventListener("submit", async (event) => {
        event.preventEvent?.();
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget));
        const response = await fetch("/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/api/admin/setup",{method:"POST",headers:{ "Content-Type":"application/json" },body:JSON.stringify(data)});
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
    await fetch("/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/api/admin/logout",{method:"POST"});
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
    const items = await (await fetch("/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/api/admin/blog")).json();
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
    const items = await (await fetch("/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/api/admin/testimonials")).json();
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
    const content = await (await fetch("/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/assets/preview/content.json")).json();
    box.innerHTML = `<div class="admin-panel"><h2>Homepage content</h2><form id="content-form" class="form-grid">
      <label class="full">Short introduction<textarea name="homeIntro" required>${escapeHtml(content.homeIntro||"")}</textarea></label>
      <label class="full">Approved homepage image URL<input name="homeImage" value="${escapeHtml(content.homeImage||"")}" required></label>
      <div class="full"><button class="button" type="submit">Save homepage</button></div>
    </form><div id="content-message"></div></div>`;
    document.querySelector("#content-form").addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(event.currentTarget));
      const response = await fetch("/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/api/admin/content",{method:"PUT",headers:{ "Content-Type":"application/json" },body:JSON.stringify(data)});
      document.querySelector("#content-message").innerHTML = `<div class="notice ${response.ok?"success":"error"}">${response.ok?"Homepage content saved.":"Unable to save homepage content."}</div>`;
    });
  } else {
    const submissions = await (await fetch("/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/api/admin/submissions")).json();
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
      const mediaResponse = await fetch("/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/api/admin/upload", { method:"POST", body:uploadForm });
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
    const response = await fetch(id ? `/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/api/admin/${isBlog?"blog":"testimonials"}/${encodeURIComponent(id)}` : `/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/api/admin/${isBlog?"blog":"testimonials"}`,{method:id?"PUT":"POST",headers:{ "Content-Type":"application/json" },body:JSON.stringify(data)});
    if (response.ok) renderAdminPanel(isBlog?"blog":"testimonials");
    else {
      const result = await response.json();
      box.querySelector("#entry-message").innerHTML = `<div class="notice error">${escapeHtml(result.error || "The entry could not be saved.")}</div>`;
    }
  });
  reset?.addEventListener("click", () => form.reset());
  box.querySelectorAll("[data-edit]").forEach((button) => button.addEventListener("click", async () => {
    const items = await (await fetch(`/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/api/admin/${isBlog?"blog":"testimonials"}`)).json();
    const item = items.find((entry) => entry.id === button.dataset.edit);
    if (!item) return;
    for (const [key,value] of Object.entries(item)) {
      const field = form.elements[key];
      if (field) field.value = value === true ? "true" : value === false ? "false" : (value ?? "");
    }
  }));
  box.querySelectorAll("[data-toggle]").forEach((button) => button.addEventListener("click", async () => {
    const items = await (await fetch(`/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/api/admin/${isBlog?"blog":"testimonials"}`)).json();
    const item = items.find((entry) => entry.id === button.dataset.toggle);
    if (!item) return;
    await fetch(`/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/api/admin/${isBlog?"blog":"testimonials"}/${encodeURIComponent(item.id)}`,{method:"PUT",headers:{ "Content-Type":"application/json" },body:JSON.stringify({published:!item.published})});
    renderAdminPanel(isBlog?"blog":"testimonials");
  }));
  box.querySelectorAll("[data-delete]").forEach((button) => button.addEventListener("click", async () => {
    if (!confirm("Delete this entry?")) return;
    await fetch(`/gh/ajisearning-pixel/ajis-learning-solutions-website@client-preview/preview/api/admin/${isBlog?"blog":"testimonials"}/${encodeURIComponent(button.dataset.delete)}`,{method:"DELETE"});
    renderAdminPanel(isBlog?"blog":"testimonials");
  }));
}

navigate(location.pathname, true);
