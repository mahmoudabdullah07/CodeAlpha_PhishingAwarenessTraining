# 3–5 Minute Project Video Script

**Presenter:** Mahmoud Abdullah<br>
**Project:** Phishing Awareness Training<br>
**Internship:** CodeAlpha Cyber Security Internship<br>
**Estimated speaking time:** Approximately 4 minutes

## 0:00–0:25 — Introduction

Hello, my name is Mahmoud Abdullah, and this is my Phishing Awareness Training project for the CodeAlpha Cyber Security Internship.

I built an interactive website called Signal Check. Its purpose is to teach people how to recognize phishing, inspect suspicious messages, choose a safe response, and report possible attacks. The project is educational and defensive. All examples are fictional, and the site does not collect credentials or imitate a real company.

## 0:25–0:50 — Project goal

Phishing is not only a technical problem. It is a social-engineering attack that tries to influence a person’s decisions. An attacker may create urgency, fear, curiosity, or a false sense of authority so that the target acts before checking the evidence.

My goal was to turn awareness into a simple habit: pause, inspect, verify, and report.

## 0:50–1:35 — Home and learning walkthrough

On the home section, the learner sees an interactive evidence trace. This fictional message contains three important clues. I can select Sender to reveal that the display name and the real sender domain do not match. I can select Pressure to highlight the threat and deadline. I can also select Domain to show which part of the address actually controls the website. A short learning-objectives block then explains that the learner will recognize, inspect, verify, and report.

Next, the training defines phishing and explains six common types: email phishing, spear phishing, smishing through text messages, vishing through voice calls, business email compromise, and fake login websites.

The Red Flags section gives the learner eight checks. These include the full sender address, domain name and lookalike characters, real URL, spelling and grammar, unexpected attachments, urgent requests, login pages, QR codes, and shortened links.

## 1:35–2:15 — Website and social-engineering examples

The fake website section compares two invented addresses that use the reserved `.example` domain. The first has the expected organization domain. In the second, familiar words appear before a different domain. This demonstrates why we must read the complete hostname.

The section also corrects a common misconception: HTTPS means the connection is encrypted, but it does not prove that the website is honest or operated by the organization it claims to represent.

The Social Engineering section explains urgency, fear, authority, curiosity, rewards, and impersonation. Naming the tactic helps the learner pause instead of reacting emotionally.

## 2:15–2:55 — Spot the Phish and prevention

The Spot the Phish exercise contains four fictional message scenarios. For each one, I choose Routine, Verify first, or Likely phishing.

For example, this fictional training email threatens to remove a submission and asks the learner to open an HTML file and sign in. When I classify it, the module reveals the evidence and the safe response. Another example shows that not every message is phishing: a routine maintenance notice inside an already-bookmarked portal asks for no risky action.

The prevention checklist then reinforces six habits: do not click suspicious links, verify requests through another channel, use multifactor authentication, use a password manager, report suspicious messages, and keep devices updated.

## 2:55–3:35 — Quiz demonstration

The final assessment has 14 questions. It shows the current question and the percentage answered. When I choose an option, progress is stored only in localStorage on this browser. There is no server or remote database.

After the last question, the module calculates the final score. It shows my answer, the correct answer, and an explanation for every question. The completed result survives a reload. I can retry the quiz, which resets the saved progress, or print a one-page completion summary. The summary clearly says that it is a training record and not an official certification.

## 3:35–3:55 — Technical and accessibility notes

I created the project with semantic HTML, responsive CSS, and vanilla JavaScript. It has keyboard-accessible native controls, visible focus states, live feedback, reduced-motion support, mobile layouts, and print styles. It is a static project, so it can be deployed directly with GitHub Pages.

I also added automated tests for content, scoring, progress, and storage behavior, plus JavaScript syntax checks, quiz-engine coverage, responsive browser smoke checks, internal-link checks, approved external-link host checks, and a manual review checklist.

## 3:55–4:15 — Lessons learned and conclusion

This project taught me that good security training should explain why an answer is safe, not only label it correct or incorrect. I also learned how to validate browser storage, design accessible interactions, and keep realistic security examples ethical.

The final takeaways repeat the four-step habit: pause, inspect, verify, and report. Thank you for watching. The main lesson from Signal Check is simple: when a message creates pressure, verify the signal before you act.
