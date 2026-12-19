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

function buildWrapper(field, lines) {
    const computedStyle = window.getComputedStyle(field);
    const wrapper = document.createElement("div");
    wrapper.className = "line-numbers-wrapper";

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

function addLineHighlight(lineElements) {
    lineElements.forEach(lineElement => {
        lineElement.addEventListener("mouseenter", () => {
            lineElement.style.backgroundColor = HOVER_COLOR;
        });
        lineElement.addEventListener("mouseleave", () => {
            lineElement.style.backgroundColor = lineElement.dataset.baseBg;
        });
    });
}

function setupOutput(field) {
    const lines = plainLines(field).map(text => ({ text }));
    const { wrapper, lineElements } = buildWrapper(field, lines);
    addLineHighlight(lineElements);
    return wrapper;
}

function prepareInput(inputPre) {
    const taggedLines = Array.from(inputPre.querySelectorAll("[class*='test-example-line-']"));

    if (taggedLines.length) {
        const groups = [];
        taggedLines.forEach(line => {
            const test = getTestIndex(line);
            if (test === null) return;
            line.dataset.cflTest = test;
            if (!groups.length || groups[groups.length - 1].test !== test) groups.push({ test, lines: [] });
            groups[groups.length - 1].lines.push(line);
        });
        if (groups.length > 1) {
            const first = groups[0];
            if (first.lines.length === 1 && Number(first.lines[0].textContent.trim()) === groups.length - 1) {
                delete first.lines[0].dataset.cflTest;
            }
        }
        return { container: inputPre, lines: taggedLines, tagged: true, hasTests: groups.length > 0 };
    }

    const lines = plainLines(inputPre);
    const perTest = testSplit(lines);
    const { wrapper, lineElements } = buildWrapper(inputPre, lines.map((text, i) => ({
        text,
        test: perTest && i > 0 ? String(Math.floor((i - 1) / perTest) + 1) : null
    })));
    return { container: wrapper, lines: lineElements, tagged: false, hasTests: perTest !== null };
}

function testSplit(lines) {
    const first = (lines[0] || "").trim();
    if (!/^\d+$/.test(first)) return null;
    const t = Number(first);
    const rest = lines.length - 1;
    if (t < 1 || rest < t || rest % t !== 0) {
        console.info(`[CF-Line-Counter] Can't split ${rest} input lines into ${t} tests`);
        return null;
    }
    return rest / t;
}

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
    onTestHover(inputContainer, (test, line) => {
        unpaint(outputWrapper);
        unpaint(inputContainer);
        if (test === null) return;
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

    onTestHover(outputWrapper, (test) => {
        unpaint(inputContainer);
        if (test !== null) paint(inputContainer, test, HOVER_COLOR);
    });
}

document.querySelectorAll(".output pre").forEach(outputPre => {
    const outputWrapper = setupOutput(outputPre);

    const sample = outputPre.closest(".sample-test");
    if (!sample) return;
    const outputs = Array.from(sample.querySelectorAll(".output pre"));
    const inputPre = sample.querySelectorAll(".input pre")[outputs.indexOf(outputPre)];
    if (!inputPre) return;

    const input = prepareInput(inputPre);
    const linked = input.hasTests && assignTestsToOutput(outputWrapper, input.container);
    if (linked) linkInputAndOutput(input.container, outputWrapper);

    if (!input.tagged && !linked) addLineHighlight(input.lines);
});
