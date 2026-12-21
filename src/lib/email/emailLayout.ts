import { SITE_NAME, SITE_URL } from "@/lib/seo/config";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Посилання з тексту робимо клікабельними, решту екрануємо
function lineToHtml(line: string): string {
  return escapeHtml(line).replace(
    /https:\/\/[^\s<]+/g,
    (url) => `<a href="${url}" style="color:#00583c">${url}</a>`,
  );
}

/** Простий лист: заголовок, абзаци з тексту і підпис магазину */
export function buildEmail(title: string, lines: string[]) {
  const paragraphs = lines
    .filter(Boolean)
    .map(
      (line) =>
        `<p style="margin:0 0 12px">${lineToHtml(line).replace(/\n/g, "<br>")}</p>`,
    )
    .join("");

  const html = `<!DOCTYPE html>
<html lang="uk">
<body style="margin:0;padding:24px;background-color:#f6f1e7;font-family:Arial,sans-serif;color:#1f2a24">
  <div style="max-width:560px;margin:0 auto;padding:24px;background-color:#ffffff">
    <h1 style="margin:0 0 16px;font-size:20px;color:#00583c">${escapeHtml(title)}</h1>
    ${paragraphs}
    <p style="margin:24px 0 0;font-size:13px;color:#6b6b6b">
      «${escapeHtml(SITE_NAME)}» · <a href="${SITE_URL}" style="color:#6b6b6b">${SITE_URL.replace("https://", "")}</a>
    </p>
  </div>
</body>
</html>`;

  const text = [title, "", ...lines.filter(Boolean), "", `«${SITE_NAME}» · ${SITE_URL}`].join(
    "\n",
  );

  return { html, text };
}
