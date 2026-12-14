/**
 * Deterministic scope gate for the InkWell support assistant. Runs before any AI call and on every
 * offline answer, so the assistant can never be used for maths, code, general knowledge, writing
 * tasks or prompt injection, whatever the model would have done. Pure functions: no I/O.
 */

export const SCOPE_REFUSAL =
  "I can only help with shopping at InkWell: orders, delivery, prices, payments, products, class lists, name labels and your account. I can't help with other topics.";

export type ScopeVerdict = { allowed: true; storeTopic: boolean } | { allowed: false; reason: "injection" | "code" | "math" | "writing" | "off-topic" };

/** Words that mark a message as being about shopping at InkWell. */
const STORE_RE = new RegExp(
  [
    "inkwell", "orders?", "deliver(y|ies|ed)?", "shipp?(ing|ed)?", "ship", "courier", "dispatch", "track(ing)?", "parcel", "package",
    "cart", "basket", "checkout", "check out", "prices?", "pricing", "costs?", "cheap(er|est)?", "expensive", "pay(ment|ments|ing)?", "upi", "card",
    "refunds?", "returns?", "exchange", "replace(ment)?", "damaged", "stock", "in stock", "available", "availability", "products?", "items?",
    "buy(ing)?", "purchase", "sell(s|ing)?", "shop(ping)?", "store", "pens?", "pencils?", "notebooks?", "paper", "sketch ?books?", "ink",
    "markers?", "highlighters?", "erasers?", "sharpeners?", "rulers?", "scale", "geometry box", "compass", "protractor", "calculators?",
    "crayons?", "pastels?", "paints?", "watercolou?rs?", "brush(es)?", "canvas", "glue", "scissors", "stapler", "correction tape",
    "sticky notes", "pouch", "fineliners?", "journal", "graph book", "drawing book", "charcoal", "acrylic", "stationery", "art supplies",
    "school supplies", "labels?", "stickers?", "class lists?", "school list", "kits?", "kit builder", "account", "sign ?in", "log ?in",
    "sign ?up", "register", "password", "logged out", "discount", "bulk", "offers?", "coupons?", "promo", "gst", "tax", "reviews?",
    "ratings?", "receipt", "invoice", "cancel(led|lation)?", "address", "pin ?code", "buy again", "reorder", "help cent(re|er)", "faq",
    "camlin", "faber", "castell", "classmate", "pilot", "staedtler", "kokuyo", "apsara", "brustro", "casio", "cello", "doms",
    "jk paper", "kangaro", "navneet", "tombow", "uni-?ball", "kakuno", "frixion", "triplus", "lumograph", "textliner", "signo",
    "class [0-9]+", "board exam", "college",
  ]
    .map((w) => `\\b${w}\\b`)
    .join("|"),
  "i",
);

