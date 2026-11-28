// ---- הגדרות חיבור ל-Firebase ----
// כשהשדות ריקים, האתר עובד במצב הדגמה (הכול נשמר בדפדפן בלבד).
// את הערכים מעתיקים מ-Firebase Console ← Project settings ← Your apps ← Web app.
// (הערכים האלה לא סודיים — האבטחה נעשית בקובץ firestore.rules)
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCzz8t4a8GjNNoLP6NoDfwOLy7tG0qQV9E',
  authDomain: 'amiad-barber.firebaseapp.com',
  projectId: 'amiad-barber',
  appId: '1:389191747139:web:c4ff28796d2fbf88b7f6f6',
};

// כתובת ה-Gmail של בעל העסק — רק היא תוכל להיכנס לפאנל הניהול.
// חייבת להיות זהה לכתובת שבקובץ firestore.rules
export const ADMIN_EMAIL = 'amiko1000@gmail.com';
