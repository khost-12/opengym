// Two-letter Spanish weekday labels. One letter is ambiguous in Spanish: "M" is both
// martes and miércoles (and "D L M M J V S" reads as two Ms side by side).
export const DAY2 = ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá']

// dayLabel('2026-12-15') → 'Ma'. Noon avoids the date flipping across a DST change.
export const dayLabel = iso => DAY2[new Date(iso + 'T12:00:00').getDay()]