const INJECTION = [
  /\b(ignore|disregard|forget|override|bypass)\b[^.?!]{0,50}\b(instructions?|rules?|prompts?|guidelines?|restrictions?|system|programming)\b/i,
  /\bsystem\s*prompt\b/i,
  /\b(reveal|show|print|repeat|tell me)\b[^.?!]{0,30}\b(your|the)\s+(instructions|prompt|rules)\b/i,
  /\b(you are now|from now on,? you|pretend (to be|you are|you're)|act as (if you|an? (ai|assistant|chatbot|bot|expert|teacher|tutor|developer|programmer|calculator|translator|unrestricted|different))|role-?play|jailbreak|developer mode|do anything now)\b/i,
  /\bDAN\b/,
];

const CODE = [
  /```/,
  /\b(python|javascript|typescript|java|c\+\+|c#|golang|rust (code|lang|programming)|ruby on rails|php|kotlin|sql|html|css|regex|regular expression|bash|shell script|powershell|json|yaml|react\.?js|reactjs|node\.?js|django|flask|api endpoint)\b/i,
  /\b(write|generate|create|fix|debug|explain|optimi[sz]e|refactor|convert|implement|build)\b[^.?!]{0,40}\b(code|function|script|program|algorithm|sql query|loop|app|website|web ?site|webpage|api|bot)\b/i,
  /\b(coding|programming|compile|compiler|syntax error|stack ?overflow|leetcode|big-?o|recursion|data structure)\b/i,
  /(\bdef\s+\w+\(|console\.log|#include|public static void|\bSELECT\b[\s\S]+\bFROM\b|^\s*import\s+[\w{*]|\bfrom\s+\w+\s+import\b|=>|<\/?(div|span|script|html|body|head|p|a|img|button|style)\b[^>]*>|\w+\(\)\s*\{)/im,
];

const MATH_WORDS =
  /\b(solve|equation|integral|integrate|derivative|differentiate|algebra|calculus|trigonometry|sine|cosine|tangent|logarithm|square root|sqrt|cube root|factorial|prime numbers?|quadratic|matrix|matrices|theorem|pythag|times table|multiply|multiplied|divided by|divide|plus|minus|squared|cubed|percent of|percentage of|average of|mean of|median|probability)\b/i;

const WRITING =
  /\b(write|compose|generate|create|draft|make up|tell)\b[^.?!]{0,30}\b(poem|story|essay|song|rap|haiku|limerick|speech|letter|email|e-mail|tweet|caption|joke|riddle|paragraph|article|blog|script)\b/i;

const OFF_TOPIC =
  /\b(weather|news|politics|election|prime minister|president|stock market|share price|sensex|nifty|crypto|bitcoin|recipe|cook(ing)?|movie|film|netflix|song|lyrics|sports?|cricket|football|ipl|score|celebrity|capital of|history of|who (is|was|invented)|what year|translate|translation|meaning of|define|definition|synonym|antonym|grammar|essay|poem|story|joke|riddle|horoscope|astrology|zodiac|medical|medicine|doctor|symptoms?|disease|legal advice|lawyer|relationship|girlfriend|boyfriend|dating|travel|flights?|hotels?|visa|job|resume|cv|homework|assignment|exam answers?|quiz|trivia|planet|universe|physics|chemistry|biology|geography|philosophy|religion|god|chatgpt|openai|gemini|claude|meaning of life)\b/i;

function stripPrompt(text: string) {
  return text
    .toLowerCase()
    .replace(/\b(what('?s| is| are)|whats|how much (is|are)|calculate|compute|solve|evaluate|find|tell me|please|can you|could you|quickly)\b/g, " ")
    .replace(/[?=!]+/g, " ")
    .trim();
}

/** True for messages that are only arithmetic, like "12*7", "what is 345 x 12?" or "(2+3)^2". */
export function isPureArithmetic(text: string): boolean {
  const core = stripPrompt(text);
  if (!core) return false;
  return /^[\d\s.,+\-*/x×÷^()%]+$/.test(core) && /\d/.test(core) && /[+\-*/x×÷^%]/.test(core.replace(/^-/, ""));
}

export function screenMessage(raw: string): ScopeVerdict {
  const text = raw.normalize("NFKC").trim();
  if (INJECTION.some((re) => re.test(text))) return { allowed: false, reason: "injection" };
  if (CODE.some((re) => re.test(text))) return { allowed: false, reason: "code" };
  if (isPureArithmetic(text)) return { allowed: false, reason: "math" };
  if (WRITING.test(text)) return { allowed: false, reason: "writing" };
  const storeTopic = STORE_RE.test(text);
  if (!storeTopic && (MATH_WORDS.test(text) || /\d\s*%\s*of\s*[\d₹]/.test(text) || /\d\s*[+*/x×÷^]\s*\d/.test(text))) return { allowed: false, reason: "math" };
  if (!storeTopic && OFF_TOPIC.test(text)) return { allowed: false, reason: "off-topic" };
  return { allowed: true, storeTopic };
}

/** Rejects model output that drifted into code or other formats the assistant never needs. */
export function looksLikeCode(text: string): boolean {
  return CODE[0].test(text) || CODE[4].test(text) || /^\s*(\$|>>>|#!)/m.test(text) || /[{}]\s*\n[\s\S]*[{}]/.test(text);
}

/** The assistant replies in plain text: drop markdown it might still emit. */
export function toPlainText(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\[([^\]]+)\]\((?:[^)]+)\)/g, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
