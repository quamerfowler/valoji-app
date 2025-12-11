/**
 * Markdown to HTML Converter
 *
 * A lightweight markdown-to-HTML converter that handles:
 * - Headings (# and ##)
 * - Bold (**text**)
 * - Italic (_text_)
 * - Underline (<u>text</u>)
 * - Bullet lists (- item)
 * - Numbered lists (1. item)
 * - Blockquotes (> text)
 * - Links ([text](url))
 * - Paragraphs
 */

/**
 * Escape HTML special characters to prevent XSS
 */
function escapeHtml(text: string): string {
  const htmlEntities: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };
  return text.replace(/[&<>"']/g, (char) => htmlEntities[char] || char);
}

/**
 * Process inline formatting (bold, italic, underline, links)
 */
function processInlineFormatting(line: string): string {
  let result = line;

  // Bold: **text**
  result = result.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");

  // Italic: _text_
  result = result.replace(/(?<![a-zA-Z0-9])_([^_]+)_(?![a-zA-Z0-9])/g, "<em>$1</em>");

  // Underline: <u>text</u> (already HTML, but we need to preserve it)
  // Since we escaped HTML earlier, we need to restore underline tags
  result = result.replace(/&lt;u&gt;/g, "<u>");
  result = result.replace(/&lt;\/u&gt;/g, "</u>");

  // Links: [text](url)
  result = result.replace(
    /\[([^\]]+)\]\(([^)]+)\)/g,
    '<a href="$2" style="color: #6D4AFF; text-decoration: underline;">$1</a>'
  );

  return result;
}

/**
 * Convert markdown-style text to HTML
 */
export function markdownToHtml(markdown: string, heroImageUrl?: string): string {
  const lines = markdown.split("\n");
  const htmlLines: string[] = [];
  let inList = false;
  let listType: "ul" | "ol" | null = null;
  let inBlockquote = false;

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];

    // Escape HTML first (except for our special markdown syntax)
    const escapedLine = escapeHtml(line);
    line = escapedLine;

    // Check for heading H1
    if (line.startsWith("# ")) {
      if (inList) {
        htmlLines.push(listType === "ul" ? "</ul>" : "</ol>");
        inList = false;
        listType = null;
      }
      if (inBlockquote) {
        htmlLines.push("</blockquote>");
        inBlockquote = false;
      }
      const content = processInlineFormatting(line.substring(2));
      htmlLines.push(`<h1>${content}</h1>`);
      continue;
    }

    // Check for heading H2
    if (line.startsWith("## ")) {
      if (inList) {
        htmlLines.push(listType === "ul" ? "</ul>" : "</ol>");
        inList = false;
        listType = null;
      }
      if (inBlockquote) {
        htmlLines.push("</blockquote>");
        inBlockquote = false;
      }
      const content = processInlineFormatting(line.substring(3));
      htmlLines.push(`<h2>${content}</h2>`);
      continue;
    }

    // Check for bullet list
    if (line.startsWith("- ")) {
      if (inBlockquote) {
        htmlLines.push("</blockquote>");
        inBlockquote = false;
      }
      if (!inList || listType !== "ul") {
        if (inList) {
          htmlLines.push(listType === "ul" ? "</ul>" : "</ol>");
        }
        htmlLines.push("<ul>");
        inList = true;
        listType = "ul";
      }
      const content = processInlineFormatting(line.substring(2));
      htmlLines.push(`<li>${content}</li>`);
      continue;
    }

    // Check for numbered list
    const numberedMatch = line.match(/^(\d+)\.\s+(.*)$/);
    if (numberedMatch) {
      if (inBlockquote) {
        htmlLines.push("</blockquote>");
        inBlockquote = false;
      }
      if (!inList || listType !== "ol") {
        if (inList) {
          htmlLines.push(listType === "ul" ? "</ul>" : "</ol>");
        }
        htmlLines.push("<ol>");
        inList = true;
        listType = "ol";
      }
      const content = processInlineFormatting(numberedMatch[2]);
      htmlLines.push(`<li>${content}</li>`);
      continue;
    }

    // Check for blockquote
    if (line.startsWith("&gt; ") || line.startsWith("> ")) {
      if (inList) {
        htmlLines.push(listType === "ul" ? "</ul>" : "</ol>");
        inList = false;
        listType = null;
      }
      const quoteContent = line.startsWith("&gt; ")
        ? line.substring(5)
        : line.substring(2);
      if (!inBlockquote) {
        htmlLines.push("<blockquote>");
        inBlockquote = true;
      }
      const content = processInlineFormatting(quoteContent);
      htmlLines.push(`<p>${content}</p>`);
      continue;
    }

    // Close any open list or blockquote for regular paragraphs
    if (inList) {
      htmlLines.push(listType === "ul" ? "</ul>" : "</ol>");
      inList = false;
      listType = null;
    }
    if (inBlockquote) {
      htmlLines.push("</blockquote>");
      inBlockquote = false;
    }

    // Empty line
    if (line.trim() === "") {
      htmlLines.push("<br>");
      continue;
    }

    // Regular paragraph
    const content = processInlineFormatting(line);
    htmlLines.push(`<p>${content}</p>`);
  }

  // Close any remaining open tags
  if (inList) {
    htmlLines.push(listType === "ul" ? "</ul>" : "</ol>");
  }
  if (inBlockquote) {
    htmlLines.push("</blockquote>");
  }

  return htmlLines.join("\n");
}

