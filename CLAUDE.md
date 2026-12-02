# PDF Translator (demo)

A small web app: upload a PDF, tick one or more target languages, enter the access password, and download one translated file per language.

Status: step 2 done (upload form with file picker and language checkboxes, not connected to a server). Next: the password field and the server route. The user is learning, so work in small steps.

## Stack

- Next.js (App Router) with TypeScript in strict mode
- Google Gemini API, free tier, called only from the server
- Docker for deployment, using Next.js `output: "standalone"`
- No database and no user accounts

## Flow

1. The user selects a PDF, ticks languages and enters the password.
2. The server checks the password before doing any other work, then validates the file.
3. For each language, the server sends the PDF to Gemini, which returns the translation as Markdown.
4. The server renders the Markdown to a PDF with headless Chromium.
5. The user downloads each file. One language failing must not lose the others.

## Scope

- Languages to start: Danish, English, Chinese (Traditional), Chinese (Simplified), German. Keep them in one config list so adding one is a one-line change.
- Proposed limits: 5 MB and 10 pages per PDF. Keep them configurable.
- Keep headings, paragraphs, lists and tables. Matching the original page layout exactly is out of scope.

## Environment variables

- `GEMINI_API_KEY`: Google AI Studio key
- `GEMINI_MODEL`: model name. Check Google's current docs for free-tier models; do not hardcode it.
- `APP_PASSWORD`: shared access password

Provide `.env.example`. Never commit `.env` or copy it into the Docker image.

## Rules

- Secrets stay on the server: never use a `NEXT_PUBLIC_` prefix for them.
- Compare the password on the server in constant time, and rate-limit failed attempts.
- Check file type, size and page count on the server, not only in the browser.
- Treat PDF text and model output as untrusted: sanitize the HTML, and disable JavaScript and network access when rendering.
- Process languages one at a time, and retry with backoff on 429 responses, because free-tier limits are low.
- Do not store uploads or translations after the request, and do not log their contents.
- The Docker image needs Chromium and Noto CJK fonts, or Chinese text renders as empty boxes.
- Show a notice telling users not to upload confidential documents, because Google may use free-tier content to improve its products.

## Responsive design

Build mobile first:

- Write the base CSS for a 320 px wide screen, then add `min-width` media queries for larger ones. Avoid `max-width` queries.
- Use a single-column layout by default. Add columns only where the extra width helps.
- Use relative units (`rem`, `%`) and avoid fixed widths.
- Make main touch targets, including checkbox rows, about 44 px tall.
- Keep input text at 16 px or larger, or iOS Safari zooms in on focus.
- Do not rely on hover or drag and drop. The file picker must always work by tap.
- Never disable pinch zoom.

Check each UI change at 320 px, 768 px and 1280 px wide.

## Accessibility

The frontend must meet WCAG 2.2 level AA (the W3C WAI standard). For this app that means:

- Use native HTML elements (`<button>`, `<input>`, `<fieldset>`) before custom ones or ARIA.
- Give every input a visible `<label>`. Group the language checkboxes in a `<fieldset>` with a `<legend>`.
- Everything works with the keyboard alone, in a logical order, with a clearly visible focus indicator.
- Contrast is at least 4.5:1 for text, and 3:1 for large text, input borders and focus indicators.
- Never use color alone to convey meaning.
- Show errors as text that says what is wrong and how to fix it, linked to the field with `aria-describedby` and `aria-invalid`.
- Announce progress, success and failure to screen readers with `role="status"` or `role="alert"`.
- Click targets are at least 24 by 24 CSS pixels.
- The page works at 200% zoom and at 320 px wide without horizontal scrolling.
- Allow pasting and password managers in the password field.
- Set `lang` on the page and on any text shown in another language, such as `lang="zh-Hant"`.
- Respect `prefers-reduced-motion` for any animation.

Check each UI change with the keyboard and an automated tool such as axe. Automated tools miss many problems, so passing one is not proof of compliance.
