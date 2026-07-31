import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const REQUIRED_SECTION_IDS = [
  "home",
  "learning-objectives",
  "what-is-phishing",
  "types-of-phishing",
  "red-flags",
  "fake-website-detection",
  "social-engineering",
  "realistic-examples",
  "prevention-checklist",
  "interactive-quiz",
  "resources-reporting",
  "key-takeaways",
  "about-project",
];

test("page contains every required training section and semantic landmarks", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

  for (const sectionId of REQUIRED_SECTION_IDS) {
    assert.match(html, new RegExp(`<section[^>]+id=["']${sectionId}["']`));
    assert.match(html, new RegExp(`href=["']#${sectionId}["']`));
  }

  for (const landmark of ["header", "nav", "main", "footer"]) {
    assert.match(html, new RegExp(`<${landmark}\\b`));
  }

  assert.match(html, /class="skip-link"/);
  assert.match(html, /aria-live="polite"/);
  assert.match(html, /<progress[^>]+aria-label=["']Quiz answer progress["']/i);
});

test("page stays defensive and clearly identifies fictional examples", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

  assert.match(html, /fictional/i);
  assert.match(html, /not an official certification/i);
  assert.doesNotMatch(html, /<input[^>]+type=["']password["']/i);
  assert.doesNotMatch(html, /document\.cookie|sessionStorage/i);
  assert.doesNotMatch(html, /<script[^>]+src=["']https?:\/\//i);
});

test("all local fragment links point to existing IDs", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const ids = new Set([...html.matchAll(/\sid=["']([^"']+)["']/g)].map((match) => match[1]));
  const fragments = [...html.matchAll(/href=["']#([^"']+)["']/g)].map((match) => match[1]);

  assert.ok(fragments.length > 0);
  for (const fragment of fragments) {
    assert.ok(ids.has(fragment), `Missing target for #${fragment}`);
  }
});

test("all local assets resolve and external links use approved defensive sources", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const references = [...html.matchAll(/(?:href|src)=["']([^"']+)["']/g)].map((match) => match[1]);
  const approvedExternalHosts = new Set([
    "www.cisa.gov",
    "consumer.ftc.gov",
    "reportfraud.ftc.gov",
  ]);

  for (const reference of references) {
    if (reference.startsWith("#")) {
      continue;
    }

    if (/^https:\/\//.test(reference)) {
      assert.ok(approvedExternalHosts.has(new URL(reference).hostname), `Unexpected external host: ${reference}`);
      continue;
    }

    await assert.doesNotReject(access(new URL(`../${reference}`, import.meta.url)), `Missing local asset: ${reference}`);
  }

  for (const anchor of html.matchAll(/<a\b[^>]*href=["']https:\/\/[^"']+["'][^>]*>/gi)) {
    assert.match(anchor[0], /target=["']_blank["']/i);
    const rel = anchor[0].match(/rel=["']([^"']+)["']/i)?.[1].split(/\s+/) ?? [];
    assert.ok(rel.includes("noopener"));
    assert.ok(rel.includes("noreferrer"));
  }
});

test("training content covers every required topic and prevention behavior", async () => {
  const html = (await readFile(new URL("../index.html", import.meta.url), "utf8")).toLowerCase();
  const requiredPhrases = [
    "email phishing",
    "spear phishing",
    "smishing",
    "vishing",
    "business email compromise",
    "fake login websites",
    "urgency",
    "fear",
    "authority",
    "curiosity",
    "rewards",
    "impersonation",
    "sender address",
    "domain name",
    "real url",
    "spelling",
    "grammar",
    "attachments",
    "urgent requests",
    "login pages",
    "https is not a trust badge",
    "do not click suspicious links",
    "verify through another channel",
    "use mfa",
    "use a password manager",
    "report suspicious messages",
    "keep devices updated",
    "qr codes and shortened links",
    "lookalike characters",
    "any mfa is better than no mfa",
    "passkeys and security keys provide stronger phishing resistance",
    "change that password from a trusted device",
    "contact your security team immediately",
  ];

  for (const phrase of requiredPhrases) {
    assert.ok(html.includes(phrase), `Missing required training topic: ${phrase}`);
  }
});

test("new defensive guidance is explanatory and appears in the relevant sections", async () => {
  const html = (await readFile(new URL("../index.html", import.meta.url), "utf8")).toLowerCase();
  const sectionText = (id, nextId) => html.slice(
    html.indexOf(`<section id="${id}"`),
    html.indexOf(`<section id="${nextId}"`),
  );
  const redFlags = sectionText("red-flags", "fake-website-detection");
  const prevention = sectionText("prevention-checklist", "interactive-quiz");
  const recovery = sectionText("resources-reporting", "key-takeaways");
  const objectives = sectionText("learning-objectives", "what-is-phishing");
  const takeaways = sectionText("key-takeaways", "about-project");

  assert.match(redFlags, /qr codes and shortened links[\s\S]+do not scan or open[\s\S]+known app, bookmark, or typed address/);
  assert.match(redFlags, /lookalike characters[\s\S]+known source[\s\S]+trusting its appearance/);
  assert.match(prevention, /any mfa is better than no mfa[\s\S]+passkeys and security keys[\s\S]+sms codes or approval prompts/);
  assert.match(recovery, /entered a password/);
  assert.match(recovery, /trusted device/);
  assert.match(recovery, /report the incident/);
  assert.match(recovery, /opened a file or installed software[\s\S]+stop using the affected device[\s\S]+isolate it[\s\S]+security team immediately/);
  assert.match(objectives, /recognize[\s\S]+inspect[\s\S]+verify[\s\S]+report/);
  assert.match(takeaways, /pause[\s\S]+inspect[\s\S]+verify[\s\S]+report/);
});

test("project identity stays consistent and phishing lures do not use the author or internship brand", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const quizData = await readFile(new URL("../js/quiz-data.js", import.meta.url), "utf8");
  const identityFiles = await Promise.all([
    readFile(new URL("../README.md", import.meta.url), "utf8"),
    readFile(new URL("../docs/PROJECT_REPORT.md", import.meta.url), "utf8"),
    readFile(new URL("../docs/VIDEO_SCRIPT.md", import.meta.url), "utf8"),
    readFile(new URL("../LICENSE", import.meta.url), "utf8"),
  ]);

  for (const content of [html, ...identityFiles]) {
    assert.match(content, /Mahmoud Abdullah/);
  }

  const realisticExamples = html.slice(
    html.indexOf('<section id="realistic-examples"'),
    html.indexOf('<section id="prevention-checklist"'),
  );
  const evidenceTrace = html.slice(
    html.indexOf('<div class="signal-console"'),
    html.indexOf('<section id="learning-objectives"'),
  );
  const trainingExamples = `${evidenceTrace}\n${realisticExamples}\n${quizData}`;

  const prohibitedIdentityPattern = new RegExp(
    ["Mahmoud", ["Ah", "med"].join(""), "CodeAlpha"].join("|"),
    "i",
  );
  assert.doesNotMatch(trainingExamples, prohibitedIdentityPattern);
  assert.doesNotMatch(trainingExamples, /\b(?:Google|Microsoft|Amazon|Apple|PayPal|DHL|FedEx|UPS)\b/i);

  const visibleExampleText = `${evidenceTrace}\n${realisticExamples}`;
  const domainLikeValues = [...visibleExampleText.matchAll(/\b(?:[a-z0-9-]+\.)+[a-z]{2,}\b/gi)]
    .map(([domain]) => domain.toLowerCase());
  assert.ok(domainLikeValues.length > 0);
  assert.ok(domainLikeValues.every((domain) => domain.endsWith(".example")));

  const quizEmailDomains = [...quizData.matchAll(/[\w.-]+@([\w.-]+)/g)]
    .map(([, domain]) => domain.toLowerCase().replace(/\.+$/, ""));
  assert.ok(quizEmailDomains.every((domain) => domain.endsWith(".example")));
});

test("application persistence is localStorage-only and performs no network submission", async () => {
  const scripts = await Promise.all([
    readFile(new URL("../js/app.js", import.meta.url), "utf8"),
    readFile(new URL("../js/quiz.js", import.meta.url), "utf8"),
    readFile(new URL("../js/quiz-data.js", import.meta.url), "utf8"),
  ]);
  const source = scripts.join("\n");

  assert.match(source, /localStorage/);
  assert.doesNotMatch(source, /document\.cookie|sessionStorage|indexedDB|XMLHttpRequest|\bfetch\s*\(|\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML|\beval\s*\(|new Function|sendBeacon|EventSource|WebSocket/);
});
