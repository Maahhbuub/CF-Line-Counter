# CF Output Line Counter

A Chrome extension that makes Codeforces sample tests easier to read. It numbers the lines of sample output as you hover over them, and links each test case in the sample input to its lines in the sample output.

## Features

- **Line numbers on hover.** Hover over a line in a sample output and its line number appears to the left, so you can find "line 37" in a long output without counting.
- **Input and output linked by test case.** In multi-test samples (where the first input line is `t`), hovering a test case in the input highlights its answer in the output, and hovering an output line highlights the input it came from.
- **Copy still works.** The extension hides the original `<pre>` block and shows its own copy in the same place. Codeforces' Copy button still copies the original text.

### How test cases are matched

- **Newer problems:** Codeforces marks each input line with its test case, and the extension uses those marks.
- **Older problems:** the input is plain text. The extension reads `t` from the first line and splits the remaining lines evenly into `t` tests.
- **Output:** the non-empty output lines must split evenly across the tests, the same number of lines for each.

If a sample doesn't fit these rules (for example, tests have different lengths in an old-style problem), the input and output are not linked, but line numbers on hover still work. A note is logged to the browser console with the prefix `[CF-Line-Counter]`.

## Installation

The extension is not on the Chrome Web Store. To load it from source:

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome (or `edge://extensions` in Edge).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and choose the folder that holds `manifest.json`.

## Usage

1. Open any problem on [codeforces.com](https://codeforces.com).
2. Hover over the lines of a sample output to see their line numbers.
3. In a multi-test sample, hover over a test case in the input or output to see the matching lines on the other side.

Click the extension's toolbar icon for a short welcome page.

## Privacy

The extension runs only on `codeforces.com` pages. It does not collect, store or send any data.

## Files

| File | Purpose |
| --- | --- |
| `manifest.json` | Extension manifest (Manifest V3) |
| `content.js` | Adds line numbers and links input and output test cases |
| `style.css` | Styles for the line-number labels |
| `onboarding.html` | Popup shown from the toolbar icon |
| `background.js` | Service worker (currently empty) |
| `icon.png` | Extension icon |
