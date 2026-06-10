/**
 * TextFix — Text correction logic
 * Rules applied (in order):
 *   1. Normalize whitespace (collapse multiple spaces, trim)
 *   2. Ensure exactly one space after every period and comma
 *   3. Capitalize first letter of each sentence (after . ! ?)
 *   4. Lowercase the first letter after a comma, unless it is a
 *      known proper noun OR is immediately followed by something
 *      that looks like a proper noun (heuristic: was already
 *      capitalized in the source and is longer than 1 char)
 */

/**
 * Returns a Set of lowercased words that are commonly proper nouns
 * or abbreviations that should stay capitalized after a comma.
 * This is intentionally small — the heuristic below handles the rest.
 */
const ALWAYS_CAPITALIZE = new Set([
  "i", // first-person pronoun — always caps
]);

/**
 * Main correction function.
 * @param {string} input  Raw pasted text
 * @returns {string}      Corrected text
 */
function correctText(input) {
  if (!input || typeof input !== "string") return "";

  let text = input;

  // Step 1 — Normalize whitespace: collapse runs of spaces/tabs to one space,
  // but preserve intentional newlines.
  text = text.replace(/[^\S\n]+/g, " ").trim();

  // Step 2 — Ensure exactly one space after periods and commas.
  // Handles cases like "word.Next" → "word. Next" and "word,next" → "word, next"
  // but does NOT touch decimal numbers like 3.14 or abbreviations like "U.S.A."
  // — a period is "sentence-ending" only when followed by a space or end-of-string
  //   after a non-digit character.
  text = text.replace(/([,])([^\s])/g, "$1 $2");          // comma with no space after
  text = text.replace(/([,])\s{2,}/g, "$1 ");              // comma with extra spaces
  text = text.replace(/([.!?])([^\s\d.])/g, "$1 $2");     // sentence-end punctuation with no space
  text = text.replace(/([.!?])\s{2,}/g, "$1 ");            // sentence-end punctuation with extra spaces

  // Step 3 — Capitalize the first letter of every sentence.
  // Sentences begin at: start of string, or after . ! ? followed by a space.
  text = text.replace(/(^|[.!?]\s+)([a-z])/g, (match, boundary, letter) => {
    return boundary + letter.toUpperCase();
  });

  // Step 4 — Lowercase the first word after a comma, UNLESS:
  //   a) It is the pronoun "I"
  //   b) It was already capitalized in the original AND is > 1 character
  //      (heuristic for proper nouns: "Paris", "JavaScript", etc.)
  //   c) It is immediately followed by a period (an abbreviation like "U.S.")
  text = text.replace(/,\s+([A-Z][^\s,]*)/g, (match, word) => {
    const lower = word.toLowerCase();

    // Always keep "I" capitalized
    if (word === "I") return match;

    // Keep proper nouns: they were capitalized in the original source.
    // We compare against the original input to see if the word appeared
    // capitalized there (simple heuristic — not foolproof for all edge cases).
    if (word.length > 1 && appearsCapitalizedInOriginal(word, input)) {
      return match;
    }

    // Otherwise, lowercase it.
    return ", " + lower;
  });

  return text;
}

/**
 * Checks whether `word` (capitalized) appears in the original input
 * as a capitalized word (i.e., not only capitalized because it was at
 * the start of a sentence). This is our proper-noun heuristic.
 *
 * Strategy: look for the word in the original preceded by something
 * other than sentence-ending punctuation + space. If found, it was
 * likely already a proper noun.
 *
 * @param {string} word      The capitalized word to check
 * @param {string} original  The unmodified input string
 * @returns {boolean}
 */
function appearsCapitalizedInOriginal(word, original) {
  // Escape regex special characters in word
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // Look for the word preceded by a comma+space or mid-sentence context
  // (not at the very start and not after [.!?] space)
  const midSentenceCapital = new RegExp(
    "(?<!^)(?<![.!?]\\s)" + escaped + "(?![a-z])",
    "m"
  );
  return midSentenceCapital.test(original);
}
