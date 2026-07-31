const rawQuizQuestions = [
  {
    id: "q1",
    prompt: "Which description best explains phishing?",
    options: [
      { id: "a", label: "A deceptive attempt to make someone reveal information, send money, or take an unsafe action" },
      { id: "b", label: "Any marketing email sent to more than one person" },
      { id: "c", label: "A technical failure that disconnects a device from Wi-Fi" },
      { id: "d", label: "A password reset requested by the account owner" },
    ],
    correctOptionId: "a",
    explanation: "Phishing combines deception with a request for action. It may arrive by email, text, phone, social media, or a fake website.",
  },
  {
    id: "q2",
    prompt: "A message displays “Northstar IT,” but the sender address is support@northstar-help.example. What should you inspect first?",
    options: [
      { id: "a", label: "The display name only" },
      { id: "b", label: "The complete sender address and its domain" },
      { id: "c", label: "Whether the message uses a company color" },
      { id: "d", label: "How many paragraphs the message contains" },
    ],
    correctOptionId: "b",
    explanation: "Display names are easy to imitate. Expand the sender details and compare the entire address and domain with a trusted source.",
  },
  {
    id: "q3",
    prompt: "What does HTTPS and a padlock prove about a website?",
    options: [
      { id: "a", label: "The site is operated by the organization it claims to represent" },
      { id: "b", label: "The site has been checked and approved by a government agency" },
      { id: "c", label: "The connection is encrypted, but the site itself may still be deceptive" },
      { id: "d", label: "The site cannot contain malware or misleading information" },
    ],
    correctOptionId: "c",
    explanation: "HTTPS protects data in transit. Attackers can also obtain certificates, so the padlock does not prove identity, honesty, or safety.",
  },
  {
    id: "q4",
    prompt: "A fictional payroll message says, “Confirm in 10 minutes or your pay will be cancelled.” Which tactic is most obvious?",
    options: [
      { id: "a", label: "Curiosity" },
      { id: "b", label: "Urgency and fear" },
      { id: "c", label: "Technical support" },
      { id: "d", label: "Routine maintenance" },
    ],
    correctOptionId: "b",
    explanation: "Artificial deadlines and threatening consequences reduce careful thinking. Pause and verify the request through a known channel.",
  },
  {
    id: "q5",
    prompt: "You receive an unexpected attachment named Internship_Schedule.iso. What is the safest response?",
    options: [
      { id: "a", label: "Open it on a phone because phones cannot be infected" },
      { id: "b", label: "Rename it to .pdf before opening it" },
      { id: "c", label: "Reply to the message and ask whether it is safe" },
      { id: "d", label: "Do not open it; verify with the supposed sender using trusted contact details and report it" },
    ],
    correctOptionId: "d",
    explanation: "Unexpected archives, disk images, documents, and executables can be dangerous. Verify outside the suspicious message before opening anything.",
  },
  {
    id: "q6",
    prompt: "A message that appears to come from an executive asks finance to make a secret urgent transfer. What type may this be?",
    options: [
      { id: "a", label: "Business email compromise" },
      { id: "b", label: "Smishing" },
      { id: "c", label: "Browser caching" },
      { id: "d", label: "Password spraying" },
    ],
    correctOptionId: "a",
    explanation: "Business email compromise often impersonates leaders, vendors, or partners to redirect payments or sensitive information.",
  },
  {
    id: "q7",
    prompt: "An unsolicited text message contains a parcel link and asks for a small redelivery fee. What channel-specific name applies?",
    options: [
      { id: "a", label: "Vishing" },
      { id: "b", label: "Spear phishing" },
      { id: "c", label: "Smishing" },
      { id: "d", label: "Tailgating" },
    ],
    correctOptionId: "c",
    explanation: "Smishing is phishing delivered through SMS or messaging. Avoid the link and check the delivery service through an app or address you already trust.",
  },
  {
    id: "q8",
    prompt: "What is the best way to verify an unusual request from a colleague?",
    options: [
      { id: "a", label: "Use a separate, trusted channel or known contact method" },
      { id: "b", label: "Reply to the same message and ask if it is genuine" },
      { id: "c", label: "Click the included link to see whether it looks professional" },
      { id: "d", label: "Forward it to friends and ask them to vote" },
    ],
    correctOptionId: "a",
    explanation: "A compromised account can answer replies. Start a fresh call, chat, or in-person conversation using contact details you already know.",
  },
  {
    id: "q9",
    prompt: "A login page opened from an email looks familiar. What should you do before entering credentials?",
    options: [
      { id: "a", label: "Enter a wrong password first to test the page" },
      { id: "b", label: "Check only whether the logo is sharp" },
      { id: "c", label: "Close it and open the service from a trusted bookmark or type the known address yourself" },
      { id: "d", label: "Continue if the page has a privacy-policy link" },
    ],
    correctOptionId: "c",
    explanation: "Do not test a suspicious login form with any password. Navigate independently and let a password manager help detect a mismatched domain.",
  },
  {
    id: "q10",
    prompt: "How does multifactor authentication reduce phishing risk?",
    options: [
      { id: "a", label: "It guarantees every message in the inbox is genuine" },
      { id: "b", label: "It adds another verification factor, making a stolen password less useful" },
      { id: "c", label: "It hides the domain name in the browser" },
      { id: "d", label: "It replaces the need to update software" },
    ],
    correctOptionId: "b",
    explanation: "MFA adds a second barrier, especially when using an authenticator app or security key. Never approve an unexpected MFA prompt.",
  },
  {
    id: "q11",
    prompt: "Why can a password manager help reveal a fake login website?",
    options: [
      { id: "a", label: "It checks every page against social-media popularity" },
      { id: "b", label: "It automatically reports every typo to law enforcement" },
      { id: "c", label: "It normally fills credentials only on the domain where they were saved" },
      { id: "d", label: "It makes all HTTP sites use HTTPS" },
    ],
    correctOptionId: "c",
    explanation: "A password manager's refusal to fill can be a warning that the domain differs. Stop and inspect instead of copying the password manually.",
  },
  {
    id: "q12",
    prompt: "What should you do after identifying a suspicious work message?",
    options: [
      { id: "a", label: "Use the organization's reporting process, then follow its deletion guidance" },
      { id: "b", label: "Post the sender's address publicly" },
      { id: "c", label: "Reply with a warning so the attacker stops" },
      { id: "d", label: "Ignore it without telling anyone" },
    ],
    correctOptionId: "a",
    explanation: "Prompt reporting helps defenders protect other people. Use the report-phishing control or established security/help-desk channel.",
  },
  {
    id: "q13",
    prompt: "A carefully researched message targets one intern by name and mentions their real project. What type is this?",
    options: [
      { id: "a", label: "Bulk advertising" },
      { id: "b", label: "Spear phishing" },
      { id: "c", label: "Vishing" },
      { id: "d", label: "A software update" },
    ],
    correctOptionId: "b",
    explanation: "Spear phishing is tailored to a specific person or group. Accurate personal details can make a deceptive message feel credible.",
  },
  {
    id: "q14",
    prompt: "A caller claims to be technical support and asks you to read out a one-time code. What is the safest action?",
    options: [
      { id: "a", label: "Share the code if the caller knows your name" },
      { id: "b", label: "Ask the caller to send a link instead" },
      { id: "c", label: "End the call and contact support through an official number you find independently" },
      { id: "d", label: "Keep the caller talking while you approve the login" },
    ],
    correctOptionId: "c",
    explanation: "Voice phishing is called vishing. One-time codes are secrets; end the call and independently contact the organization.",
  },
];

function freezeQuestion(question) {
  return Object.freeze({
    ...question,
    options: Object.freeze(question.options.map((option) => Object.freeze({ ...option }))),
  });
}

export const QUIZ_QUESTIONS = Object.freeze(rawQuizQuestions.map(freezeQuestion));
