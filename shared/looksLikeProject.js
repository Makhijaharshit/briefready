// Any of these at the start of a word means the message may be about work.
const WORK = new RegExp(`(^|[^\\p{L}\\p{M}])(${[
  "web", "site", "app", "page", "store", "shop", "online", "software", "system", "tool", "portal", "platform",
  "dashboard", "logo", "design", "redesign", "brand", "video", "photo", "content", "edit", "build", "make", "creat",
  "develop", "add", "fix", "repair", "broken", "error", "bug", "chang", "updat", "improv", "launch", "deliver",
  "project", "client", "customer", "business", "budget", "cost", "price", "pricing", "rate", "charge", "quote", "deadline",
  "need", "want", "require", "looking for", "help", "my", "our", "chahiy", "chahie", "chaiy", "bana", "karna", "karwa",
  "चाहिए", "बना", "वेबसाइट", "ऐप", "दुकान", "ठीक",
].join("|")})`, "iu");

const GENERAL_QUESTION = /^(what|who|where|when|why|how)(['\u2019]?s| is| are| was| were| did| does| do| many)\s[^.!?\n]*\?*$/i;

const SMALL_TALK = new Set(`hi hii hello hey dear good morning afternoon evening night how are you doing is it going
  what s whats up hope well fine great nice to meet thanks thank so very much a lot ok okay sir madam bro bhai yaar
  friend namaste kaise ho aap kya haal hai the day have today`.split(/\s+/));

// A quick check before calling the AI. It returns false only for obvious cases, and the user can
// still go ahead, because a wrong "no" would turn away a real client.
// shortcut: fixed word lists, extend them if real requests get the warning.
export function looksLikeProject(message) {
  const text = message.replace(/(https?:\/\/|www\.)\S+/gi, " ").trim();
  if (WORK.test(text)) return true;
  const words = new Set(text.toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? []);
  if (words.size < 3) return false; // only a link, emojis, numbers or repeated characters
  if ([...words].every((word) => SMALL_TALK.has(word))) return false;
  return !GENERAL_QUESTION.test(text);
}
