/**
 * Editor Helper Functions
 *
 * Utilities for manipulating text in the markdown-style rich text editor.
 * These functions handle selection-aware formatting operations.
 */

export interface TextSelection {
  start: number;
  end: number;
}

export interface EditorResult {
  newText: string;
  newSelection: TextSelection;
}

type FormatAction =
  | "bold"
  | "italic"
  | "underline"
  | "h1"
  | "h2"
  | "bullet"
  | "numbered"
  | "quote"
  | "link";

/**
 * Get the start index of the current line
 */
function getLineStart(text: string, position: number): number {
  const beforeCursor = text.substring(0, position);
  const lastNewline = beforeCursor.lastIndexOf("\n");
  return lastNewline === -1 ? 0 : lastNewline + 1;
}

/**
 * Get the end index of the current line
 */
function getLineEnd(text: string, position: number): number {
  const nextNewline = text.indexOf("\n", position);
  return nextNewline === -1 ? text.length : nextNewline;
}

/**
 * Get all lines within a selection range
 */
function getLinesInSelection(
  text: string,
  start: number,
  end: number
): { lineStart: number; lineEnd: number; lines: string[] } {
  const lineStart = getLineStart(text, start);
  const lineEnd = getLineEnd(text, end);
  const selectedText = text.substring(lineStart, lineEnd);
  const lines = selectedText.split("\n");
  return { lineStart, lineEnd, lines };
}

/**
 * Wrap selected text with prefix and suffix
 */
function wrapSelection(
  text: string,
  selection: TextSelection,
  prefix: string,
  suffix: string,
  placeholder: string
): EditorResult {
  const { start, end } = selection;
  const selectedText = text.substring(start, end);

  if (selectedText.length === 0) {
    // No selection - insert placeholder with markers
    const newText =
      text.substring(0, start) + prefix + placeholder + suffix + text.substring(end);
    return {
      newText,
      newSelection: {
        start: start + prefix.length,
        end: start + prefix.length + placeholder.length,
      },
    };
  }

  // Wrap selected text
  const newText =
    text.substring(0, start) + prefix + selectedText + suffix + text.substring(end);
  return {
    newText,
    newSelection: {
      start: start + prefix.length,
      end: start + prefix.length + selectedText.length,
    },
  };
}

/**
 * Prefix each line in selection with a string
 */
function prefixLines(
  text: string,
  selection: TextSelection,
  getPrefix: (index: number) => string
): EditorResult {
  const { lineStart, lineEnd, lines } = getLinesInSelection(
    text,
    selection.start,
    selection.end
  );

  const prefixedLines = lines.map((line, index) => {
    // Don't add prefix to empty lines
    if (line.trim() === "") return line;
    return getPrefix(index) + line;
  });

  const newLinesText = prefixedLines.join("\n");
  const newText = text.substring(0, lineStart) + newLinesText + text.substring(lineEnd);

  // Calculate new selection - select the modified content
  const firstPrefixLength = lines[0].trim() === "" ? 0 : getPrefix(0).length;
  return {
    newText,
    newSelection: {
      start: lineStart,
      end: lineStart + newLinesText.length,
    },
  };
}

/**
 * Apply a formatting action to text with selection
 */
export function applyFormatting(
  text: string,
  selection: TextSelection,
  action: FormatAction
): EditorResult {
  switch (action) {
    case "bold":
      return wrapSelection(text, selection, "**", "**", "bold text");

    case "italic":
      return wrapSelection(text, selection, "_", "_", "italic text");

    case "underline":
      return wrapSelection(text, selection, "<u>", "</u>", "underlined text");

    case "h1": {
      // Add # at the beginning of the current line
      const lineStart = getLineStart(text, selection.start);
      const lineEnd = getLineEnd(text, selection.end);
      const currentLine = text.substring(lineStart, lineEnd);

      // Remove existing heading markers if present
      const cleanLine = currentLine.replace(/^#{1,6}\s*/, "");
      const newLine = "# " + cleanLine;

      const newText = text.substring(0, lineStart) + newLine + text.substring(lineEnd);
      return {
        newText,
        newSelection: {
          start: lineStart + 2,
          end: lineStart + newLine.length,
        },
      };
    }

    case "h2": {
      // Add ## at the beginning of the current line
      const lineStart = getLineStart(text, selection.start);
      const lineEnd = getLineEnd(text, selection.end);
      const currentLine = text.substring(lineStart, lineEnd);

      // Remove existing heading markers if present
      const cleanLine = currentLine.replace(/^#{1,6}\s*/, "");
      const newLine = "## " + cleanLine;

      const newText = text.substring(0, lineStart) + newLine + text.substring(lineEnd);
      return {
        newText,
        newSelection: {
          start: lineStart + 3,
          end: lineStart + newLine.length,
        },
      };
    }

    case "bullet":
      return prefixLines(text, selection, () => "- ");

    case "numbered":
      return prefixLines(text, selection, (index) => `${index + 1}. `);

    case "quote":
      return prefixLines(text, selection, () => "> ");

    case "link": {
      const { start, end } = selection;
      const selectedText = text.substring(start, end);

      if (selectedText.length === 0) {
        // No selection - insert link template
        const linkTemplate = "[link text](https://example.com)";
        const newText = text.substring(0, start) + linkTemplate + text.substring(end);
        return {
          newText,
          newSelection: {
            start: start + 1, // Position cursor inside link text brackets
            end: start + 10, // Select "link text"
          },
        };
      }

      // Wrap selected text as link text
      const newText =
        text.substring(0, start) +
        "[" +
        selectedText +
        "](https://example.com)" +
        text.substring(end);
      return {
        newText,
        newSelection: {
          start: start + selectedText.length + 3, // Position at URL
          end: start + selectedText.length + 22, // Select the URL placeholder
        },
      };
    }

    default:
      return { newText: text, newSelection: selection };
  }
}

/**
 * Format action types for the toolbar
 */
export const FORMAT_ACTIONS: {
  key: FormatAction;
  label: string;
  icon: string;
}[] = [
  { key: "bold", label: "B", icon: "text" },
  { key: "italic", label: "I", icon: "text" },
  { key: "underline", label: "U", icon: "text" },
  { key: "h1", label: "H1", icon: "text" },
  { key: "h2", label: "H2", icon: "text" },
  { key: "bullet", label: "•", icon: "list" },
  { key: "numbered", label: "1.", icon: "list" },
  { key: "quote", label: '"', icon: "quote-left" },
  { key: "link", label: "🔗", icon: "link" },
];

export type { FormatAction };
