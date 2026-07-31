import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { constants } from "node:fs";
import { access, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import http from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { QUIZ_QUESTIONS } from "../js/quiz-data.js";
import { QUIZ_STORAGE_KEY } from "../js/quiz.js";

const TEST_TIMEOUT_MS = 15_000;
const execFileAsync = promisify(execFile);
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const completedPdfPath = path.join(tmpdir(), "signal-check-completed-print.pdf");
const contentTypes = new Map([
  [".css", "text/css; charset=utf-8"],
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".md", "text/markdown; charset=utf-8"],
]);

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function findChromium() {
  const candidates = [
    process.env.CHROME_PATH,
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
  ].filter(Boolean);

  for (const candidate of candidates) {
    try {
      await access(candidate, constants.X_OK);
      return candidate;
    } catch {
      // Continue to the next supported executable path.
    }
  }

  throw new Error("Chromium or Chrome was not found. Set CHROME_PATH to run this smoke test.");
}

function createStaticServer() {
  return http.createServer(async (request, response) => {
    try {
      const requestUrl = new URL(request.url ?? "/", "http://127.0.0.1");
      const requestedPath = requestUrl.pathname === "/" ? "/index.html" : requestUrl.pathname;
      const decodedPath = decodeURIComponent(requestedPath);
      const absolutePath = path.resolve(projectRoot, `.${decodedPath}`);

      if (!absolutePath.startsWith(`${projectRoot}${path.sep}`)) {
        response.writeHead(403).end("Forbidden");
        return;
      }

      const body = await readFile(absolutePath);
      response.writeHead(200, {
        "Content-Type": contentTypes.get(path.extname(absolutePath)) ?? "application/octet-stream",
        "Cache-Control": "no-store",
      });
      response.end(body);
    } catch {
      response.writeHead(404).end("Not found");
    }
  });
}

function listenOnLocalhost(server) {
  return new Promise((resolve, reject) => {
    function handleError(error) {
      server.off("listening", handleListening);
      reject(error);
    }

    function handleListening() {
      server.off("error", handleError);
      resolve();
    }

    server.once("error", handleError);
    server.once("listening", handleListening);
    server.listen(0, "127.0.0.1");
  });
}

function waitForDebuggerUrl(chromiumProcess) {
  return new Promise((resolve, reject) => {
    let output = "";
    const timeout = setTimeout(() => {
      reject(new Error(`Chromium debugging endpoint did not start. ${output.slice(-500)}`));
    }, TEST_TIMEOUT_MS);

    chromiumProcess.stderr.setEncoding("utf8");
    chromiumProcess.stderr.on("data", (chunk) => {
      output += chunk;
      const match = output.match(/DevTools listening on (ws:\/\/[^\s]+)/);

      if (match) {
        clearTimeout(timeout);
        resolve(match[1]);
      }
    });

    chromiumProcess.once("exit", (code) => {
      clearTimeout(timeout);
      reject(new Error(`Chromium exited before startup with code ${code}. ${output.slice(-500)}`));
    });
  });
}

async function getPageDebuggerUrl(browserDebuggerUrl) {
  const { port } = new URL(browserDebuggerUrl);
  const endpoint = `http://127.0.0.1:${port}/json/list`;
  const deadline = Date.now() + TEST_TIMEOUT_MS;

  while (Date.now() < deadline) {
    const response = await fetch(endpoint);
    const targets = await response.json();
    const pageTarget = targets.find((target) => target.type === "page");

    if (pageTarget?.webSocketDebuggerUrl) {
      return pageTarget.webSocketDebuggerUrl;
    }

    await delay(50);
  }

  throw new Error("No debuggable Chromium page was available.");
}

