import { QUIZ_QUESTIONS } from "./quiz-data.js";
import {
  createEmptyProgress,
  evaluateQuiz,
  getProgressPercent,
  loadQuizProgress,
  saveQuizProgress,
} from "./quiz.js";

function getBrowserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function initializeNavigation() {
  const menuButton = document.querySelector(".menu-toggle");
  const navigation = document.querySelector(".primary-navigation");

  if (!menuButton || !navigation) {
    return;
  }

  function closeMenu() {
    navigation.classList.remove("is-open");
    menuButton.setAttribute("aria-expanded", "false");
  }

  menuButton.addEventListener("click", () => {
    const isOpen = menuButton.getAttribute("aria-expanded") === "true";
    navigation.classList.toggle("is-open", !isOpen);
    menuButton.setAttribute("aria-expanded", String(!isOpen));
  });

  navigation.addEventListener("click", (event) => {
    if (event.target instanceof HTMLAnchorElement) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && navigation.classList.contains("is-open")) {
      closeMenu();
      menuButton.focus();
    }
  });

  const trackedLinks = [...navigation.querySelectorAll("a[href^='#']")];
  const trackedSections = trackedLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter((section) => section instanceof HTMLElement);

  if (!("IntersectionObserver" in window)) {
    return;
  }

  const linkBySectionId = new Map(
    trackedLinks.map((link) => [link.getAttribute("href")?.slice(1), link]),
  );
  const observer = new IntersectionObserver((entries) => {
    const visibleEntry = entries
      .filter((entry) => entry.isIntersecting)
      .sort((first, second) => second.intersectionRatio - first.intersectionRatio)[0];

    if (!visibleEntry) {
      return;
    }

    for (const link of trackedLinks) {
      link.removeAttribute("aria-current");
    }

    linkBySectionId.get(visibleEntry.target.id)?.setAttribute("aria-current", "true");
  }, {
    rootMargin: "-25% 0px -60% 0px",
    threshold: [0, 0.25, 0.6],
  });

  for (const section of trackedSections) {
    observer.observe(section);
  }
}

function initializeEvidenceTrace() {
  const controls = [...document.querySelectorAll("[data-signal]")];
  const evidenceItems = [...document.querySelectorAll("[data-evidence]")];
  const status = document.querySelector("[data-signal-status]");

  if (!status || controls.length === 0) {
    return;
  }

  for (const control of controls) {
    control.setAttribute("aria-pressed", "false");
    control.addEventListener("click", () => {
      const selectedSignal = control.dataset.signal;

      for (const otherControl of controls) {
        otherControl.setAttribute("aria-pressed", String(otherControl === control));
      }

      for (const item of evidenceItems) {
        item.classList.toggle("is-traced", item.dataset.evidence === selectedSignal);
      }

      status.textContent = control.dataset.message ?? "Evidence highlighted.";
    });
  }
}

function initializeSpotExercise() {
  const scenarioCards = [...document.querySelectorAll("[data-scenario-id]")];
  const score = document.querySelector("[data-spot-score]");
  let responses = new Map();

  if (!score || scenarioCards.length === 0) {
    return;
  }

  for (const card of scenarioCards) {
    const actionButtons = [...card.querySelectorAll("[data-spot-choice]")];
    const feedback = card.querySelector(".scenario-feedback");
    const reveal = card.querySelector(".scenario-reveal");

    for (const button of actionButtons) {
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => {
        const scenarioId = card.dataset.scenarioId;
        const isCorrect = button.dataset.spotChoice === card.dataset.correctAnswer;

        responses = new Map([...responses, [scenarioId, isCorrect]]);

        card.classList.toggle("is-correct", isCorrect);
        card.classList.toggle("is-incorrect", !isCorrect);
        for (const actionButton of actionButtons) {
          const isSelected = actionButton === button;
          actionButton.classList.toggle("is-selected", isSelected);
          actionButton.setAttribute("aria-pressed", String(isSelected));
          actionButton.disabled = true;
        }

        if (feedback) {
          const selection = button.textContent.trim();
          const resultMessage = isCorrect
            ? "Good classification. Review the evidence below."
            : "Not quite. Review the evidence and choose the safer response next time.";
          feedback.textContent = `Selected: ${selection}. ${resultMessage}`;
        }

        if (reveal instanceof HTMLElement) {
          reveal.hidden = false;
        }

        const correctCount = [...responses.values()].filter(Boolean).length;
        score.textContent = `${responses.size} of ${scenarioCards.length} reviewed · ${correctCount} correct`;
      }, { once: true });
    }
  }
}

