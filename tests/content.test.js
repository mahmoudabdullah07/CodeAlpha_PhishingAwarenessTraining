import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const REQUIRED_SECTION_IDS = [
  "home",
  "what-is-phishing",
  "types-of-phishing",
  "red-flags",
  "fake-website-detection",
  "social-engineering",
  "realistic-examples",
  "prevention-checklist",
  "interactive-quiz",
  "resources-reporting",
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
  ];

  for (const phrase of requiredPhrases) {
    assert.ok(html.includes(phrase), `Missing required training topic: ${phrase}`);
  }
});

test("application persistence is localStorage-only and performs no network submission", async () => {
  const scripts = await Promise.all([
    readFile(new URL("../js/app.js", import.meta.url), "utf8"),
    readFile(new URL("../js/quiz.js", import.meta.url), "utf8"),
    readFile(new URL("../js/quiz-data.js", import.meta.url), "utf8"),
  ]);
  const source = scripts.join("\n");

  assert.match(source, /localStorage/);
  assert.doesNotMatch(source, /document\.cookie|sessionStorage|indexedDB|XMLHttpRequest|\bfetch\s*\(/);
});
