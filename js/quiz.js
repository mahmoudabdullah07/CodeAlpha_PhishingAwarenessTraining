export const QUIZ_STORAGE_KEY = "phishingAwarenessQuizProgressV1";

const QUIZ_PROGRESS_VERSION = 1;

export function createEmptyProgress() {
  return {
    version: QUIZ_PROGRESS_VERSION,
    currentIndex: 0,
    answers: {},
    completed: false,
  };
}

export function getProgressPercent(answeredCount, totalCount) {
  if (!Number.isFinite(totalCount) || totalCount <= 0) {
    return 0;
  }

  const safeAnsweredCount = Math.min(Math.max(Number(answeredCount) || 0, 0), totalCount);
  return Math.round((safeAnsweredCount / totalCount) * 100);
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isValidProgress(progress, questions) {
  if (!isPlainObject(progress) || progress.version !== QUIZ_PROGRESS_VERSION) {
    return false;
  }

  if (!Number.isInteger(progress.currentIndex) || progress.currentIndex < 0 || progress.currentIndex >= questions.length) {
    return false;
  }

  if (!isPlainObject(progress.answers)) {
    return false;
  }

  if (progress.completed !== undefined && typeof progress.completed !== "boolean") {
    return false;
  }

  const questionsById = new Map(questions.map((question) => [question.id, question]));
  const answerEntries = Object.entries(progress.answers);

  if (answerEntries.length > questions.length) {
    return false;
  }

  const answersAreValid = answerEntries.every(([questionId, optionId]) => {
    const question = questionsById.get(questionId);
    return typeof optionId === "string"
      && question !== undefined
      && question.options.some((option) => option.id === optionId);
  });

  if (!answersAreValid) {
    return false;
  }

  const precedingQuestionsAreAnswered = questions
    .slice(0, progress.currentIndex)
    .every((question) => Object.hasOwn(progress.answers, question.id));

  if (!precedingQuestionsAreAnswered) {
    return false;
  }

  return progress.completed !== true
    || (progress.currentIndex === questions.length - 1 && answerEntries.length === questions.length);
}

export function loadQuizProgress(storage, questions) {
  try {
    const savedValue = storage?.getItem(QUIZ_STORAGE_KEY);

    if (savedValue === null || savedValue === undefined) {
      return createEmptyProgress();
    }

    const parsedProgress = JSON.parse(savedValue);
    return isValidProgress(parsedProgress, questions)
      ? {
          version: QUIZ_PROGRESS_VERSION,
          currentIndex: parsedProgress.currentIndex,
          answers: { ...parsedProgress.answers },
          completed: parsedProgress.completed ?? false,
        }
      : createEmptyProgress();
  } catch {
    return createEmptyProgress();
  }
}

export function saveQuizProgress(storage, progress) {
  if (!storage || typeof storage.setItem !== "function") {
    return false;
  }

  try {
    storage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

export function clearQuizProgress(storage) {
  try {
    storage?.removeItem(QUIZ_STORAGE_KEY);
  } catch {
    // Storage can be unavailable in private or restricted browsing contexts.
  }
}

export function evaluateQuiz(questions, answers) {
  const review = questions.map((question) => {
    const selectedOption = question.options.find((option) => option.id === answers[question.id]);
    const correctOption = question.options.find((option) => option.id === question.correctOptionId);

    return {
      questionId: question.id,
      prompt: question.prompt,
      selectedAnswer: selectedOption?.label ?? "No answer",
      correctAnswer: correctOption?.label ?? "Answer unavailable",
      explanation: question.explanation,
      isCorrect: selectedOption?.id === question.correctOptionId,
    };
  });
  const score = review.filter(({ isCorrect }) => isCorrect).length;
  const total = questions.length;

  return {
    score,
    total,
    percentage: total === 0 ? 0 : Math.round((score / total) * 100),
    review,
  };
}