async function createCdpClient(webSocketUrl) {
  const socket = new WebSocket(webSocketUrl);
  const eventListeners = new Map();
  const pendingCommands = new Map();
  let commandId = 0;

  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("CDP WebSocket connection timed out.")), TEST_TIMEOUT_MS);

    socket.addEventListener("open", () => {
      clearTimeout(timeout);
      resolve();
    }, { once: true });
    socket.addEventListener("error", () => {
      clearTimeout(timeout);
      reject(new Error("CDP WebSocket connection failed."));
    }, { once: true });
  });

  socket.addEventListener("message", (event) => {
    const message = JSON.parse(String(event.data));
    const pending = pendingCommands.get(message.id);

    if (!pending) {
      for (const listener of eventListeners.get(message.method) ?? []) {
        listener(message.params ?? {});
      }
      return;
    }

    pendingCommands.delete(message.id);
    if (message.error) {
      pending.reject(new Error(`${message.error.message} (${message.error.code})`));
      return;
    }

    pending.resolve(message.result);
  });

  function send(method, params = {}) {
    const id = ++commandId;

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        pendingCommands.delete(id);
        reject(new Error(`CDP command timed out: ${method}`));
      }, TEST_TIMEOUT_MS);

      pendingCommands.set(id, {
        resolve(result) {
          clearTimeout(timeout);
          resolve(result);
        },
        reject(error) {
          clearTimeout(timeout);
          reject(error);
        },
      });
      socket.send(JSON.stringify({ id, method, params }));
    });
  }

  return {
    send,
    on(method, listener) {
      const listeners = eventListeners.get(method) ?? [];
      eventListeners.set(method, [...listeners, listener]);
    },
    close() {
      socket.close();
    },
  };
}

async function pressKey(client, key, code = key) {
  const virtualKeyCode = key === "Enter" ? 13 : key === " " ? 32 : key === "Tab" ? 9 : key === "Escape" ? 27 : 0;
  const text = key === "Enter" ? "\r" : key === " " ? " " : undefined;
  const keyEvent = {
    key,
    code,
    windowsVirtualKeyCode: virtualKeyCode,
    nativeVirtualKeyCode: virtualKeyCode,
    ...(text === undefined ? {} : { text }),
  };

  await client.send("Page.bringToFront");
  await delay(25);
  await client.send("Input.dispatchKeyEvent", { type: "keyDown", ...keyEvent });
  await client.send("Input.dispatchKeyEvent", { type: "keyUp", ...keyEvent });
}

async function evaluate(client, expression) {
  const result = await client.send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });

  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.text ?? "Browser evaluation failed.");
  }

  return result.result.value;
}

async function waitFor(client, expression, description) {
  const deadline = Date.now() + TEST_TIMEOUT_MS;

  while (Date.now() < deadline) {
    if (await evaluate(client, expression)) {
      return;
    }

    await delay(50);
  }

  throw new Error(`Timed out waiting for ${description}.`);
}

async function setViewport(client, width, height, mobile = false) {
  await client.send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile,
  });
}

