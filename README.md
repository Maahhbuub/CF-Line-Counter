# CF Output Line Counter

A Chrome extension that makes Codeforces sample tests easier to read. When you hover over a sample, it highlights the line you're on and links each test case in the sample input to its lines in the sample output.

## Features

- **Input and output linked by test case.** In multi-test samples (where the first input line is `t`), hovering a test case in the input highlights its answer in the output, and hovering an output line highlights the input it came from.
- **Line highlight.** The output line under your mouse is highlighted, so you can keep your place. Input lines are highlighted too when a sample can't be split into test cases.
- **Copy still works.** For plain-text samples, the extension hides the original `<pre>` block and shows its own copy in the same place. Codeforces' Copy button still copies the original text.

### How test cases are matched

- **Newer problems:** Codeforces marks each input line with its test case, and the extension uses those marks.
- **Older problems:** the input is plain text. The extension reads `t` from the first line and splits the remaining lines evenly into `t` tests.
- **Output:** the non-empty output lines must split evenly across the tests, the same number of lines for each.

If a sample doesn't fit these rules (for example, tests have different lengths in an old-style problem), the input and output are not linked, but the line highlight still works. A note is logged to the browser console with the prefix `[CF-Line-Counter]`.

## Installation

The extension is not on the Chrome Web Store. To load it from source:

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome (or `edge://extensions` in Edge).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and choose the folder that holds `manifest.json`.

## Usage

1. Open any problem on [codeforces.com](https://codeforces.com).
2. In a multi-test sample, hover over a test case in the input or output to see the matching lines on the other side.

Click the extension's toolbar icon for a short welcome page.

## Privacy

The extension runs only on `codeforces.com` pages. It does not collect, store or send any data.

## Files

| File | Purpose |
| --- | --- |
| `manifest.json` | Extension manifest (Manifest V3) |
| `content.js` | Links input and output test cases and adds the line highlight |
| `onboarding.html` | Popup shown from the toolbar icon |
| `background.js` | Service worker (currently empty) |
| `icon.png` | Extension icon |
