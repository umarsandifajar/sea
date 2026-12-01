import { FileCategory } from "@/types/storage";

const VIDEO_EXTS = new Set([
  "mp4",
  "mkv",
  "mov",
  "avi",
  "webm",
  "flv",
  "wmv",
  "m4v",
  "3gp",
]);

const PHOTO_EXTS = new Set([
  "jpg",
  "jpeg",
  "png",
  "webp",
  "gif",
  "heic",
  "heif",
  "svg",
  "raw",
  "cr2",
  "nef",
  "arw",
  "bmp",
  "tiff",
]);

const DOC_EXTS = new Set([
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
  "txt",
  "md",
  "csv",
  "rtf",
  "odt",
  "ods",
  "odp",
  "pages",
  "numbers",
  "key",
]);

const APP_EXTS = new Set([
  "dmg",
  "pkg",
  "exe",
  "msi",
  "apk",
  "ipa",
  "deb",
  "rpm",
  "appimage",
  "bat",
  "sh",
]);

const GOOGLE_DOC_MIMES = new Set([
  "application/vnd.google-apps.document",
  "application/vnd.google-apps.spreadsheet",
  "application/vnd.google-apps.presentation",
  "application/vnd.google-apps.form",
]);

export function extractExtension(filename: string): string {
  const idx = filename.lastIndexOf(".");
  if (idx <= 0 || idx === filename.length - 1) return "";
  return filename.slice(idx + 1).toLowerCase();
}

export function categorizeFile(filename: string, mimeType = ""): FileCategory {
  const ext = extractExtension(filename);
  const mime = mimeType.toLowerCase();

  if (mime.startsWith("video/") || VIDEO_EXTS.has(ext)) return "video";
  if (mime.startsWith("image/") || PHOTO_EXTS.has(ext)) return "photo";
  if (
    mime === "application/pdf" ||
    GOOGLE_DOC_MIMES.has(mime) ||
    mime.includes("wordprocessingml") ||
    mime.includes("spreadsheetml") ||
    mime.includes("presentationml") ||
    mime.startsWith("text/") ||
    DOC_EXTS.has(ext)
  ) {
    return "doc";
  }
  if (
    APP_EXTS.has(ext) ||
    mime.includes("apple-diskimage") ||
    mime.includes("msdownload") ||
    mime.includes("android.package-archive")
  ) {
    return "app";
  }

  return "other";
}
