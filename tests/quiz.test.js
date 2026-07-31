import assert from "node:assert/strict";
import test from "node:test";

import { QUIZ_QUESTIONS } from "../js/quiz-data.js";
import {
  QUIZ_STORAGE_KEY,
  clearQuizProgress,
  createEmptyProgress,
  evaluateQuiz,
  getProgressPercent,
  loadQuizProgress,
  saveQuizProgress,
} from "../js/quiz.js";

function createMemoryStorage(initialValue = null) {
  const values = new Map();

  if (initialValue !== null) {
    values.set(QUIZ_STORAGE_KEY, initialValue);
  }

  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
    removeItem(key) {
      values.delete(key);
    },
  };
}

test("quiz includes at least 12 complete and uniquely identified questions", () => {
  assert.ok(QUIZ_QUESTIONS.length >= 12);
  assert.equal(new Set(QUIZ_QUESTIONS.map(({ id }) => id)).size, QUIZ_QUESTIONS.length);

  for (const question of QUIZ_QUESTIONS) {
    assert.match(question.id, /^q\d+$/);
    assert.ok(question.prompt.length > 10);
    assert.ok(question.explanation.length > 20);
    assert.ok(question.options.length >= 3);
    assert.equal(new Set(question.options.map(({ id }) => id)).size, question.options.length);
    assert.ok(question.options.some(({ id }) => id === question.correctOptionId));
  }
});

test("evaluateQuiz scores answers and returns a review for every question", () => {
  const answers = Object.fromEntries(
    QUIZ_QUESTIONS.map((question, index) => [
      question.id,
      index === 0 ? "not-the-answer" : question.correctOptionId,
    ]),
  );

  const result = evaluateQuiz(QUIZ_QUESTIONS, answers);

  assert.equal(result.total, QUIZ_QUESTIONS.length);
  assert.equal(result.score, QUIZ_QUESTIONS.length - 1);
  assert.equal(result.percentage, Math.round(((QUIZ_QUESTIONS.length - 1) / QUIZ_QUESTIONS.length) * 100));
  assert.equal(result.review.length, QUIZ_QUESTIONS.length);
  assert.equal(result.review[0].isCorrect, false);
  assert.equal(result.review[0].selectedAnswer, "No answer");
  assert.equal(result.review[1].isCorrect, true);
  assert.equal(result.review[1].correctAnswer, QUIZ_QUESTIONS[1].options.find(({ id }) => id === QUIZ_QUESTIONS[1].correctOptionId).label);
});

test("empty quiz progress starts at the first unanswered question", () => {
  assert.deepEqual(createEmptyProgress(), {
    version: 1,
    currentIndex: 0,
    answers: {},
    completed: false,
  });
});

test("quiz progress percentage is bounded and based on answered questions", () => {
  assert.equal(getProgressPercent(0, 12), 0);
  assert.equal(getProgressPercent(3, 12), 25);
  assert.equal(getProgressPercent(99, 12), 100);
  assert.equal(getProgressPercent(-5, 12), 0);
  assert.equal(getProgressPercent(2, 0), 0);
});

test("valid quiz progress saves to and loads from storage", () => {
  const storage = createMemoryStorage();
  const progress = {
    version: 1,
    currentIndex: 2,
    answers: {
      [QUIZ_QUESTIONS[0].id]: QUIZ_QUESTIONS[0].correctOptionId,
      [QUIZ_QUESTIONS[1].id]: QUIZ_QUESTIONS[1].options[0].id,
    },
    completed: false,
  };

  assert.equal(saveQuizProgress(storage, progress), true);
  assert.deepEqual(loadQuizProgress(storage, QUIZ_QUESTIONS), progress);

  clearQuizProgress(storage);
  assert.deepEqual(loadQuizProgress(storage, QUIZ_QUESTIONS), createEmptyProgress());
});