function initializePreventionChecklist() {
  const checkboxes = [...document.querySelectorAll("[data-prevention-check]")];
  const count = document.querySelector("[data-checklist-count]");
  const meter = document.querySelector("[data-checklist-meter]");

  if (!count || !(meter instanceof HTMLElement) || checkboxes.length === 0) {
    return;
  }

  function updateChecklist() {
    const checkedCount = checkboxes.filter((checkbox) => checkbox.checked).length;
    count.textContent = `${checkedCount} of ${checkboxes.length} reviewed`;
    meter.style.width = `${getProgressPercent(checkedCount, checkboxes.length)}%`;
  }

  for (const checkbox of checkboxes) {
    checkbox.addEventListener("change", updateChecklist);
  }
}

function createReviewCard(reviewItem, index) {
  const card = document.createElement("article");
  const status = document.createElement("span");
  const title = document.createElement("h4");
  const selectedAnswer = document.createElement("p");
  const correctAnswer = document.createElement("p");
  const explanation = document.createElement("p");

  card.className = `review-card ${reviewItem.isCorrect ? "is-correct" : "is-incorrect"}`;
  status.className = "review-status";
  status.textContent = reviewItem.isCorrect ? "Correct" : "Review this answer";
  title.textContent = `${index + 1}. ${reviewItem.prompt}`;
  selectedAnswer.textContent = `Your answer: ${reviewItem.selectedAnswer}`;
  correctAnswer.textContent = `Correct answer: ${reviewItem.correctAnswer}`;
  explanation.textContent = reviewItem.explanation;
  card.append(status, title, selectedAnswer, correctAnswer, explanation);

  return card;
}

