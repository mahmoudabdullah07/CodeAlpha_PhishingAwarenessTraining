# Phishing Awareness Training — Project Report

**Student:** Mahmoud Abdullah<br>
**Internship:** CodeAlpha Cyber Security Internship<br>
**Project:** Phishing Awareness Training<br>
**Module title:** Signal Check

## Introduction

Phishing remains effective because it targets normal human behavior: trust, curiosity, helpfulness, and the tendency to act quickly under pressure. Signal Check is an interactive awareness module that helps learners slow down and evaluate a suspicious communication before taking action. It combines concise instruction with realistic fictional examples, hands-on classification, and a scored knowledge check.

The module is entirely defensive. It does not reproduce a real organization, provide a working credential form, create malicious links, or send collected information anywhere.

## Problem statement

Technical security controls can filter many harmful messages, but no filter is perfect. A convincing message can reach a person through email, SMS, voice, chat, or a web page. People therefore need a simple decision process that works across channels and remains useful when a message looks polished or contains accurate personal details.

Many awareness materials list warning signs without allowing the learner to practice. This project addresses that gap with a repeatable model—**pause, inspect, verify, report**—and interactive exercises that explain the evidence behind each answer.

## Objectives

The project aims to:

1. Define phishing and explain its social-engineering foundation.
2. Compare email phishing, spear phishing, smishing, vishing, business email compromise, and fake login websites.
3. Explain urgency, fear, authority, curiosity, rewards, and impersonation.
4. Teach inspection of sender addresses, domain names, lookalike characters, URLs, QR codes, shortened links, writing quality, attachments, unusual requests, and login pages.
5. Correct the misconception that HTTPS alone proves a site is legitimate.
6. Reinforce safer prevention, verification, and reporting habits.
7. Measure understanding with a transparent quiz that provides explanations, not just a score.

## Target audience

The primary audience is students, interns, and early-career professionals who use email, messaging, shared files, and online accounts. The plain-language content also makes the module appropriate for general workplace awareness. It assumes basic familiarity with a browser and email but does not require cybersecurity knowledge.

## Module design

Signal Check is a single-page static site organized into thirteen named sections. Anchor navigation allows learners to move through the material in order or revisit a topic. A sticky header exposes the main learning path, while a full footer directory lists every section.

The visual direction resembles a forensic field guide rather than a simulated inbox. Deep ink and slate surfaces represent analysis work; paper-light reading panels support longer content; amber identifies evidence and coral identifies warning conditions. The signature “evidence trace” lets the learner highlight the sender, pressure, or domain in a clearly fictional message.

The implementation uses semantic HTML, responsive CSS, and vanilla JavaScript modules. There is no UI framework, build pipeline, remote database, analytics, credential collection, or third-party script. Relative paths make the site compatible with GitHub Pages.

## Phishing indicators

The training teaches learners to combine multiple signals:

- Expand the sender details and check the complete address rather than trusting the display name.
- Identify the meaningful domain and watch for misspellings, extra words, swapped letters, and misleading subdomains.
- Preview a URL without opening it when a safe preview is available; otherwise avoid the link and navigate independently.
- Notice unexpected greetings, tone, spelling, grammar, or language that differs from the supposed sender.
- Treat unexpected documents, archives, disk images, and executable attachments as untrusted.
- Challenge artificial deadlines, secrecy, threats, gift-card requests, changed payment details, and unusual login prompts.
- Close message-linked login pages and return through a trusted bookmark or typed address.
- Treat unexpected QR codes and shortened links like unknown links; use a known app, bookmark, or typed address instead.

The fake-website section compares two reserved `.example` addresses. It emphasizes that branding is easy to copy and that HTTPS encrypts a connection but does not establish the operator’s honesty or identity.

## Social engineering techniques

Six emotional and contextual tactics are presented:

- **Urgency** removes thinking time.
- **Fear** threatens loss, punishment, or account closure.
- **Authority** borrows the status of a leader, official, or specialist.
- **Curiosity** uses unexpected files, photos, news, or secrets.
- **Rewards** promise refunds, prizes, jobs, or other benefits.
- **Impersonation** copies names, branding, voices, or writing styles.

The module asks learners to name the feeling a message is trying to produce. That short pause separates emotional pressure from evidence.

## Prevention practices

The prevention checklist reinforces six behaviors:

