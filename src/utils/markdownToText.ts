/**
 * Markdown to Plain Text Converter
 *
 * Converts markdown-style content to plain text by stripping
 * formatting markers while preserving readability.
 */

/**
 * Convert markdown to plain text
 */
export function markdownToText(markdown: string): string {
  let text = markdown;

  // Remove heading markers
  text = text.replace(/^#{1,6}\s+/gm, "");

  // Bold: **text** -> text
  text = text.replace(/\*\*([^*]+)\*\*/g, "$1");

  // Italic: _text_ -> text
  text = text.replace(/(?<![a-zA-Z0-9])_([^_]+)_(?![a-zA-Z0-9])/g, "$1");

  // Underline: <u>text</u> -> text
  text = text.replace(/<u>([^<]+)<\/u>/gi, "$1");

  // Links: [text](url) -> text (url)
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)");

  // Bullet lists: - item -> • item
  text = text.replace(/^-\s+/gm, "• ");

  // Blockquotes: > text -> text
  text = text.replace(/^>\s+/gm, "");

  // Clean up multiple blank lines
  text = text.replace(/\n{3,}/g, "\n\n");

  return text.trim();
}

/**
 * Personalize text with subscriber data
 * Replaces {{name}} with actual name or fallback
 */
export function personalizeText(text: string, name?: string): string {
  const displayName = name || "there";
  return text.replace(/\{\{name\}\}/gi, displayName);
}
