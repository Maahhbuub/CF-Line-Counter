// Newer Codeforces problems mark each input line of a multi-test sample with
// "test-example-line-N" (N = test case). Older problems have plain-text input,
// and the output is always plain text, so test cases are worked out below.
// Every line we can match gets a data-cfl-test attribute with its test case.
const TEST_CLASS_RE = /test-example-line-(\d+)/;
const TRANSPARENT = "rgba(0, 0, 0, 0)";
const HOVER_COLOR = "#fffde7";

function getTestIndex(el) {
    const match = el && typeof el.className === "string" && el.className.match(TEST_CLASS_RE);
    return match ? match[1] : null;
}

function plainLines(field) {
    const lines = field.innerText.split('\n');
    while (lines.length && lines[lines.length - 1].trim() === "") lines.pop();
    return lines;
}

// Hide a <pre> and show a copy of it made of one <div> per line.
// The hidden original stays in place, so the Copy button keeps working.
function buildWrapper(field, lines) {
    const computedStyle = window.getComputedStyle(field);
    const wrapper = document.createElement("div");
    wrapper.className = "line-numbers-wrapper";

    // Apply the original styles to the wrapper
    wrapper.style.backgroundColor = computedStyle.backgroundColor;
    wrapper.style.color = computedStyle.color;
    wrapper.style.fontFamily = computedStyle.fontFamily;
    wrapper.style.fontSize = computedStyle.fontSize;
    wrapper.style.padding = computedStyle.padding;
    wrapper.style.border = computedStyle.border;
    wrapper.style.whiteSpace = computedStyle.whiteSpace;
    wrapper.style.overflow = computedStyle.overflow;

    const lineElements = lines.map(line => {
        const lineElement = document.createElement("div");
        lineElement.className = "line-numbered";
        lineElement.textContent = line.text;
        lineElement.dataset.baseBg = line.bg || "";
        lineElement.style.backgroundColor = line.bg || "";
        if (line.test != null) lineElement.dataset.cflTest = line.test;

        // Match the line height and margin to prevent extra spacing
        lineElement.style.margin = "0";
        lineElement.style.padding = "0";
        lineElement.style.lineHeight = computedStyle.lineHeight;

        wrapper.appendChild(lineElement);
        return lineElement;
    });

    field.style.display = "none";
    field.parentElement.insertBefore(wrapper, field);
    return { wrapper, lineElements };
}

// ---------- Output: line numbers on hover ----------

function setupOutput(field) {
    const lines = plainLines(field).map(text => ({ text }));
    const { wrapper, lineElements } = buildWrapper(field, lines);

    lineElements.forEach((lineElement, index) => {
        lineElement.addEventListener("mouseenter", () => {
            lineElement.style.backgroundColor = HOVER_COLOR;
            showLineNumber(lineElement, index + 1);
        });
        lineElement.addEventListener("mouseleave", (event) => {
            lineElement.style.backgroundColor = lineElement.dataset.baseBg;
            hideLineNumber(event);
        });
    });
    return wrapper;
}

// Function to show line number
function showLineNumber(lineElement, lineNumber) {
    const label = document.createElement("span");
    label.className = "line-number-label";
    label.textContent = lineNumber;

    lineElement.style.position = "relative"; // Ensure positioning works
    lineElement.appendChild(label);
}

// Function to hide line number
function hideLineNumber(event) {
    const label = event.target.querySelector(".line-number-label");
    if (label) label.remove();
}

// ---------- Input: find the test case of each line ----------

// Returns the element holding the input lines (each tagged with data-cfl-test),
// or null if the test cases can't be worked out.
function prepareInput(inputPre) {
    const taggedLines = Array.from(inputPre.querySelectorAll("[class*='test-example-line-']"));

    if (taggedLines.length) {
        // Newer problems: Codeforces already tagged the lines
        const groups = [];
        taggedLines.forEach(line => {
            const test = getTestIndex(line);
            if (test === null) return;
            line.dataset.cflTest = test;
            if (!groups.length || groups[groups.length - 1].test !== test) groups.push({ test, lines: [] });
            groups[groups.length - 1].lines.push(line);
        });
        // The first line usually holds t and may be tagged as its own group: untag it
        if (groups.length > 1) {
            const first = groups[0];
            if (first.lines.length === 1 && Number(first.lines[0].textContent.trim()) === groups.length - 1) {
                delete first.lines[0].dataset.cflTest;
            }
        }
        return inputPre;
    }

    // Older problems: plain text. Expect "t" on the first line, then the tests
    // with the same number of lines each.
    const lines = plainLines(inputPre);
    const first = (lines[0] || "").trim();
    if (!/^\d+$/.test(first)) return null;
    const t = Number(first);
    const rest = lines.length - 1;
    if (t < 1 || rest < t || rest % t !== 0) {
        console.info(`[CF-Line-Counter] Can't split ${rest} input lines into ${t} tests`);
        return null;
    }
    const perTest = rest / t;
    const { wrapper } = buildWrapper(inputPre, lines.map((text, i) => ({
        text,
        test: i === 0 ? null : String(Math.floor((i - 1) / perTest) + 1)
    })));
    return wrapper;
}