function initializeQuiz() {
  const panel = document.querySelector("[data-quiz-panel]");
  const results = document.querySelector("[data-quiz-results]");
  const questionPosition = document.querySelector("[data-question-position]");
  const answerProgress = document.querySelector("[data-answer-progress]");
  const progressBar = document.querySelector("[data-quiz-progress]");
  const questionLegend = document.querySelector("[data-quiz-question]");
  const optionsContainer = document.querySelector("[data-quiz-options]");
  const quizStatus = document.querySelector("[data-quiz-status]");
  const previousButton = document.querySelector("[data-quiz-previous]");
  const nextButton = document.querySelector("[data-quiz-next]");
  const retryButton = document.querySelector("[data-quiz-retry]");
  const printButton = document.querySelector("[data-print-summary]");
  const resultHeading = document.querySelector("[data-result-heading]");
  const resultScore = document.querySelector("[data-result-score]");
  const resultMessage = document.querySelector("[data-result-message]");
  const summaryScore = document.querySelector("[data-summary-score]");
  const summaryDate = document.querySelector("[data-summary-date]");
  const answerReview = document.querySelector("[data-answer-review]");
  const storage = getBrowserStorage();

  const requiredElements = [
    panel,
    results,
    questionPosition,
    answerProgress,
    progressBar,
    questionLegend,
    optionsContainer,
    quizStatus,
    previousButton,
    nextButton,
    retryButton,
    printButton,
    resultHeading,
    resultScore,
    resultMessage,
    summaryScore,
    summaryDate,
    answerReview,
  ];

  if (requiredElements.some((element) => !element)) {
    return;
  }

  let quizProgress = loadQuizProgress(storage, QUIZ_QUESTIONS);

  questionLegend.tabIndex = -1;
  resultHeading.tabIndex = -1;
  progressBar.max = QUIZ_QUESTIONS.length;

  function saveProgress(nextProgress) {
    quizProgress = nextProgress;
    return saveQuizProgress(storage, quizProgress);
  }

  function renderQuizProgress() {
    const answeredCount = Object.keys(quizProgress.answers).length;
    const percentage = getProgressPercent(answeredCount, QUIZ_QUESTIONS.length);

    answerProgress.textContent = `${percentage}% answered`;
    progressBar.value = answeredCount;
    progressBar.textContent = `${answeredCount} of ${QUIZ_QUESTIONS.length} answered`;
  }

  function renderQuestion(shouldFocus = false) {
    const question = QUIZ_QUESTIONS[quizProgress.currentIndex];
    const savedAnswer = quizProgress.answers[question.id];

    questionPosition.textContent = `Question ${quizProgress.currentIndex + 1} of ${QUIZ_QUESTIONS.length}`;
    renderQuizProgress();
    questionLegend.textContent = question.prompt;
    optionsContainer.replaceChildren();

    for (const option of question.options) {
      const label = document.createElement("label");
      const input = document.createElement("input");
      const labelText = document.createElement("span");

      label.className = "quiz-option";
      input.type = "radio";
      input.name = `answer-${question.id}`;
      input.value = option.id;
      input.checked = savedAnswer === option.id;
      labelText.textContent = option.label;

      input.addEventListener("change", () => {
        const nextProgress = {
          ...quizProgress,
          answers: {
            ...quizProgress.answers,
            [question.id]: option.id,
          },
        };
        const didSave = saveProgress(nextProgress);
        nextButton.disabled = false;
        quizStatus.textContent = didSave
          ? "Answer selected. Progress saved in this browser."
          : "Answer selected. Browser storage is unavailable, so progress is kept only for this visit.";

        renderQuizProgress();
      });

      label.append(input, labelText);
      optionsContainer.append(label);
    }

    previousButton.disabled = quizProgress.currentIndex === 0;
    nextButton.disabled = savedAnswer === undefined;
    nextButton.textContent = quizProgress.currentIndex === QUIZ_QUESTIONS.length - 1
      ? "Finish quiz"
      : "Next question";
    quizStatus.textContent = savedAnswer === undefined
      ? "Select one answer to continue."
      : "Saved answer loaded. You can change it or continue.";

    if (shouldFocus) {
      questionLegend.focus();
    }
  }

  function showResults({ persistCompletion = true, shouldFocus = true } = {}) {
    if (persistCompletion) {
      saveProgress({
        ...quizProgress,
        currentIndex: QUIZ_QUESTIONS.length - 1,
        completed: true,
      });
    }

    const evaluation = evaluateQuiz(QUIZ_QUESTIONS, quizProgress.answers);
    const completedDate = new Intl.DateTimeFormat("en", {
      dateStyle: "long",
    }).format(new Date());

    panel.hidden = true;
    results.hidden = false;
    document.body.classList.add("quiz-complete");
    resultHeading.textContent = evaluation.percentage >= 80
      ? "Strong defensive instincts"
      : "Review the evidence and try again";
    resultScore.textContent = `${evaluation.score} / ${evaluation.total} · ${evaluation.percentage}%`;
    resultMessage.textContent = evaluation.percentage >= 80
      ? "You consistently identified safer verification and reporting choices. Review every explanation to reinforce the habit."
      : "Use the answer review to find missed signals, then retry. The goal is a repeatable process, not a one-time score.";
    summaryScore.textContent = `${evaluation.score} of ${evaluation.total} (${evaluation.percentage}%)`;
    summaryDate.textContent = completedDate;
    answerReview.replaceChildren(
      ...evaluation.review.map((reviewItem, index) => createReviewCard(reviewItem, index)),
    );
    if (shouldFocus) {
      resultHeading.focus();
    }
  }

  function resetQuiz() {
    saveProgress(createEmptyProgress());
    document.body.classList.remove("quiz-complete");
    results.hidden = true;
    panel.hidden = false;
    resultScore.textContent = "";
    resultMessage.textContent = "";
    summaryScore.textContent = "";
    summaryDate.textContent = "";
    answerReview.replaceChildren();
    renderQuestion(true);
  }

  previousButton.addEventListener("click", () => {
    if (quizProgress.currentIndex === 0) {
      return;
    }

    saveProgress({
      ...quizProgress,
      currentIndex: quizProgress.currentIndex - 1,
    });
    renderQuestion(true);
  });

  nextButton.addEventListener("click", () => {
    const currentQuestion = QUIZ_QUESTIONS[quizProgress.currentIndex];

    if (!quizProgress.answers[currentQuestion.id]) {
      quizStatus.textContent = "Choose an answer before continuing.";
      return;
    }

    if (quizProgress.currentIndex === QUIZ_QUESTIONS.length - 1) {
      showResults();
      return;
    }

    saveProgress({
      ...quizProgress,
      currentIndex: quizProgress.currentIndex + 1,
    });
    renderQuestion(true);
  });

  retryButton.addEventListener("click", () => {
    resetQuiz();
  });

  printButton.addEventListener("click", () => {
    window.print();
  });

  if (quizProgress.completed) {
    showResults({ persistCompletion: false, shouldFocus: false });
  } else {
    renderQuestion();
  }
}

initializeNavigation();
initializeEvidenceTrace();
initializeSpotExercise();
initializePreventionChecklist();
initializeQuiz();
