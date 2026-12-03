import { marked } from "marked";
import { chromium } from "playwright-core";
import sanitizeHtml from "sanitize-html";

const CSS = `
  body { font-family: "Helvetica Neue", Arial, "Noto Sans", sans-serif; font-size: 11pt; line-height: 1.5; }
  :lang(zh-Hant) { font-family: "PingFang TC", "Noto Sans CJK TC", sans-serif; }
  :lang(zh-Hans) { font-family: "PingFang SC", "Noto Sans CJK SC", sans-serif; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border: 1px solid #999; padding: 4pt 6pt; text-align: left; }
`;

// Only import this file from server code: it starts a browser.
export async function markdownToPdf(markdown: string, language: string) {
  // The text came from an AI, so remove anything risky, such as scripts.
  const content = sanitizeHtml(await marked.parse(markdown));
  const html = `<!doctype html><html lang="${language}"><head><meta charset="utf-8"><title>Translation</title><style>${CSS}</style></head><body>${content}</body></html>`;

  // Use your installed Chrome, unless CHROMIUM_PATH points to another browser.
  const executablePath = process.env.CHROMIUM_PATH;
  const browser = await chromium.launch(
    executablePath ? { executablePath } : { channel: "chrome" },
  );

  try {
    // A second layer of safety: no JavaScript and no network.
    const context = await browser.newContext({ javaScriptEnabled: false, offline: true });
    const page = await context.newPage();
    await page.route("**/*", (route) => route.abort());
    await page.setContent(html);

    return await page.pdf({
      format: "A4",
      margin: { top: "20mm", bottom: "20mm", left: "18mm", right: "18mm" },
      tagged: true, // Keeps headings and tables readable for screen readers.
    });
  } finally {
    await browser.close(); // Always close it, even after an error.
  }
}
