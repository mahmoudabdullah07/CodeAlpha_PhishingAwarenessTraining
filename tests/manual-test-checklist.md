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
| Node unit/content tests | All tests pass | PASS | `npm test`: 2 test files passed; 13 individual assertions/tests |
| Quiz engine coverage | At least 80% lines, branches, and functions | PASS | 97.99% lines, 89.13% branches, 100% functions |
| JavaScript syntax | All three JavaScript files parse | PASS | `npm run check:syntax` exited 0 |
| Browser smoke flow | Desktop/mobile page, interactions, quiz persistence, results, retry | PASS | `npm run test:browser` exited 0 in local Chromium |
| Internal fragment links | Every `#fragment` resolves to an element ID | PASS | Automated content test |
| External resource links | Official destinations resolve and match approved hosts | PASS | FTC guidance and ReportFraud fetched; CISA destination verified but returns HTTP 403 to automated clients |
| Whitespace errors | No errors | PASS | `git diff --check` exited 0 |

## Interaction checks

| Area | Procedure | Expected result | Result |
| --- | --- | --- | --- |
| Header navigation | Activate each visible header link | Page moves to the named section; mobile menu closes | PASS |
| Evidence trace | Activate Sender, Pressure, and Domain with keyboard | Matching evidence is highlighted and live text changes | PASS |
| Spot the Phish | Classify all four cards | Feedback and evidence appear; progress reaches 4 of 4 | PASS |
| Prevention checklist | Select all six boxes | Count reaches 6 of 6 and meter reaches 100% | PASS |
| Quiz answer | Select an answer and continue | Next enables; question/progress update | PASS |
| Quiz previous | Return to an earlier question | Saved selection remains checked | PASS |
| Quiz reload | Reload after answering a question | Position and answers restore from `localStorage` | PASS |
| Corrupt storage | Set invalid JSON under the quiz key and reload | Quiz resets safely without a page error | PASS |
| Quiz completion | Answer all 14 questions | Score, percentage, all correct answers, and explanations appear | PASS |
| Retry | Activate Retry quiz | Results hide, question 1 returns, and quiz storage is cleared | PASS |
| Print | Activate Print completion summary | Print output contains only the summary and non-certification note | PASS |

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
| Desktop layout | 1440 × 900 has no unintended horizontal overflow | PASS | Chromium viewport audit and screenshot review |
| Tablet layout | 768 × 1024 reflows without lost controls or content | PASS | Chromium viewport audit |
| Mobile layout | 390 × 844 uses the mobile navigation and has no unintended horizontal overflow | PASS | Chromium viewport audit and screenshot review |
| Zoom/reflow proxy | Narrow 320 CSS pixel viewport retains all content and functionality | PASS | Chromium viewport audit |
| Screen reader testing | Test with NVDA, JAWS, VoiceOver, or TalkBack | LIMITATION | Requires a human tester and assistive-technology environment |

## Content and ethical review

| Check | Expected result | Result |
| --- | --- | --- | --- |
| Required sections | All eleven named sections are present | PASS |
| Required phishing types | All six types are explained | PASS |
| Required tactics | All six social-engineering tactics are explained | PASS |
| Required inspection points | Sender, domain, URL, language, attachments, urgent requests, login pages, and HTTPS are covered | PASS |
| Required prevention practices | All six practices are covered | PASS |
| Defensive examples | Examples are clearly fictional and do not submit data | PASS |
| No real impersonation | No copied company branding or real login workflow | PASS |
| Completion wording | Summary says it is not an official certification | PASS |

## Known manual limitation

Formal screen-reader output and usability with real participants cannot be proven by source inspection or headless browser automation. Those checks should be completed before a high-stakes organizational rollout.