// Give the output lines the test case they belong to: the non-empty output lines
// must split evenly across the tests, each test getting the same number of lines.
function assignTestsToOutput(outputWrapper, inputContainer) {
    const tests = [];
    inputContainer.querySelectorAll("[data-cfl-test]").forEach(line => {
        if (!tests.includes(line.dataset.cflTest)) tests.push(line.dataset.cflTest);
    });

    const contentLines = Array.from(outputWrapper.querySelectorAll(".line-numbered"))
        .filter(line => line.textContent.trim() !== "");
    if (!tests.length || !contentLines.length || contentLines.length % tests.length !== 0) {
        console.info(`[CF-Line-Counter] Can't match ${contentLines.length} output lines to ${tests.length} tests`);
        return false;
    }

    const perTest = contentLines.length / tests.length;
    contentLines.forEach((line, i) => {
        line.dataset.cflTest = tests[Math.floor(i / perTest)];
    });
    return true;
}

// ---------- Highlighting ----------

function paint(container, test, color) {
    container.querySelectorAll(`[data-cfl-test="${test}"]`).forEach(line => {
        if (!("cflPrevBg" in line.dataset)) line.dataset.cflPrevBg = line.style.backgroundColor;
        line.style.backgroundColor = color;
    });
}

function unpaint(container) {
    container.querySelectorAll("[data-cfl-prev-bg]").forEach(line => {
        line.style.backgroundColor = line.dataset.cflPrevBg;
        delete line.dataset.cflPrevBg;
    });
}

// Call onChange(test) whenever the hovered test case changes (null when the mouse leaves)
function onTestHover(container, onChange) {
    let currentTest = null;
    container.addEventListener("mouseover", (event) => {
        const line = event.target.closest("[data-cfl-test]");
        const test = line && container.contains(line) ? line.dataset.cflTest : null;
        if (test === currentTest) return;
        currentTest = test;
        onChange(test, line);
    });
    container.addEventListener("mouseleave", () => {
        currentTest = null;
        onChange(null, null);
    });
}

function linkInputAndOutput(inputContainer, outputWrapper) {
    // Hovering input: paint the matching output lines with the input line's color.
    // If Codeforces gives the input no color of its own, use the hover color on both.
    onTestHover(inputContainer, (test, line) => {
        unpaint(outputWrapper);
        unpaint(inputContainer);
        if (test === null) return;
        // Wait a tick so Codeforces' own hover highlight is applied before reading the color
        setTimeout(() => {
            if (line.dataset.cflTest !== test || !line.matches(":hover")) return;
            let color = window.getComputedStyle(line).backgroundColor;
            if (color === TRANSPARENT) {
                color = HOVER_COLOR;
                paint(inputContainer, test, color);
            }
            paint(outputWrapper, test, color);
        }, 0);
    });

    // Hovering output: paint the matching input lines with the hover color
    onTestHover(outputWrapper, (test) => {
        unpaint(inputContainer);
        if (test !== null) paint(inputContainer, test, HOVER_COLOR);
    });
}

// ---------- Setup ----------

document.querySelectorAll(".output pre").forEach(outputPre => {
    const outputWrapper = setupOutput(outputPre);

    // Pair this output with the input in the same sample block
    const sample = outputPre.closest(".sample-test");
    if (!sample) return;
    const outputs = Array.from(sample.querySelectorAll(".output pre"));
    const inputPre = sample.querySelectorAll(".input pre")[outputs.indexOf(outputPre)];
    if (!inputPre) return;

    const inputContainer = prepareInput(inputPre);
    if (inputContainer && assignTestsToOutput(outputWrapper, inputContainer)) {
        linkInputAndOutput(inputContainer, outputWrapper);
    }
});
