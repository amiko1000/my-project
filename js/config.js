// ---- הגדרות חיבור ל-Firebase ----
// כשהשדות ריקים, האתר עובד במצב הדגמה (הכול נשמר בדפדפן בלבד).
// את הערכים מעתיקים מ-Firebase Console ← Project settings ← Your apps ← Web app.
// (הערכים האלה לא סודיים — האבטחה נעשית בקובץ firestore.rules)
export const FIREBASE_CONFIG = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  appId: '',
};

// כתובת ה-Gmail של בעל העסק — רק היא תוכל להיכנס לפאנל הניהול.
// חייבת להיות זהה לכתובת שבקובץ firestore.rules
export const ADMIN_EMAIL = '';
