import { PDFDocument } from "pdf-lib";

// Returns the number of pages, or undefined if the PDF can't be read.
export async function countPages(file: File) {
  try {
    const pdf = await PDFDocument.load(await file.arrayBuffer());
    return pdf.getPageCount();
  } catch {
    return undefined; // Damaged or locked with a password.
  }
}