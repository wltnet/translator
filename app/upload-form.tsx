"use client"; // This component reacts to clicks, so it must also run in the browser.

import { useRef, useState, type SubmitEvent } from "react";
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
  const [passwordError, setPasswordError] = useState<string>();
  const [status, setStatus] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [result, setResult] = useState<{ language: string; markdown: string }>();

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

    setIsSending(true);
    setResult(undefined);
    setStatus("Translating. This can take a minute.");

    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: { "x-app-password": encodeURIComponent(password) },
        body,
      });
      const data = await response.json();
      if (response.ok) {
        setResult(data);
        setStatus("Translation finished.");
      } else if (response.status === 401) {
        setStatus("");
        setPasswordError(data.error);
        passwordInput.current?.focus();
      } else {
        setStatus(`Error: ${data.error}`);
      }
    } catch {
      setStatus("Error: Could not get a reply from the server. Try again.");
    } finally {
      setIsSending(false); // Runs after success and after failure.
    }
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
      
      {result && (
        <div lang={result.language} style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
          {result.markdown}
        </div>
      )}

    </form>
  );
}