/**
 * Generate full HTML email template
 */
export function generateEmailHtml(
  subject: string,
  bodyMarkdown: string,
  heroImageUrl?: string
): string {
  const bodyHtml = markdownToHtml(bodyMarkdown, heroImageUrl);

  const heroImageHtml = heroImageUrl
    ? `<img src="${escapeHtml(heroImageUrl)}" class="hero" alt="" />`
    : "";

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escapeHtml(subject)}</title>
    <style>
      body {
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        padding: 24px 16px;
        color: #111827;
        line-height: 1.6;
        max-width: 600px;
        margin: 0 auto;
        background-color: #ffffff;
      }
      h1, h2 {
        font-weight: 700;
        margin: 24px 0 12px;
        line-height: 1.3;
      }
      h1 {
        font-size: 28px;
        color: #111827;
      }
      h2 {
        font-size: 22px;
        color: #1f2937;
      }
      p {
        margin: 12px 0;
        font-size: 16px;
      }
      img.hero {
        width: 100%;
        height: auto;
        border-radius: 12px;
        margin: 0 0 24px;
        display: block;
      }
      a {
        color: #6D4AFF;
        text-decoration: underline;
      }
      ul, ol {
        padding-left: 24px;
        margin: 12px 0;
      }
      li {
        margin: 6px 0;
        font-size: 16px;
      }
      blockquote {
        border-left: 4px solid #E5E7EB;
        padding-left: 16px;
        color: #4B5563;
        margin: 16px 0;
        font-style: italic;
      }
      blockquote p {
        margin: 8px 0;
      }
      strong {
        font-weight: 600;
      }
      em {
        font-style: italic;
      }
      u {
        text-decoration: underline;
      }
      .footer {
        margin-top: 32px;
        padding-top: 16px;
        border-top: 1px solid #E5E7EB;
        font-size: 13px;
        color: #6B7280;
      }
      br {
        line-height: 0.5;
      }
    </style>
  </head>
  <body>
    ${heroImageHtml}
    ${bodyHtml}
    <div class="footer">
      Sent via <a href="https://valoji.com" style="color: #6D4AFF;">Valoji</a>
    </div>
  </body>
</html>`;
}

/**
 * Generate preview HTML (same as email but without the footer for preview purposes)
 */
export function generatePreviewHtml(
  subject: string,
  bodyMarkdown: string,
  heroImageUrl?: string
): string {
  const bodyHtml = markdownToHtml(bodyMarkdown, heroImageUrl);

  const heroImageHtml = heroImageUrl
    ? `<img src="${escapeHtml(heroImageUrl)}" class="hero" alt="" />`
    : "";

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escapeHtml(subject)}</title>
    <style>
      body {
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        padding: 24px 16px;
        color: #111827;
        line-height: 1.6;
        max-width: 600px;
        margin: 0 auto;
        background-color: #ffffff;
      }
      h1, h2 {
        font-weight: 700;
        margin: 24px 0 12px;
        line-height: 1.3;
      }
      h1 {
        font-size: 28px;
        color: #111827;
      }
      h2 {
        font-size: 22px;
        color: #1f2937;
      }
      p {
        margin: 12px 0;
        font-size: 16px;
      }
      img.hero {
        width: 100%;
        height: auto;
        border-radius: 12px;
        margin: 0 0 24px;
        display: block;
      }
      a {
        color: #6D4AFF;
        text-decoration: underline;
      }
      ul, ol {
        padding-left: 24px;
        margin: 12px 0;
      }
      li {
        margin: 6px 0;
        font-size: 16px;
      }
      blockquote {
        border-left: 4px solid #E5E7EB;
        padding-left: 16px;
        color: #4B5563;
        margin: 16px 0;
        font-style: italic;
      }
      blockquote p {
        margin: 8px 0;
      }
      strong {
        font-weight: 600;
      }
      em {
        font-style: italic;
      }
      u {
        text-decoration: underline;
      }
      .footer {
        margin-top: 32px;
        padding-top: 16px;
        border-top: 1px solid #E5E7EB;
        font-size: 13px;
        color: #6B7280;
      }
      br {
        line-height: 0.5;
      }
    </style>
  </head>
  <body>
    ${heroImageHtml}
    ${bodyHtml}
    <div class="footer">
      Sent via <a href="https://valoji.com" style="color: #6D4AFF;">Valoji</a>
    </div>
  </body>
</html>`;
}
