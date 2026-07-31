# Manual and Quality Test Checklist

**Project:** Signal Check — Phishing Awareness Training<br>
**Tester:** Codex implementation review for Mahmoud Abdullah<br>
**Environment:** Local static server, Chromium headless browser, Node.js<br>
**Test date:** 2026-07-31<br>
**Status legend:** PASS, FAIL, or LIMITATION

The result column is updated only after the corresponding check has been performed. Automated browser checks supplement, but do not replace, testing with real assistive technologies and people.

## Automated quality gates

| Check | Expected result | Result | Evidence |
| --- | --- | --- | --- |
| Node unit/content tests | All tests pass | PASS | `npm test`: 2 test files passed, 0 failed, 0 skipped; explicit non-isolated run: 17 named tests passed |
| Quiz engine/data coverage | At least 80% lines, branches, and functions for `js/quiz.js` and `js/quiz-data.js` | PASS | 100% lines, 96.77% branches, 100% functions |
| JavaScript syntax | All three JavaScript files parse | PASS | `npm run check:syntax` exited 0 |
| Browser smoke flow | Local Chromium startup, five viewports, keyboard paths, interactions, persistence, completed reload, retry, error collection, and one-page PDF | PASS | `npm run test:browser` exited 0 in local Chromium; requires Chromium plus `pdfinfo` and `pdftotext` |
| Internal fragment links | Every `#fragment` resolves to an element ID | PASS | Automated content test |
| External resource links | External links use approved defensive hosts | PASS | Automated content test verifies hostnames only; it does not fetch live external pages |
| Whitespace errors | No errors | PASS | `git diff --check` exited 0 |

## Interaction checks

| Area | Procedure | Expected result | Result |
| --- | --- | --- | --- |
| Header navigation | Activate each visible header link | Page moves to the named section; mobile menu closes | PASS |
| Evidence trace | Activate Sender, Pressure, and Domain | Matching evidence is highlighted and live text changes | PASS |
| Spot the Phish | Classify all four cards | Feedback and evidence appear; progress reaches 4 of 4 | PASS |
| Prevention checklist | Select all six boxes | Count reaches 6 of 6 and meter reaches 100% | PASS |
| Quiz answer | Select an answer and continue | Next enables; question/progress update | PASS |
| Quiz previous | Return to an earlier question | Saved selection remains checked | PASS |
| Quiz reload | Reload after answering a question | Position and answers restore from `localStorage` | PASS |
| Completed quiz reload | Reload after completing the quiz | Results, score, and all answer reviews restore | PASS |
| Corrupt storage | Set invalid JSON under the quiz key and reload | Quiz resets safely without a page error | PASS |
| Quiz completion | Answer all 14 questions | Score, percentage, all correct answers, and explanations appear | PASS |
| Retry | Activate Retry quiz | Results hide, question 1 returns, and quiz storage contains an empty, incomplete state | PASS |
| Print | Export the completed results through the automated browser-to-PDF flow | Output is one A4 page; extracted text contains the summary heading, 14 of 14 (100%) score, and non-certification note | PASS |

## Accessibility and responsive review

| Check | Expected result | Result |
| --- | --- | --- | --- |
| Keyboard order | Skip link, header, scenarios, checklist, quiz, and footer follow a logical order | PASS | Semantic source-order review; native controls throughout |
| Visible focus | Every link, button, checkbox, and radio has a strong focus indicator | PASS | Global 3px amber `:focus-visible` rule plus visual review |
| Native semantics | Landmarks, headings, fieldset/legend, radio buttons, checkboxes, and progress are present | PASS | Automated content and browser DOM checks |
| Dynamic announcements | Exercise and quiz changes use polite live regions | PASS | Source and DOM review |
| Color independence | Correct/incorrect/warning states include text, not color alone | PASS | Source and visual review |
| Target size | Interactive controls meet or exceed the 24 × 24 CSS pixel minimum | PASS | Browser computed-rectangle audit |
| Reduced motion | Motion/transition duration is removed when reduced motion is requested | PASS | `prefers-reduced-motion` source review |
| Desktop layout | 1440 × 900 has no unintended horizontal overflow | PASS | Chromium viewport audit and screenshot capture |
| Laptop layout | 1024 × 768 reflows without lost controls or content | PASS | Chromium viewport audit and screenshot capture |
| Tablet layout | 768 × 1024 reflows without lost controls or content | PASS | Chromium viewport audit |
| Mobile layout | 390 × 844 uses the mobile navigation and has no unintended horizontal overflow | PASS | Chromium viewport audit and screenshot capture |
| Zoom/reflow proxy | Narrow 320 CSS pixel viewport retains all content and functionality | PASS | Chromium viewport audit |
| Console/page errors | No unexpected browser console errors, page exceptions, or local resource failures | PASS | Chromium CDP event audit |
| Keyboard menu path | Open menu, move through links, and close with keyboard | PASS | Chromium Enter, Tab, and Escape interaction audit |
| One-page PDF output | Print completion summary exports as a single page | PASS | `Page.printToPDF`, `pdfinfo` (`Pages: 1`), and `pdftotext` content assertions |
| Screen reader testing | Test with NVDA, JAWS, VoiceOver, or TalkBack | LIMITATION | Requires a human tester and assistive-technology environment |

## Content and ethical review

| Check | Expected result | Result |
| --- | --- | --- | --- |
| Required sections | All thirteen named sections are present | PASS |
| Required phishing types | All six types are explained | PASS |
| Required tactics | All six social-engineering tactics are explained | PASS |
| Required inspection points | Sender, domain, lookalike characters, URL, QR codes, shortened links, language, attachments, urgent requests, login pages, and HTTPS are covered | PASS |
| Required prevention practices | All six practices are covered | PASS |
| Defensive examples | Examples are clearly fictional and do not submit data | PASS |
| No real impersonation | No copied company branding or real login workflow | PASS |
| Completion wording | Summary says it is not an official certification | PASS |

## Known manual limitation

Formal screen-reader output and usability with real participants cannot be proven by source inspection or headless browser automation. Firefox, Safari, Edge, Mobile Safari, Chrome Android, physical printers, and live external-link availability were not tested. Those checks should be completed before a high-stakes organizational rollout.
