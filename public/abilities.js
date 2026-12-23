// The forty abilities of Chapter Three by name, from shared stage 21 to 40
// (progression.js). Odd stages belong to the companion who was there first (the
// dragon, the winged cat), even ones to the second (the phoenix, the moon
// rabbit). The parent page, the worksheet and the game read the names here;
// what happens in each of them is in game/spells-*.js.
export const abilities = {
  advanced: [
    'קול הדרקונית', 'קול הפניקס',
    'מכחול הזנב', 'נוצת המשאלה',
    'משב כנפיים קסום', 'מראת האגם',
    'הד הרים', 'שירת השחר',
    'תעופה דרך הקשת', 'גלימת השמש',
    'פסל האור', 'קליגרפיית הנוצות',
    'מגן הכנפיים', 'מקלעת המפל',
    'קסם הקריסטלים', 'קן של זהב',
    'נשימת האביב', 'מרוץ השמש',
    'מלכת הרי הדרקונים', 'לידת השחר',
  ],
  beginner: [
    'קול החתולה', 'קול ארנבת החלל',
    'חוט הכוכבים', 'קפיצת אפס כבידה',
    'הליכה על חוט ירח', 'אוזני הסקייטרית',
    'אלופת שיווי המשקל', 'אוריגמי האוזניים',
    'הצלת כוכב נופל', 'ארנבת השביט',
    'חתולת העננים', 'תזמורת האוזניים',
    'קרקס החישוקים', 'הקפת כוכבי לכת',
    'פסנתר הכפות', 'שער הירח',
    'רקדנית האגם', 'גלישה על טבעת שבתאי',
    'קרקס הכוכבים המלכותי', 'רקדנית הגלקסיות',
  ],
};
export const abilityName = (student, stage) => abilities[student]?.[stage - 21];
