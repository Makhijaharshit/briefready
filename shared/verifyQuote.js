const SAME = { "\u2018": "'", "\u2019": "'", "\u201C": '"', "\u201D": '"', "\u2013": "-", "\u2014": "-" };
const isWord = (c) => c !== undefined && /[\p{L}\p{M}\p{N}]/u.test(c);

// Lowercase, unify quotes and dashes, collapse whitespace.
// map[i] is the position in `text` of normalised character i.
function normalise(text) {
  let out = "";
  const map = [];
  for (let i = 0; i < text.length; i++) {
    let c = SAME[text[i]] ?? text[i];
    if (/\s/.test(c)) {
      if (out === "" || out.endsWith(" ")) continue;
      c = " ";
    }
    const low = c.toLowerCase();
    out += low.length === 1 ? low : c;
    map.push(i);
  }
  return { out, map };
}

// Returns the client's exact original wording, or null if it is not there.
export function verifyQuote(quote, original) {
  if (!quote) return null;
  const q = normalise(quote).out.trim();
  if ((q.match(/[\p{L}\p{N}]/gu) ?? []).length < 3) return null;
  const { out, map } = normalise(original);
  for (let at = out.indexOf(q); at !== -1; at = out.indexOf(q, at + 1)) {
    const end = at + q.length;
    const cutsStart = isWord(q[0]) && isWord(out[at - 1]);
    const cutsEnd = isWord(q[q.length - 1]) && isWord(out[end]);
    if (!cutsStart && !cutsEnd) return original.slice(map[at], map[end - 1] + 1);
  }
  return null;
}