async function runBrowserChecks(client, pageUrl) {
  const browserErrors = [];
  const localResourceFailures = [];
  const viewportResults = [];

  client.on("Runtime.exceptionThrown", ({ exceptionDetails }) => {
    browserErrors.push(`Uncaught exception: ${exceptionDetails?.text ?? "unknown"}`);
  });
  client.on("Runtime.consoleAPICalled", ({ type, args }) => {
    if (type === "error") {
      browserErrors.push(`Console error: ${args?.map(({ value, description }) => value ?? description).join(" ")}`);
    }
  });
  client.on("Log.entryAdded", ({ entry }) => {
    if (entry?.level === "error" && !entry.url?.endsWith("/favicon.ico")) {
      browserErrors.push(`Browser log error: ${entry.text}`);
    }
  });
  client.on("Network.responseReceived", ({ response }) => {
    if (response?.url?.startsWith(pageUrl) && response.status >= 400 && !response.url.endsWith("/favicon.ico")) {
      localResourceFailures.push(`${response.status} ${response.url}`);
    }
  });
  client.on("Network.loadingFailed", ({ errorText, canceled }) => {
    if (!canceled) {
      localResourceFailures.push(errorText ?? "unknown network failure");
    }
  });

  await client.send("Page.enable");
  await client.send("Runtime.enable");
  await client.send("Log.enable");
  await client.send("Network.enable");
  await client.send("Page.addScriptToEvaluateOnNewDocument", {
    source: `window.__signalCheckUnhandledErrors = [];
      window.addEventListener('error', (event) => window.__signalCheckUnhandledErrors.push(String(event.error || event.message)));
      window.addEventListener('unhandledrejection', (event) => window.__signalCheckUnhandledErrors.push(String(event.reason)));`,
  });
  await setViewport(client, 1440, 900);
  await client.send("Page.navigate", { url: pageUrl });
  await waitFor(
    client,
    "document.readyState === 'complete' && document.querySelector('[data-quiz-question]')?.textContent !== 'Loading question…'",
    "application startup",
  );

  const initialAudit = await evaluate(client, `(() => ({
    title: document.title,
    sections: document.querySelectorAll('main section[id]').length,
    requiredSections: ${JSON.stringify([
      "home",
      "learning-objectives",
      "what-is-phishing",
      "types-of-phishing",
      "red-flags",
      "fake-website-detection",
      "social-engineering",
      "realistic-examples",
      "prevention-checklist",
      "interactive-quiz",
      "resources-reporting",
      "key-takeaways",
      "about-project",
    ])}.every((id) => document.getElementById(id)),
    noOverflow: document.documentElement.scrollWidth <= window.innerWidth,
    quizQuestion: document.querySelector('[data-quiz-question]').textContent,
    progress: (() => {
      const element = document.querySelector('[data-quiz-progress]');
      return { label: element.getAttribute('aria-label'), min: 0, max: element.max, value: element.value };
    })(),
  }))()`);

  assert.match(initialAudit.title, /Signal Check/);
  assert.ok(initialAudit.sections >= 13);
  assert.equal(initialAudit.requiredSections, true);
  assert.equal(initialAudit.noOverflow, true);
  assert.equal(initialAudit.quizQuestion, QUIZ_QUESTIONS[0].prompt);
  assert.deepEqual(initialAudit.progress, { label: "Quiz answer progress", min: 0, max: 14, value: 0 });

  const initialAccessibilityTree = await client.send("Accessibility.getFullAXTree");
  const progressNode = initialAccessibilityTree.nodes.find(({ role }) => role?.value === "progressbar");
  const progressProperties = Object.fromEntries(
    progressNode.properties.map(({ name, value }) => [name, value.value]),
  );
  assert.equal(progressNode.name.value, "Quiz answer progress");
  assert.equal(progressNode.value.value, 0);
  assert.equal(progressProperties.valuemin, 0);
  assert.equal(progressProperties.valuemax, QUIZ_QUESTIONS.length);

  await evaluate(client, "document.querySelector('.skip-link').focus()");
  await pressKey(client, "Enter", "Enter");
  await pressKey(client, "Tab", "Tab");
  const skipLinkAudit = await evaluate(client, `(() => ({
    text: document.activeElement.textContent.trim(),
    inMain: document.querySelector('main').contains(document.activeElement),
  }))()`);
  assert.equal(skipLinkAudit.text, "Start the training");
  assert.equal(skipLinkAudit.inMain, true);

  const navigationAudit = await evaluate(client, `(() => [...document.querySelectorAll('.primary-navigation a')].map((link) => {
    link.click();
    return location.hash === link.getAttribute('href') && document.querySelector(link.getAttribute('href')) !== null;
  }))()`);
  assert.ok(navigationAudit.every(Boolean));

  const evidenceStatuses = await evaluate(client, `(() => [...document.querySelectorAll('[data-signal]')].map((button) => {
    button.click();
    return document.querySelector('[data-signal-status]').textContent;
  }))()`);
  assert.equal(evidenceStatuses.length, 3);
  assert.ok(evidenceStatuses.every((status) => status.length > 30));
  assert.match(evidenceStatuses[2], /true domain/i);

  const targetSizeAudit = await evaluate(client, `(() => [...document.querySelectorAll('a, button, input')]
    .filter((element) => {
      const style = getComputedStyle(element);
      return style.display !== 'none' && style.visibility !== 'hidden';
    })
    .map((element) => {
      const rect = element.getBoundingClientRect();
      return { label: element.textContent?.trim() || element.getAttribute('aria-label') || element.type, width: rect.width, height: rect.height };
    })
    .filter(({ width, height }) => (width > 0 || height > 0) && (width < 24 || height < 24)))()`);
  assert.deepEqual(targetSizeAudit, []);

  const initialSpotStates = await evaluate(client, `([...document.querySelectorAll('[data-spot-choice]')]
    .map((button) => button.getAttribute('aria-pressed')))`) ;
  assert.ok(initialSpotStates.every((state) => state === "false"));

  await evaluate(client, `document.querySelector('[data-scenario-id="internship-file"] [data-spot-choice="routine"]').focus()`);
  await pressKey(client, "Enter", "Enter");
  const incorrectSpotAudit = await evaluate(client, `(() => {
    const card = document.querySelector('[data-scenario-id="internship-file"]');
    return {
      selected: card.querySelector('[data-spot-choice="routine"]').getAttribute('aria-pressed'),
      feedback: card.querySelector('.scenario-feedback').textContent,
    };
  })()`);
  assert.equal(incorrectSpotAudit.selected, "true");
  assert.match(incorrectSpotAudit.feedback, /Selected: Routine\./);
  assert.match(incorrectSpotAudit.feedback, /Not quite/);

  await evaluate(client, `document.querySelector('[data-scenario-id="parcel-text"] [data-spot-choice="phish"]').focus()`);
  await pressKey(client, " ", "Space");
  const correctSpotAudit = await evaluate(client, `(() => {
    const card = document.querySelector('[data-scenario-id="parcel-text"]');
    return {
      selected: card.querySelector('[data-spot-choice="phish"]').getAttribute('aria-pressed'),
      feedback: card.querySelector('.scenario-feedback').textContent,
    };
  })()`);
  assert.equal(correctSpotAudit.selected, "true");
  assert.match(correctSpotAudit.feedback, /Selected: Likely phishing\./);
  assert.match(correctSpotAudit.feedback, /Good classification/);

  const spotResult = await evaluate(client, `(() => {
    [...document.querySelectorAll('[data-scenario-id]')].slice(2).forEach((card) => {
      card.querySelector('[data-spot-choice="' + card.dataset.correctAnswer + '"]').click();
    });
    return document.querySelector('[data-spot-score]').textContent;
  })()`);
  assert.match(spotResult, /4 of 4 reviewed · 3 correct/);

  await evaluate(client, "document.querySelector('[data-prevention-check]').focus()");
  await pressKey(client, " ", "Space");
  const checklistResult = await evaluate(client, `(() => {
    [...document.querySelectorAll('[data-prevention-check]')].slice(1).forEach((checkbox) => checkbox.click());
    return {
      count: document.querySelector('[data-checklist-count]').textContent,
      width: document.querySelector('[data-checklist-meter]').style.width,
    };
  })()`);
  assert.equal(checklistResult.count, "6 of 6 reviewed");
  assert.equal(checklistResult.width, "100%");

  const unansweredGuardAudit = await evaluate(client, `(() => {
    const button = document.querySelector('[data-quiz-next]');
    const before = {
      question: document.querySelector('[data-quiz-question]').textContent,
      status: document.querySelector('[data-quiz-status]').textContent,
      value: document.querySelector('[data-quiz-progress]').value,
    };
    button.click();
    return {
      before,
      after: {
        question: document.querySelector('[data-quiz-question]').textContent,
        status: document.querySelector('[data-quiz-status]').textContent,
        value: document.querySelector('[data-quiz-progress]').value,
      },
      disabled: button.disabled,
    };
  })()`);
  assert.equal(unansweredGuardAudit.disabled, true);
  assert.deepEqual(unansweredGuardAudit.after, unansweredGuardAudit.before);

  await evaluate(client, `document.querySelector('input[name="answer-q1"][value="${QUIZ_QUESTIONS[0].correctOptionId}"]').focus()`);
  await pressKey(client, " ", "Space");
  assert.deepEqual(
    await evaluate(client, `(() => {
      const progress = document.querySelector('[data-quiz-progress]');
      return { value: progress.value, max: progress.max, status: document.querySelector('[data-quiz-status]').textContent };
    })()`),
    { value: 1, max: QUIZ_QUESTIONS.length, status: "Answer selected. Progress saved in this browser." },
  );
  const updatedAccessibilityTree = await client.send("Accessibility.getFullAXTree");
  const updatedProgressNode = updatedAccessibilityTree.nodes.find(({ role }) => role?.value === "progressbar");
  assert.equal(updatedProgressNode.value.value, 1);
  await evaluate(client, "document.querySelector('[data-quiz-next]').focus()");
  await pressKey(client, "Enter", "Enter");

  await evaluate(client, "document.querySelector('[data-quiz-previous]').focus()");
  await pressKey(client, "Enter", "Enter");
  const previousAudit = await evaluate(client, `(() => {
    const checked = document.querySelector('input[name="answer-q1"]:checked')?.value;
    return checked;
  })()`);
  assert.equal(previousAudit, QUIZ_QUESTIONS[0].correctOptionId);
  await evaluate(client, "document.querySelector('[data-quiz-next]').focus()");
  await pressKey(client, "Enter", "Enter");

  const savedProgress = await evaluate(client, `JSON.parse(localStorage.getItem(${JSON.stringify(QUIZ_STORAGE_KEY)}))`);
  assert.equal(savedProgress.currentIndex, 1);
  assert.equal(savedProgress.answers.q1, QUIZ_QUESTIONS[0].correctOptionId);
  assert.equal(savedProgress.completed, false);

  await client.send("Page.reload", { ignoreCache: true });
  await waitFor(
    client,
    `document.querySelector('[data-quiz-question]')?.textContent === ${JSON.stringify(QUIZ_QUESTIONS[1].prompt)}`,
    "localStorage quiz resume",
  );

  for (const question of QUIZ_QUESTIONS.slice(1)) {
    await evaluate(client, `(() => {
      document.querySelector('input[name="answer-${question.id}"][value="${question.correctOptionId}"]').click();
      document.querySelector('[data-quiz-next]').click();
    })()`);
  }

  const resultAudit = await evaluate(client, `(() => ({
    resultsVisible: !document.querySelector('[data-quiz-results]').hidden,
    score: document.querySelector('[data-result-score]').textContent,
    reviews: document.querySelectorAll('.review-card').length,
    disclaimer: document.querySelector('.certification-note').textContent,
  }))()`);
  assert.equal(resultAudit.resultsVisible, true);
  assert.match(resultAudit.score, /14 \/ 14 · 100%/);
  assert.equal(resultAudit.reviews, QUIZ_QUESTIONS.length);
  assert.match(resultAudit.disclaimer, /not an official certification/i);

  const completedProgress = await evaluate(client, `JSON.parse(localStorage.getItem(${JSON.stringify(QUIZ_STORAGE_KEY)}))`);
  assert.equal(completedProgress.completed, true);

  await client.send("Page.reload", { ignoreCache: true });
  await waitFor(
    client,
    "!document.querySelector('[data-quiz-results]').hidden",
    "completed results restoration",
  );
  const restoredResultAudit = await evaluate(client, `(() => ({
    panelHidden: document.querySelector('[data-quiz-panel]').hidden,
    resultsVisible: !document.querySelector('[data-quiz-results]').hidden,
    score: document.querySelector('[data-result-score]').textContent,
    reviews: document.querySelectorAll('.review-card').length,
  }))()`);
  assert.equal(restoredResultAudit.panelHidden, true);
  assert.equal(restoredResultAudit.resultsVisible, true);
  assert.match(restoredResultAudit.score, /14 \/ 14 · 100%/);
  assert.equal(restoredResultAudit.reviews, QUIZ_QUESTIONS.length);

  await evaluate(client, `(() => {
    window.__signalCheckPrintInvoked = false;
    window.print = () => { window.__signalCheckPrintInvoked = true; };
    document.querySelector('[data-print-summary]').focus();
  })()`);
  await pressKey(client, "Enter", "Enter");
  assert.equal(await evaluate(client, "window.__signalCheckPrintInvoked"), true);

  await client.send("Emulation.setEmulatedMedia", { media: "print" });
  const printAudit = await evaluate(client, `(() => ({
    summary: getComputedStyle(document.querySelector('.completion-summary')).visibility,
    header: getComputedStyle(document.querySelector('.site-header')).visibility,
  }))()`);
  assert.equal(printAudit.summary, "visible");
  assert.equal(printAudit.header, "hidden");

  const printedPdf = await client.send("Page.printToPDF", {
    printBackground: true,
    preferCSSPageSize: true,
  });
  const pdfBuffer = Buffer.from(printedPdf.data, "base64");
  assert.ok(pdfBuffer.length > 1_000);
  await writeFile(completedPdfPath, pdfBuffer);
  assert.ok((await stat(completedPdfPath)).size > 1_000);
  const [{ stdout: pdfInfo }, { stdout: pdfText }] = await Promise.all([
    execFileAsync("pdfinfo", [completedPdfPath], { encoding: "utf8" }),
    execFileAsync("pdftotext", [completedPdfPath, "-"], { encoding: "utf8" }),
  ]);
  assert.match(pdfInfo, /^Pages:\s+1$/m);
  assert.match(pdfInfo, /^Page size:.*\(A4\)$/m);
  assert.match(pdfText, /Printable completion summary/i);
  assert.match(pdfText, /Mahmoud Abdullah/);
  assert.match(pdfText, /CodeAlpha Cyber Security Internship/);
  assert.match(pdfText, /14 of 14 \(100%\)/);
  assert.match(pdfText, /not an official certification/i);
  await client.send("Emulation.setEmulatedMedia", { media: "screen" });

  const screenshot = await client.send("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: false,
  });
  assert.ok(screenshot.data.length > 10_000);
  await writeFile(
    path.join(tmpdir(), "signal-check-desktop-preview.png"),
    Buffer.from(screenshot.data, "base64"),
  );

  await evaluate(client, "document.querySelector('[data-quiz-retry]').focus()");
  await pressKey(client, "Enter", "Enter");
  const retryAudit = await evaluate(client, `(() => ({
      panelVisible: !document.querySelector('[data-quiz-panel]').hidden,
      question: document.querySelector('[data-quiz-question]').textContent,
      score: document.querySelector('[data-result-score]').textContent,
      reviews: document.querySelectorAll('.review-card').length,
      progress: document.querySelector('[data-quiz-progress]').value,
      completedClass: document.body.classList.contains('quiz-complete'),
      storage: JSON.parse(localStorage.getItem(${JSON.stringify(QUIZ_STORAGE_KEY)})),
    }))()`);
  assert.equal(retryAudit.panelVisible, true);
  assert.equal(retryAudit.question, QUIZ_QUESTIONS[0].prompt);
  assert.equal(retryAudit.score, "");
  assert.equal(retryAudit.reviews, 0);
  assert.equal(retryAudit.progress, 0);
  assert.equal(retryAudit.completedClass, false);
  assert.deepEqual(retryAudit.storage, {
    version: 1,
    currentIndex: 0,
    answers: {},
    completed: false,
  });

  await evaluate(client, `localStorage.setItem(${JSON.stringify(QUIZ_STORAGE_KEY)}, 'not-json')`);
  await client.send("Page.reload", { ignoreCache: true });
  await waitFor(
    client,
    `document.querySelector('[data-quiz-question]')?.textContent === ${JSON.stringify(QUIZ_QUESTIONS[0].prompt)}`,
    "safe corrupt-storage reset",
  );
  assert.equal(
    await evaluate(client, "document.querySelector('[data-quiz-panel]').hidden"),
    false,
  );
  await evaluate(client, `localStorage.removeItem(${JSON.stringify(QUIZ_STORAGE_KEY)})`);

  for (const viewport of [
    { width: 1440, height: 900, mobile: false },
    { width: 1024, height: 768, mobile: false },
    { width: 768, height: 1024, mobile: false },
    { width: 390, height: 844, mobile: true },
    { width: 320, height: 720, mobile: true },
  ]) {
    await setViewport(client, viewport.width, viewport.height, viewport.mobile);
    await client.send("Page.navigate", { url: pageUrl });
    await waitFor(client, "document.readyState === 'complete'", `${viewport.width}px viewport load`);
    await evaluate(client, `(() => {
      document.documentElement.style.scrollBehavior = 'auto';
      window.scrollTo(0, 0);
    })()`);

    const viewportAudit = await evaluate(client, `(() => ({
      width: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      menuDisplay: getComputedStyle(document.querySelector('.menu-toggle')).display,
      eyebrow: (() => {
        const element = document.querySelector('.hero .eyebrow');
        const chip = element.querySelector('span');
        return { width: element.getBoundingClientRect().width, height: element.getBoundingClientRect().height, chipHeight: chip.getBoundingClientRect().height };
      })(),
      consoleTop: document.querySelector('.signal-console').getBoundingClientRect().top,
      resourceColumns: getComputedStyle(document.querySelector('.resource-links')).gridTemplateColumns.split(' ').length,
      resourceCardWidth: document.querySelector('.resource-links a').getBoundingClientRect().width,
      navigationVisible: getComputedStyle(document.querySelector('.primary-navigation')).display !== 'none',
      heroHeadingFits: document.querySelector('#hero-title').scrollWidth <= document.querySelector('#hero-title').clientWidth,
      heroElementsOverlap: (() => {
        const copy = document.querySelector('.hero-copy').getBoundingClientRect();
        const console = document.querySelector('.signal-console').getBoundingClientRect();
        return copy.left < console.right && copy.right > console.left && copy.top < console.bottom && copy.bottom > console.top;
      })(),
      quizControlsUsable: [...document.querySelectorAll('[data-quiz-previous], [data-quiz-next]')]
        .every((button) => button.getBoundingClientRect().width >= 24 && button.getBoundingClientRect().height >= 24),
    }))()`);
    assert.equal(viewportAudit.width, viewport.width);
    assert.ok(viewportAudit.scrollWidth <= viewport.width, `Horizontal overflow at ${viewport.width}px`);
    assert.equal(viewportAudit.heroHeadingFits, true, `Clipped hero heading at ${viewport.width}px`);
    assert.equal(viewportAudit.heroElementsOverlap, false, `Hero elements overlap at ${viewport.width}px`);
    assert.equal(viewportAudit.quizControlsUsable, true, `Quiz controls are unusable at ${viewport.width}px`);
    assert.ok(viewportAudit.resourceCardWidth >= 260, `Resource cards are cramped at ${viewport.width}px`);

    if (viewport.width <= 768) {
      assert.notEqual(viewportAudit.menuDisplay, "none");
      await evaluate(client, "document.querySelector('.menu-toggle').focus()");
      await pressKey(client, "Enter", "Enter");
      assert.equal(await evaluate(client, "document.querySelector('.menu-toggle').getAttribute('aria-expanded')"), "true");
      await pressKey(client, "Escape", "Escape");
      const escapedMenu = await evaluate(client, `(() => ({
        expanded: document.querySelector('.menu-toggle').getAttribute('aria-expanded'),
        focused: document.activeElement === document.querySelector('.menu-toggle'),
      }))()`);
      assert.deepEqual(escapedMenu, { expanded: "false", focused: true });

      await pressKey(client, "Enter", "Enter");
      await pressKey(client, "Tab", "Tab");
      await pressKey(client, "Enter", "Enter");
      assert.deepEqual(
        await evaluate(client, `(() => ({
          expanded: document.querySelector('.menu-toggle').getAttribute('aria-expanded'),
          visuallyOpen: document.querySelector('.primary-navigation').classList.contains('is-open'),
        }))()`),
        { expanded: "false", visuallyOpen: false },
      );
    } else {
      assert.equal(viewportAudit.navigationVisible, true, `Desktop navigation is hidden at ${viewport.width}px`);
    }

    assert.ok(viewportAudit.consoleTop <= viewport.height * 1.2, `Evidence console appears too late at ${viewport.width}px`);

    if (viewport.width === 320) {
      assert.ok(viewportAudit.eyebrow.height <= viewportAudit.eyebrow.chipHeight + 2, "Hero eyebrow wraps at 320px");
      assert.ok(viewportAudit.eyebrow.width <= viewport.width - 32, "Hero eyebrow exceeds its 320px container");
      assert.equal(viewportAudit.resourceColumns, 1);
    }

    viewportResults.push({
      viewport: `${viewport.width}x${viewport.height}`,
      evidenceConsoleY: Math.round(viewportAudit.consoleTop),
      horizontalOverflow: Math.max(0, viewportAudit.scrollWidth - viewport.width),
    });

    await evaluate(client, "window.scrollTo(0, 0)");

    const viewportScreenshot = await client.send("Page.captureScreenshot", {
      format: "png",
      captureBeyondViewport: false,
    });
    assert.ok(viewportScreenshot.data.length > 5_000);
    await writeFile(
      path.join(tmpdir(), `signal-check-${viewport.width}px.png`),
      Buffer.from(viewportScreenshot.data, "base64"),
    );
  }

  const inPageErrors = await evaluate(client, "window.__signalCheckUnhandledErrors");
  assert.deepEqual(inPageErrors, []);
  assert.deepEqual(browserErrors, []);
  assert.deepEqual(localResourceFailures, []);
  return viewportResults;
}

