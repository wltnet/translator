"use client"; // This component reacts to clicks, so it must also run in the browser.

import { useRef, useState, type FormEvent } from "react";
import { LANGUAGES, MAX_FILE_MB } from "@/lib/config";

// Returns an error message, or undefined if the file is fine.
// This is only for quick feedback: the server must check the file again.
function checkFile(file: File | undefined) {
  if (!file) return "Choose a PDF file.";
  if (!file.name.toLowerCase().endsWith(".pdf")) {
    return "This file is not a PDF. Choose a file ending in .pdf.";
  }
  if (file.size > MAX_FILE_MB * 1024 * 1024) {
    return `This file is too large. Choose a PDF of ${MAX_FILE_MB} MB or less.`;
  }
}

export default function UploadForm() {
  const [selected, setSelected] = useState<string[]>([]);
  const [fileError, setFileError] = useState<string>();
  const [languageError, setLanguageError] = useState<string>();
  const [status, setStatus] = useState("");

  // Refs give us the real HTML elements, to read the file and to move focus.
  const fileInput = useRef<HTMLInputElement>(null);
  const firstCheckbox = useRef<HTMLInputElement>(null);

  function toggleLanguage(code: string, checked: boolean) {
    setSelected((old) =>
      checked ? [...old, code] : old.filter((item) => item !== code),
    );
    setLanguageError(undefined);
    setStatus("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); // Stop the browser from reloading the page.

    const file = fileInput.current?.files?.[0];
    const newFileError = checkFile(file);
    const newLanguageError =
      selected.length === 0 ? "Tick at least one language." : undefined;

    setFileError(newFileError);
    setLanguageError(newLanguageError);
    setStatus("");

    // Move focus to the first problem, so keyboard and screen reader users find it.
    if (newFileError) return fileInput.current?.focus();
    if (newLanguageError) return firstCheckbox.current?.focus();

    // TODO: send the file to the server. For now, only show what was chosen.
    const names = LANGUAGES.filter(({ code }) => selected.includes(code))
      .map(({ name }) => name)
      .join(", ");
    setStatus(
      `Form OK: ${file?.name} into ${names}. Nothing was uploaded, because translation is not built yet.`,
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label htmlFor="file" className="field-title">
          PDF file
        </label>
        <p id="file-hint" className="hint">
          Up to {MAX_FILE_MB} MB.
        </p>
        <input
          ref={fileInput}
          id="file"
          name="file"
          type="file"
          accept=".pdf,application/pdf"
          required
          aria-describedby={fileError ? "file-hint file-error" : "file-hint"}
          aria-invalid={Boolean(fileError)}
          onChange={() => {
            setFileError(undefined);
            setStatus("");
          }}
        />
        {fileError && (
          <p id="file-error" className="error">
            Error: {fileError}
          </p>
        )}
      </div>

      <fieldset
        className="field"
        aria-describedby={languageError ? "language-error" : undefined}
      >
        <legend className="field-title">Translate into</legend>
        <div className="languages">
          {LANGUAGES.map(({ code, name, nativeName }, index) => (
            <label key={code} className="language">
              <input
                ref={index === 0 ? firstCheckbox : undefined}
                type="checkbox"
                name="languages"
                value={code}
                checked={selected.includes(code)}
                aria-describedby={languageError ? "language-error" : undefined}
                aria-invalid={Boolean(languageError)}
                onChange={(event) => toggleLanguage(code, event.target.checked)}
              />
              <span>
                {name}
                {nativeName !== name && (
                  <>
                    {" "}
                    <span lang={code} className="hint">
                      {nativeName}
                    </span>
                  </>
                )}
              </span>
            </label>
          ))}
        </div>
        {languageError && (
          <p id="language-error" className="error">
            Error: {languageError}
          </p>
        )}
      </fieldset>

      <button type="submit">Upload and translate</button>

      {/* Always on the page, so screen readers announce it when the text changes. */}
      <p role="status" className="status">
        {status}
      </p>
    </form>
  );
}
