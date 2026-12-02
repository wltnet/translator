import UploadForm from "./upload-form";

// The home page, served at "/".
export default function Home() {
  return (
    <main>
      <h1>PDF Translator</h1>
      <p>Choose a PDF and the languages you want it translated into.</p>
      <p className="notice">
        <strong>Do not upload confidential documents.</strong> Files are
        translated with Google Gemini’s free tier, and Google may use the
        content to improve its products.
      </p>
      <UploadForm />
    </main>
  );
}