const chromiumPath = await findChromium();
const userDataDirectory = await mkdtemp(path.join(tmpdir(), "signal-check-chromium-"));
const server = createStaticServer();
let chromiumProcess;
let client;

try {
  await listenOnLocalhost(server);
  const address = server.address();
  const pageUrl = `http://127.0.0.1:${address.port}/`;

  chromiumProcess = spawn(chromiumPath, [
    "--headless=new",
    "--no-sandbox",
    "--disable-gpu",
    "--disable-dev-shm-usage",
    `--user-data-dir=${userDataDirectory}`,
    "--remote-debugging-port=0",
    "--window-size=1440,900",
    "about:blank",
  ], {
    stdio: ["ignore", "ignore", "pipe"],
  });

  const browserDebuggerUrl = await waitForDebuggerUrl(chromiumProcess);
  const pageDebuggerUrl = await getPageDebuggerUrl(browserDebuggerUrl);
  client = await createCdpClient(pageDebuggerUrl);
  const viewportResults = await runBrowserChecks(client, pageUrl);
  process.stdout.write("Browser smoke checks passed: five viewports, keyboard, persistence, completed reload, retry, runtime errors, and one-page PDF.\n");
  process.stdout.write(`PDF: ${completedPdfPath}\n`);
  process.stdout.write(`Viewport geometry: ${JSON.stringify(viewportResults)}\n`);
} finally {
  client?.close();
  if (chromiumProcess && chromiumProcess.exitCode === null) {
    const exitPromise = new Promise((resolve) => chromiumProcess.once("exit", resolve));
    chromiumProcess.kill("SIGTERM");
    await exitPromise;
  }
  await new Promise((resolve) => server.close(resolve));
  await rm(userDataDirectory, {
    recursive: true,
    force: true,
    maxRetries: 5,
    retryDelay: 100,
  });
}
