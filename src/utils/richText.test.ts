import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyInlineFormatToInput,
  hasBoldFormatting,
  hasInlineFormatting,
  parseFormattedSegments,
} from './richText';

test('parseFormattedSegments parses bold, italic, and bold-italic safely', () => {
  const segs = parseFormattedSegments(
    'Promo **Diskon 50%** khusus *minggu ini* dan ***Lifetime Pro***!'
  );
  assert.deepEqual(segs, [
    { text: 'Promo ' },
    { text: 'Diskon 50%', bold: true },
    { text: ' khusus ' },
    { text: 'minggu ini', italic: true },
    { text: ' dan ' },
    { text: 'Lifetime Pro', bold: true, italic: true },
    { text: '!' },
  ]);

  assert.equal(hasInlineFormatting('Teks biasa tanpa format'), false);
  assert.equal(hasInlineFormatting('Teks *miring* saja'), true);
  assert.equal(hasBoldFormatting('Teks *miring* saja'), false);
  assert.equal(hasBoldFormatting('Teks **tebal** saja'), true);
});

test('applyInlineFormatToInput wraps, unwraps, and handles bold+italic combinations', () => {
  // Wrap selection with bold
  const bolded = applyInlineFormatToInput('Promo KasBon Pro', 6, 12, 'bold', 120);
  assert.equal(bolded.nextValue, 'Promo **KasBon** Pro');
  assert.equal(bolded.nextSelectionStart, 8);
  assert.equal(bolded.nextSelectionEnd, 14);

  // Unwrap bold when clicking bold again on same selection
  const unbolded = applyInlineFormatToInput(
    bolded.nextValue,
    bolded.nextSelectionStart,
    bolded.nextSelectionEnd,
    'bold',
    120
  );
  assert.equal(unbolded.nextValue, 'Promo KasBon Pro');
  assert.equal(unbolded.nextSelectionStart, 6);
  assert.equal(unbolded.nextSelectionEnd, 12);

  // Combine bold + italic -> ***KasBon***
  const boldItalic = applyInlineFormatToInput(
    bolded.nextValue,
    bolded.nextSelectionStart,
    bolded.nextSelectionEnd,
    'italic',
    120
  );
  assert.equal(boldItalic.nextValue, 'Promo ***KasBon*** Pro');

  // Toggle italic back off while keeping bold intact
  const backToBold = applyInlineFormatToInput(
    boldItalic.nextValue,
    boldItalic.nextSelectionStart,
    boldItalic.nextSelectionEnd,
    'italic',
    120
  );
  assert.equal(backToBold.nextValue, 'Promo **KasBon** Pro');

  // Empty selection inserts placeholder
  const inserted = applyInlineFormatToInput('Halo ', 5, 5, 'italic', 120);
  assert.equal(inserted.nextValue, 'Halo *teks miring*');
  assert.equal(
    inserted.nextValue.slice(inserted.nextSelectionStart, inserted.nextSelectionEnd),
    'teks miring'
  );
});
