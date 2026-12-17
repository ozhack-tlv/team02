// A keyword check for messages that must not reach a teacher. It is not AI: it catches
// common Hebrew insults and threats only, so it can miss things a person would catch.

const THREATS = [
  "אהרוג", "ארצח", "אשרוף", "אשבור לך", "אדפוק אותך", "אפגע בך", "אחכה לך", "תחטוף",
  "להרוג אותך", "לרצוח אותך", "לשבור לך", "אני יודע איפה אתה גר", "אני יודעת איפה את גרה",
  "תיזהר", "תיזהרי", "את מתה", "אתה מת", "תמות", "שתמות",
];

const INSULTS = [
  "זונה", "שרמוטה", "מניאק", "מניאקית", "אידיוט", "מפגר", "מטומטם", "דביל", "חרא", "זבל",
  "מגעיל", "עלוב", "תזדיין", "קוס", "זין", "בן זונה", "מכוער", "טיפש", "אפס", "פרייר",
];

// Words this short must match exactly; longer ones also match with a suffix (e.g. plural).
const SHORT = 3;
const PREFIX = /^[והבכלמש]{0,2}/;

function hits(texts: (string | null | undefined)[], words: string[]): boolean {
  const joined = texts.filter(Boolean).join(" ").toLowerCase();
  if (!joined) return false;
  const tokens = joined.replace(/[^\p{L}\s]/gu, " ").split(/\s+/).filter(Boolean);
  const match = (token: string, word: string) => {
    const stripped = token.replace(PREFIX, "");
    for (const t of [token, stripped]) {
      if (t === word) return true;
      if (word.length > SHORT && t.startsWith(word)) return true;
    }
    return false;
  };
  for (const word of words) {
    if (word.includes(" ")) {
      if (joined.includes(word)) return true;
    } else if (tokens.some((t) => match(t, word))) {
      return true;
    }
  }
  return false;
}

export type Offence = "threat" | "disrespect";

// A threat outranks an insult: the moderator sees which it was.
export function classify(...texts: (string | null | undefined)[]): Offence | null {
  if (hits(texts, THREATS)) return "threat";
  if (hits(texts, INSULTS)) return "disrespect";
  return null;
}
