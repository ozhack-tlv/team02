// What a student can ask the teacher to do to help them understand better.
// Phrased as friendly requests, not as criticism.
export const NEEDS = [
  { key: "examples", label: "עוד דוגמאות", emoji: "💡" },
  { key: "slower", label: "להסביר קצת יותר לאט", emoji: "🐢" },
  { key: "repeat", label: "לחזור על החומר", emoji: "🔁" },
  { key: "other_way", label: "להסביר בדרך אחרת", emoji: "🧩" },
  { key: "practice", label: "לתרגל יחד בכיתה", emoji: "✏️" },
  { key: "questions", label: "יותר זמן לשאלות", emoji: "🙋" },
  { key: "summary", label: "סיכום קצר בסוף השיעור", emoji: "📝" },
  { key: "break", label: "הפסקה קצרה באמצע", emoji: "☕" },
  { key: "other", label: "אחר", emoji: "✨" },
] as const;

export type NeedKey = (typeof NEEDS)[number]["key"];

export const NEED_LABELS: Record<string, string> = Object.fromEntries(
  NEEDS.map((n) => [n.key, `${n.emoji} ${n.label}`]),
);

export function isNeedKey(value: string): value is NeedKey {
  return NEEDS.some((n) => n.key === value);
}