1. Do not click suspicious links; navigate through a known route.
2. Verify unusual requests through a separate trusted channel.
3. Use multifactor authentication, prefer security keys when available, and reject unexpected approval prompts.
4. Use a password manager with unique passwords and pay attention when autofill does not recognize a domain.
5. Report suspicious messages through the organization’s established process.
6. Keep operating systems, browsers, and applications updated.

The resources section adds a short response sequence for people who may already have interacted with a message. It directs learners to organizational support and authoritative defensive resources without presenting location-specific advice as universal.

## Quiz design

The quiz contains 14 data-driven questions covering definitions, channels, sender and domain inspection, HTTPS, attachments, emotional tactics, verification, MFA, password managers, reporting, spear phishing, and vishing.

Only one answer can be selected for each question. A native progress element and text show how many questions have been answered. Previous and next controls support review. After the last question, the learner sees the score, percentage, their answer, the correct answer, and an explanation for every question. Completion is saved so a reload restores the results screen. The retry button resets the saved quiz state and starts again.

Quiz progress uses one versioned `localStorage` key. The loader validates the stored version, question identifiers, answer identifiers, and current index. Corrupt, stale, or unavailable storage falls back safely to an empty in-memory state. No quiz information is transmitted.

The completion summary contains the learner/project name, score, and local completion date. It is deliberately labeled as a training record and states that it is not an official certification, credential, or accreditation.

## Accessibility

The module is designed around WCAG 2.2 Level AA practices:

- Native headings, sections, navigation landmarks, lists, buttons, checkboxes, radio buttons, fieldsets, legends, and progress elements.
- The quiz progressbar has the accessible name “Quiz answer progress” and exposes the current and maximum values.
- A skip link and logical source order for keyboard and assistive-technology navigation.
- Visible high-contrast focus outlines and controls larger than the 24 × 24 CSS pixel minimum.
- Text labels in addition to color for correct, incorrect, warning, and progress states.
- Polite live regions for evidence, exercise, checklist, and quiz updates.
- Responsive reflow without horizontal layout dependency at narrow viewports.
- Reduced-motion behavior for users who request it.
- A focused print stylesheet that exposes only the non-certifying completion summary.

## Testing

The project uses Node’s built-in test runner for content and quiz logic. Automated checks cover the required sections and landmarks, local fragment targets, approved external-link hostnames, defensive constraints, question structure, scoring, answer review generation, progress calculation, storage load/save/reset behavior, corrupt-state recovery, and blocked-storage fallback.

The coverage command enforces minimum thresholds of 80% for lines, branches, and functions across the quiz data and quiz state engine only. JavaScript syntax is checked with `node --check`. A no-npm-dependency Chromium DevTools Protocol smoke test checks the running page at 1440, 1024, 768, 390, and 320 CSS pixels; verifies startup, section presence, horizontal overflow, navigation, target sizes, keyboard paths, evidence controls, correct and incorrect Spot the Phish choices, checklist progress, quiz persistence, completed-results reload, retry behavior, corrupt-storage recovery, browser errors, local resource failures, and an actual one-page PDF; and captures viewport screenshots in a temporary directory. PDF assertions use the system `pdfinfo` and `pdftotext` utilities. The generated `/tmp/signal-check-completed-print.pdf` is verified as one A4 page containing the heading, score, percentage, and non-certification wording. The manual checklist records measured command evidence separately from review limitations.

## Limitations

- The module is an awareness exercise, not a replacement for organizational security policy, technical controls, incident response, or professional training.
- “Likely phishing” is a risk classification, not proof of an attacker’s identity. Learners should verify and report instead of confronting a sender.
- Reporting contacts and legal requirements vary by country and organization.
- `localStorage` is device- and browser-specific, may be cleared, and may be unavailable in restricted browsing modes.
- The module does not simulate a real inbox, phone call, or credential workflow because doing so would add unnecessary deception risk.
- Automated Chromium checks do not replace testing with multiple screen readers and real users with disabilities.
- Firefox, Safari, Edge, Mobile Safari, Chrome Android, and physical printers were not tested by the automated suite.
- GitHub Pages cannot add project-defined response headers such as CSP `frame-ancestors`; a host with configurable headers is needed if anti-framing protection becomes important.
- External defensive resources can move or block automated clients, so links should be rechecked when the project is deployed or reviewed later.

## Conclusion

Signal Check meets the project goal by turning phishing concepts into an accessible, practical decision process. It covers major phishing channels and social-engineering tactics, teaches detailed sender/domain/URL inspection, provides realistic fictional practice, and gives transparent quiz feedback. Its static architecture is easy to review and deploy, while the explicit ethical boundaries keep the project focused on defensive learning.
