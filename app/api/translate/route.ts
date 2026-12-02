import { MAX_FILE_MB } from "@/lib/config";

// Runs only on the server. Handles POST requests to /api/translate.
export async function POST(request: Request) {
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

  return Response.json({ name: file.name, size: file.size, languages });
}