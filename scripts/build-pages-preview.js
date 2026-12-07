const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const output = path.resolve(process.argv[2] || path.join(root, "dist"));
const publicDir = path.join(root, "public");
const basePath = process.env.PREVIEW_BASE_PATH || "/ajis-learning-solutions-website";
if (!basePath.startsWith("/") || basePath.endsWith("/") || basePath.includes("..")) {
  throw new Error("PREVIEW_BASE_PATH must be an absolute path without a trailing slash.");
}
const files = [
  "index.html",
  "app.js",
  "styles.css",
  "assets/images/branding/ajis-logo.jpg",
  "assets/images/founder/itoro-akie.jpg",
  "assets/images/homepage/smiling-students.webp",
  "assets/images/website-updates/classroom.jpg",
  "assets/images/website-updates/learning.jpg",
  "assets/images/website-updates/workshop.jpg",
  "assets/images/website-updates/training-educators-workshop.jpg",
  "assets/images/website-updates/consultation-educator-session.jpg",
  "assets/images/website-updates/services-professional-learning.jpg",
  "assets/images/website-updates/tuition-graduate-students.jpg",
  "assets/images/website-updates/tulane-classroom-2010.jpg"
];
const routes = [
  "tuition",
  "training",
  "consultation",
  "insights",
  "our-services",
  "about-ajis",
  "about-founder",
  "testimonials",
  "admin"
];
const previewData = {
  "content.json": {
    homeIntro: "AJIS Learning Solutions works with learners, families, educators, schools, organisations and communities to shape purposeful, inclusive learning experiences.",
    homeImage: `${basePath}/assets/images/website-updates/classroom.jpg`
  },
  "blog.json": [],
  "testimonials.json": []
};

fs.mkdirSync(output, { recursive: true });

for (const file of files) {
  const source = path.join(publicDir, file);
  const destination = path.join(output, file);
  fs.mkdirSync(path.dirname(destination), { recursive: true });

  if (file === "index.html") {
    const html = fs.readFileSync(source, "utf8")
      .replace(/((?:href|src|data-route)=")\//g, `$1${basePath}/`);
    fs.writeFileSync(destination, html);
    fs.writeFileSync(path.join(output, "404.html"), html);
    for (const route of routes) {
      const routeDir = path.join(output, route);
      fs.mkdirSync(routeDir, { recursive: true });
      fs.writeFileSync(path.join(routeDir, "index.html"), html);
    }
  } else if (file === "app.js") {
    const app = fs.readFileSync(source, "utf8")
      .replaceAll('"/api/content"', '"/assets/preview/content.json"')
      .replaceAll('"/api/blog"', '"/assets/preview/blog.json"')
      .replaceAll('"/api/testimonials"', '"/assets/preview/testimonials.json"')
      .replace('if (path === "/admin") return renderAdmin();', 'if (path === "/admin") { main.innerHTML = page("Preview only", "AJIS Learning Solutions", "<div class=\\"card\\"><p>The administration area is not available in this client preview.</p></div>"); return; }')
      .replace(/(["'`])\/(?=[a-z])/g, `$1${basePath}/`)
      .replace(/(["'`])\/(["'`])/g, `$1${basePath}/$2`)
      .replace('function navigate(path, replace = false) {', `function navigate(path, replace = false) { const urlPath = path === "${basePath}/" ? path : \`\${path.replace(/\\/$/, "")}/\`; if (path !== "${basePath}/") path = path.replace(/\\/$/, "");`)
      .replace('if (location.pathname !== path) history[replace ? "replaceState" : "pushState"]({}, "", path);', 'if (location.pathname !== urlPath) history[replace ? "replaceState" : "pushState"]({}, "", urlPath);')
      .replace('async function render(path) {', `async function render(path) { if (path !== "${basePath}/") path = path.replace(/\\/$/, "");`);
    fs.writeFileSync(destination, app);
  } else {
    fs.copyFileSync(source, destination);
  }
}

const previewDataDir = path.join(output, "assets/preview");
fs.mkdirSync(previewDataDir, { recursive: true });
for (const [name, data] of Object.entries(previewData)) {
  fs.writeFileSync(path.join(previewDataDir, name), JSON.stringify(data));
}

console.log(`Built Pages preview in ${output}`);
