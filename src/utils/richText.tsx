import React from 'react';

export interface FormattedSegment {
  text: string;
  bold?: boolean;
  italic?: boolean;
}

const INLINE_FORMAT_REGEX =
  /\*\*\*([^*\n]+?)\*\*\*|\*\*([^*\n]+?)\*\*|\*([^*\n]+?)\*|(?<![\w])_([^_\n]+?)_(?![\w])/g;

/**
 * Safely parses inline **bold**, *italic*, and ***bold italic*** markers
 * into plain data segments (no HTML injection).
 */
export function parseFormattedSegments(input: string): FormattedSegment[] {
  if (!input) return [];

  const segments: FormattedSegment[] = [];
  let lastIndex = 0;
  INLINE_FORMAT_REGEX.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = INLINE_FORMAT_REGEX.exec(input)) !== null) {
    const start = match.index;
    if (start > lastIndex) {
      segments.push({ text: input.slice(lastIndex, start) });
    }

    if (match[1] !== undefined) {
      segments.push({ text: match[1], bold: true, italic: true });
    } else if (match[2] !== undefined) {
      segments.push({ text: match[2], bold: true });
    } else if (match[3] !== undefined) {
      segments.push({ text: match[3], italic: true });
    } else if (match[4] !== undefined) {
      segments.push({ text: match[4], italic: true });
    }

    lastIndex = start + match[0].length;
  }

  if (lastIndex < input.length) {
    segments.push({ text: input.slice(lastIndex) });
  }

  return segments;
}

export function hasInlineFormatting(input: string): boolean {
  return parseFormattedSegments(input).some((seg) => Boolean(seg.bold || seg.italic));
}

export function hasBoldFormatting(input: string): boolean {
  return parseFormattedSegments(input).some((seg) => Boolean(seg.bold));
}

/**
 * Renders inline **bold**, *italic*, and ***bold italic*** text safely as React elements.
 */
export function renderFormattedText(input: string): React.ReactNode {
  if (!input) return null;
  const segments = parseFormattedSegments(input);
  if (segments.length === 0) return input;
  if (segments.length === 1 && !segments[0].bold && !segments[0].italic) {
    return segments[0].text;
  }

  return segments.map((seg, idx) => {
    if (seg.bold && seg.italic) {
      return (
        <strong key={idx} className="font-extrabold">
          <em className="italic">{seg.text}</em>
        </strong>
      );
    }
    if (seg.bold) {
      return (
        <strong key={idx} className="font-extrabold">
          {seg.text}
        </strong>
      );
    }
    if (seg.italic) {
      return (
        <em key={idx} className="italic">
          {seg.text}
        </em>
      );
    }
    return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
  });
}

export interface InlineFormatEditResult {
  nextValue: string;
  nextSelectionStart: number;
  nextSelectionEnd: number;
}

/**
 * Toggles **bold** or *italic* markers around the selected text range in an input.
 * If no text is selected, inserts a placeholder wrapped in markers and selects it.
 */
export function applyInlineFormatToInput(
  value: string,
  selectionStart: number,
  selectionEnd: number,
  format: 'bold' | 'italic',
  maxLength?: number
): InlineFormatEditResult {
  const safeStart = Math.max(0, Math.min(value.length, selectionStart));
  const safeEnd = Math.max(safeStart, Math.min(value.length, selectionEnd));
  const marker = format === 'bold' ? '**' : '*';
  const markerLen = marker.length;

  const before = value.slice(0, safeStart);
  const selected = value.slice(safeStart, safeEnd);
  const after = value.slice(safeEnd);

  // Case 1: Cursor only (no selection) -> insert placeholder and highlight inner text
  if (safeStart === safeEnd) {
    const placeholder = format === 'bold' ? 'teks tebal' : 'teks miring';
    const insertion = `${marker}${placeholder}${marker}`;
    if (maxLength && value.length + insertion.length > maxLength) {
      const compact = `${marker}${marker}`;
      if (value.length + compact.length > maxLength) {
        return {
          nextValue: value,
          nextSelectionStart: safeStart,
          nextSelectionEnd: safeEnd,
        };
      }
      return {
        nextValue: `${before}${compact}${after}`,
        nextSelectionStart: safeStart + markerLen,
        nextSelectionEnd: safeStart + markerLen,
      };
    }
    return {
      nextValue: `${before}${insertion}${after}`,
      nextSelectionStart: safeStart + markerLen,
      nextSelectionEnd: safeStart + markerLen + placeholder.length,
    };
  }

  // Case 2: Surrounding text already has the exact marker -> unwrap cleanly
  const hasOutsideMarker =
    before.endsWith(marker) &&
    after.startsWith(marker) &&
    (format === 'bold' ||
      !(
        before.endsWith('**') &&
        !before.endsWith('***') &&
        after.startsWith('**') &&
        !after.startsWith('***')
      ));

  if (hasOutsideMarker) {
    const nextValue = `${before.slice(0, -markerLen)}${selected}${after.slice(markerLen)}`;
    return {
      nextValue,
      nextSelectionStart: safeStart - markerLen,
      nextSelectionEnd: safeEnd - markerLen,
    };
  }

  // Case 3: Selection itself includes the exact marker -> unwrap cleanly
  const hasInsideMarker =
    selected.length > markerLen * 2 &&
    selected.startsWith(marker) &&
    selected.endsWith(marker) &&
    (format === 'bold' ||
      !(selected.startsWith('**') && !selected.startsWith('***') && selected.endsWith('**') && !selected.endsWith('***')));

  if (hasInsideMarker) {
    const unwrapped = selected.slice(markerLen, -markerLen);
    const nextValue = `${before}${unwrapped}${after}`;
    return {
      nextValue,
      nextSelectionStart: safeStart,
      nextSelectionEnd: safeStart + unwrapped.length,
    };
  }

  // Case 4: Wrap selection with markers
  if (maxLength && value.length + markerLen * 2 > maxLength) {
    return {
      nextValue: value,
      nextSelectionStart: safeStart,
      nextSelectionEnd: safeEnd,
    };
  }

  const nextValue = `${before}${marker}${selected}${marker}${after}`;
  return {
    nextValue,
    nextSelectionStart: safeStart + markerLen,
    nextSelectionEnd: safeEnd + markerLen,
  };
}
