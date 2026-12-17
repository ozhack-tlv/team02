// A simple keyword check for disrespectful messages. It is not AI: it catches common insults only.
const BAD_WORDS = [
  "זונה", "שרמוטה", "מניאק", "אידיוט", "מפגר", "מטומטם", "דביל", "חרא", "זבל", "מגעיל", "עלוב",
  "תזדיין", "קוס", "זין", "בן זונה", "תמות", "מכוער", "טיפש", "אפס", "מניאקית", "פרייר",
];
// Words this short must match exactly, longer ones also match with a suffix (e.g. plural).
const SHORT = 3;
const PREFIX = /^[והבכלמש]{0,2}/;

export function isDisrespectful(...texts: (string | null | undefined)[]): boolean {
  const joined = texts.filter(Boolean).join(" ").toLowerCase();
  if (!joined) return false;
  const tokens = joined.replace(/[^\p{L}\s]/gu, " ").split(/\s+/).filter(Boolean);
  const hit = (token: string, word: string) => {
    const stripped = token.replace(PREFIX, "");
    for (const t of [token, stripped]) {
      if (t === word) return true;
      if (word.length > SHORT && t.startsWith(word)) return true;
    }
    return false;
  };
  for (const word of BAD_WORDS) {
    if (word.includes(" ")) {
      if (joined.includes(word)) return true;
    } else if (tokens.some((t) => hit(t, word))) {
      return true;
    }
  }
  return false;
}