test("legacy progress without a completion flag migrates safely", () => {
  const legacyProgress = {
    version: 1,
    currentIndex: 1,
    answers: {
      [QUIZ_QUESTIONS[0].id]: QUIZ_QUESTIONS[0].correctOptionId,
    },
  };
  const storage = createMemoryStorage(JSON.stringify(legacyProgress));

  assert.deepEqual(loadQuizProgress(storage, QUIZ_QUESTIONS), {
    ...legacyProgress,
    completed: false,
  });
});

test("completed progress persists only when every question has a valid answer", () => {
  const answers = Object.fromEntries(
    QUIZ_QUESTIONS.map((question) => [question.id, question.correctOptionId]),
  );
  const completedProgress = {
    version: 1,
    currentIndex: QUIZ_QUESTIONS.length - 1,
    answers,
    completed: true,
  };
  const storage = createMemoryStorage(JSON.stringify(completedProgress));

  assert.deepEqual(loadQuizProgress(storage, QUIZ_QUESTIONS), completedProgress);

  for (const invalidCompleted of ["true", 1, null, {}, []]) {
    const invalidStorage = createMemoryStorage(JSON.stringify({
      ...completedProgress,
      completed: invalidCompleted,
    }));
    assert.deepEqual(loadQuizProgress(invalidStorage, QUIZ_QUESTIONS), createEmptyProgress());
  }

  const partialStorage = createMemoryStorage(JSON.stringify({
    ...completedProgress,
    answers: { [QUIZ_QUESTIONS[0].id]: QUIZ_QUESTIONS[0].correctOptionId },
  }));
  assert.deepEqual(loadQuizProgress(partialStorage, QUIZ_QUESTIONS), createEmptyProgress());
});

test("invalid, stale, or corrupt storage data resets safely", () => {
  const corruptStorage = createMemoryStorage("not-json");
  assert.deepEqual(loadQuizProgress(corruptStorage, QUIZ_QUESTIONS), createEmptyProgress());

  const staleStorage = createMemoryStorage(JSON.stringify({
    version: 99,
    currentIndex: 999,
    answers: { q1: "missing-option", injected: "value" },
  }));
  assert.deepEqual(loadQuizProgress(staleStorage, QUIZ_QUESTIONS), createEmptyProgress());

  const excessiveAnswers = Object.fromEntries(
    QUIZ_QUESTIONS.map((question) => [question.id, question.correctOptionId]),
  );

  for (const invalidProgress of [
    { version: 1, currentIndex: -1, answers: {}, completed: false },
    { version: 1, currentIndex: QUIZ_QUESTIONS.length, answers: {}, completed: false },
    { version: 1, currentIndex: 0, answers: [], completed: false },
    { version: 1, currentIndex: 0, answers: { q1: "missing-option" }, completed: false },
    { version: 1, currentIndex: 0, answers: { injected: "value" }, completed: false },
    { version: 1, currentIndex: QUIZ_QUESTIONS.length - 1, answers: {}, completed: false },
    { version: 1, currentIndex: 0, answers: { ...excessiveAnswers, injected: "value" }, completed: false },
    null,
    [],
  ]) {
    const invalidStorage = createMemoryStorage(JSON.stringify(invalidProgress));
    assert.deepEqual(loadQuizProgress(invalidStorage, QUIZ_QUESTIONS), createEmptyProgress());
  }
});

test("storage failures do not prevent quiz use", () => {
  const failingStorage = {
    getItem() {
      throw new Error("blocked");
    },
    setItem() {
      throw new Error("blocked");
    },
    removeItem() {
      throw new Error("blocked");
    },
  };

  assert.equal(saveQuizProgress(null, createEmptyProgress()), false);
  assert.equal(saveQuizProgress(failingStorage, createEmptyProgress()), false);
  assert.deepEqual(loadQuizProgress(null, QUIZ_QUESTIONS), createEmptyProgress());
  assert.deepEqual(loadQuizProgress(failingStorage, QUIZ_QUESTIONS), createEmptyProgress());
  assert.doesNotThrow(() => clearQuizProgress(failingStorage));
});
