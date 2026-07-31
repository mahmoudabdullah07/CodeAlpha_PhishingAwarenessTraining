# Signal Check — Phishing Awareness Training

Signal Check is a complete, interactive phishing-awareness training module created by **Mahmoud Abdullah** for the **CodeAlpha Cyber Security Internship**. It teaches people to pause, inspect, verify, and report suspicious messages through original educational content, fictional scenarios, a “Spot the Phish” exercise, and a 14-question quiz.

The project is defensive by design. It does not reproduce a real organization, create a working login page, collect credentials, or provide deceptive links.

## Learning objectives

After completing the module, a learner should be able to:

- Explain phishing and why it is a social-engineering attack.
- Distinguish email phishing, spear phishing, smishing, vishing, business email compromise, and fake login websites.
- Recognize urgency, fear, authority, curiosity, rewards, and impersonation tactics.
- Inspect sender addresses, domain names, lookalike characters, URLs, QR codes, shortened links, language quality, attachments, urgent requests, and login pages.
- Explain why HTTPS protects a connection but does not prove that a website is legitimate.
- Apply safer habits: avoid suspicious links, verify through another channel, use MFA and password managers, report suspicious messages, and keep devices updated.

## Features

- Thirteen clearly navigable training sections in one GitHub Pages-compatible page.
- Original, realistic examples using only invented organizations and reserved `.example` domains.
- Interactive hero “evidence trace” for sender, pressure, and domain clues.
- Four-card “Spot the Phish” exercise with immediate explanations and progress.
- Six-item prevention practice checklist.
- Data-driven 14-question quiz with:
  - answer progress and question position;
  - previous/next navigation;
  - score and percentage;
  - every correct answer and explanation;
  - retry/reset control;
  - guarded, versioned progress and completion state stored only in `localStorage`;
  - completed-results restoration after reload.
- Printable completion summary that explicitly states it is **not an official certification**.
- Verified one-page A4 PDF output for a completed quiz.
- Responsive layouts for desktop, tablet, and mobile.
- Semantic landmarks, keyboard-operable native controls, visible focus, live status updates, strong contrast, reduced-motion support, and print styles.
- Node built-in tests and quiz-engine coverage checks with no npm runtime or test dependencies.

## Folder structure

```text
.
├── index.html
├── css/
│   ├── styles.css
│   ├── base.css
│   ├── content.css
│   ├── quiz-footer.css
│   └── responsive.css
├── js/
│   ├── app.js
│   ├── quiz-data.js
│   └── quiz.js
├── assets/
│   └── README.md
├── docs/
│   ├── PROJECT_REPORT.md
│   └── VIDEO_SCRIPT.md
├── tests/
│   ├── browser-smoke.mjs
│   ├── content.test.js
│   ├── manual-test-checklist.md
│   └── quiz.test.js
├── .gitignore
├── LICENSE
├── package.json
└── README.md
```

## Run locally

The site uses browser-native JavaScript modules, so serve the folder over HTTP instead of opening `index.html` directly.

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/` in a browser. No installation or build step is required.

To run the quality checks:

```bash
npm test
npm run test:coverage
npm run check:syntax
npm run test:browser
```

The browser smoke test uses a locally installed Chromium or Chrome executable plus the Poppler `pdfinfo` and `pdftotext` commands for real PDF verification. The unit/content tests use only Node.js built-ins, and the coverage command is scoped to the quiz data and quiz state engine rather than the full DOM application.

The main stylesheet keeps four small feature-focused `@import` files. This preserves the current no-build workflow; the CSS payload is small enough that bundling is optional rather than a deployment requirement.

## Deploy to GitHub Pages

1. Create a GitHub repository and add these files at the repository root.
2. Commit and push the project to the branch you want to publish, normally `main`.
3. In the repository, open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select the branch and the `/ (root)` folder, then save.
6. After GitHub finishes deployment, open the Pages URL and repeat the link, responsive, quiz, and print checks.

This project does not include an automated push or deployment action. No commit or remote change is performed by the training module.

## Security and ethics

- All sample names, services, addresses, phone numbers, and messages are fictional.
- `.example` domains are displayed as plain training text and are never used as credential destinations.
- The page contains no password field, data-submission endpoint, analytics, cookies, third-party scripts, or remote persistence.
- Quiz state is limited to one versioned `localStorage` key and is reset to an empty state with **Retry quiz**.
- External links point only to authoritative defensive resources and open with `noopener noreferrer`.
- Use this project only for education, awareness, and defensive security.

## Screenshots

Add final captures after deployment without replacing the accessible text content:

| View | Placeholder path |
| --- | --- |
| Desktop hero and evidence trace | `assets/screenshots/desktop-hero.png` |
| Mobile Spot the Phish exercise | `assets/screenshots/mobile-spot-the-phish.png` |
| Quiz result and answer review | `assets/screenshots/quiz-results.png` |

Screenshot files are intentionally not fabricated in the source project. See [`assets/README.md`](assets/README.md) for capture guidance.

Automated browser checks currently use Chromium only. Firefox, Safari, Edge, mobile browser engines, formal screen-reader behavior, and physical-printer output remain manual verification items.

## CodeAlpha submission information

- **Student:** Mahmoud Abdullah
- **Internship:** CodeAlpha Cyber Security Internship
- **Project:** Phishing Awareness Training
- **Suggested submission package:** GitHub repository URL, deployed GitHub Pages URL, project demo video, and project report.
- **Demo narration:** [`docs/VIDEO_SCRIPT.md`](docs/VIDEO_SCRIPT.md)
- **Project report:** [`docs/PROJECT_REPORT.md`](docs/PROJECT_REPORT.md)
- **Test record:** [`tests/manual-test-checklist.md`](tests/manual-test-checklist.md)

## License

This project is available under the [MIT License](LICENSE). Educational content remains subject to the project’s defensive and ethical-use statement.

## Author

**Mahmoud Abdullah**<br>
CodeAlpha Cyber Security Intern<br>
mahmoudabdulsm@gmail.com
