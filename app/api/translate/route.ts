import { LANGUAGES, MAX_FILE_MB, MAX_PAGES } from "@/lib/config";
import { translatePdf } from "@/lib/gemini";
import { isCorrectPassword } from "@/lib/password";
import { markdownToPdf } from "@/lib/pdf";
import { countPages } from "@/lib/page-count";
import { isLockedOut, recordFailure } from "@/lib/rate-limit";

// Runs only on the server. Handles POST requests to /api/translate.
export async function POST(request: Request) {
  // Check these first, before reading the upload.
  if (isLockedOut()) {
    return Response.json(
      { error: "Too many wrong passwords. Wait 15 minutes and try again." },
      { status: 429 },
    );
  }

  if (!isCorrectPassword(request.headers.get("x-app-password"))) {
    recordFailure();
    return Response.json(
      { error: "Wrong password. Check it and try again." },
      { status: 401 },
    );
  }

  const form = await request.formData();
  const file = form.get("file");
  const languages = form.getAll("languages");

  if (!(file instanceof File)) {
    return Response.json({ error: "Choose a PDF file." }, { status: 400 });
  }

  if (file.size > MAX_FILE_MB * 1024 * 1024) {
    return Response.json(
      { error: `This file is too large. Choose a PDF of ${MAX_FILE_MB} MB or less.` },
      { status: 413 },
    );
  }

  // Read only the first 5 bytes. A PDF starts with "%PDF-".
  const start = await file.slice(0, 5).text();
  if (start !== "%PDF-") {
    return Response.json(
      { error: "This file is not a PDF. Choose a PDF file." },
      { status: 415 },
    );
  }

  const pages = await countPages(file);
if (pages === undefined) {
  return Response.json(
    { error: "This PDF can't be read. It may be damaged or locked. Choose another PDF." },
    { status: 422 },
  );
}
if (pages > MAX_PAGES) {
  return Response.json(
    { error: `This PDF has ${pages} pages. Choose one with ${MAX_PAGES} pages or fewer.` },
    { status: 413 },
  );
}

    // For now, translate into the first chosen language only.
  const language = LANGUAGES.find(({ code }) => code === languages[0]);
  if (!language) {
    return Response.json({ error: "Choose a language from the list." }, { status: 400 });
  }

  try {
    const markdown = await translatePdf(file, language.name);
    //return Response.json({ language: language.code, markdown });
    const pdf = await markdownToPdf(markdown, language.code);

    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Cache-Control": "no-store", // Don't keep a copy of the translation.
      },
    });
  } catch (error) {
    // Details go to the server terminal, not to the user.
    console.error("Translation failed:", error instanceof Error ? error.message : "unknown error");
    return Response.json({ error: "Translation failed. Try again later." }, { status: 502 });
  }
}