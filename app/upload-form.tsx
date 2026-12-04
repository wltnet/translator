"use client"; // This component reacts to clicks, so it must also run in the browser.

import { useRef, useState, type SubmitEvent } from "react";
import { LANGUAGES, MAX_FILE_MB, MAX_PAGES } from "@/lib/config";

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
  const [passwordError, setPasswordError] = useState<string>();
  const [status, setStatus] = useState("");
  const [isSending, setIsSending] = useState(false);
    const [results, setResults] = useState<{ name: string; url: string; fileName: string }[]>([]);

  // Refs give us the real HTML elements, to read the file and to move focus.
  const fileInput = useRef<HTMLInputElement>(null);
  const firstCheckbox = useRef<HTMLInputElement>(null);
  const passwordInput = useRef<HTMLInputElement>(null);

  function toggleLanguage(code: string, checked: boolean) {
    setSelected((old) =>
      checked ? [...old, code] : old.filter((item) => item !== code),
    );
    setLanguageError(undefined);
    setStatus("");
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault(); // Stop the browser from reloading the page.
    if (isSending) return; // Ignore a second click while waiting.

    const file = fileInput.current?.files?.[0];
    const newFileError = checkFile(file);
    const newLanguageError =
      selected.length === 0 ? "Tick at least one language." : undefined;

    setFileError(newFileError);
    setLanguageError(newLanguageError);

    const password = passwordInput.current?.value ?? "";
    const newPasswordError = password ? undefined : "Enter the password.";
    setPasswordError(newPasswordError);
    setStatus("");

    // Move focus to the first problem, so keyboard and screen reader users find it.
    if (newFileError) return fileInput.current?.focus();
    if (newLanguageError) return firstCheckbox.current?.focus();
    if (newPasswordError) return passwordInput.current?.focus();

    // Collects every input that has a `name`: here, "file" and "languages".
    const body = new FormData(event.currentTarget);

    const chosen = LANGUAGES.filter(({ code }) => selected.includes(code));
    const failed: string[] = [];

    setIsSending(true);
    results.forEach(({ url }) => URL.revokeObjectURL(url)); // Free the old PDFs' memory.
    setResults([]);

    // One request per language, one at a time, so a failure only affects that language.
    for (const [index, { code, name }] of chosen.entries()) {
      setStatus(
        `Translating into ${name} (${index + 1} of ${chosen.length}). This can take a minute.`,
      );
      body.set("languages", code); // Replace all ticked languages with just this one.

      try {
        const response = await fetch("/api/translate", {
          method: "POST",
          headers: { "x-app-password": encodeURIComponent(password) },
          body,
        });
        
        if (response.ok) {
          // Keep the PDF in the browser's memory and make a temporary link to it.
          const url = URL.createObjectURL(await response.blob());
          const fileName = `${file?.name.replace(/\.pdf$/i, "")}-${code}.pdf`;
          setResults((old) => [...old, { name, url, fileName }]);
          continue; // Go to the next language.
        }

        const data = await response.json(); // Errors still arrive as JSON.

        if (response.status === 401 || response.status === 429) {
          // A wrong password or a lockout fails for every language, so stop here.
          setStatus("");
          setPasswordError(data.error);
          passwordInput.current?.focus();
          setIsSending(false);
          return;
        }

        failed.push(`${name}: ${data.error}`);
      } catch {
        failed.push(`${name}: Could not get a reply from the server. Try again.`);
      }
    }

    setIsSending(false);
    setStatus(failed.length ? `Error: ${failed.join(" ")}` : "All translations finished.");
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label htmlFor="file" className="field-title">
          PDF file
        </label>
        <p id="file-hint" className="hint">
          Up to {MAX_FILE_MB} MB and {MAX_PAGES} pages.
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

      <div className="field">
        <label htmlFor="password" className="field-title">
          Password
        </label>
        <input
          ref={passwordInput}
          id="password"
          type="password"
          autoComplete="current-password"
          required
          aria-describedby={passwordError ? "password-error" : undefined}
          aria-invalid={Boolean(passwordError)}
          onChange={() => {
            setPasswordError(undefined);
            setStatus("");
          }}
        />
        {passwordError && (
          <p id="password-error" className="error">
            Error: {passwordError}
          </p>
        )}
      </div>

      <button type="submit">Upload and translate</button>

      {/* Always on the page, so screen readers announce it when the text changes. */}
      <p role="status" className="status">
        {status}
      </p>

      {results.map(({ name, url, fileName }) => (
        <a key={url} href={url} download={fileName} className="download">
          Download {name} PDF
        </a>
      ))}
    </form>
  );
}
