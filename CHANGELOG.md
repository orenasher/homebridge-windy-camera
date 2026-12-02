# Changelog · מה חדש

## 2.6.0

- ✅ **Steadier rain sensor.** New `weather.rainHoldReadings` (default 1 = same as before): the sensor turns off only after N dry readings in a row, so it no longer flickers on/off during scattered showers.
- ✅ **Radar looks at more than one picture.** New `weather.radarFrames` (default 1 = same as before, max 3): rain counts if any of the newest radar frames shows an echo near you. Radar pictures are 10 minutes apart and showers are patchy, so one picture often misses them.
- ✅ The weather line in the log now also shows the radar result (`radar echo=true/false`) whenever radar confirmation is on, so it is easy to see why the sensor did what it did.
- ✅ **חיישן גשם יציב יותר.** אפשרות חדשה `weather.rainHoldReadings` (ברירת מחדל 1 = כמו קודם): החיישן יכבה רק אחרי N קריאות יבשות ברצף, ולכן לא יידלק ויכבה שוב ושוב בממטרים מפוזרים.
- ✅ **המכ״ם בודק יותר מתמונה אחת.** אפשרות חדשה `weather.radarFrames` (ברירת מחדל 1 = כמו קודם, עד 3): גשם נספר אם באחת מתמונות המכ״ם האחרונות יש הד לידך. תמונות המכ״ם רחוקות 10 דקות זו מזו וממטרים הם נקודתיים, ולכן תמונה אחת מפספסת אותם לא פעם.
- ✅ שורת מזג האוויר בלוג מציגה עכשיו גם את תוצאת המכ״ם (`הד מכ״ם=true/false`) כשאימות המכ״ם פעיל, כדי להבין למה החיישן פעל כפי שפעל.
- ℹ️ Nothing changes unless you change these settings. / שום דבר לא משתנה אם לא משנים את ההגדרות.

## 2.5.7

- ✅ **Node.js 26 support** – the plugin is now marked compatible with Node 26 in Homebridge UI. No code changes.
- ✅ **תמיכה ב‑Node.js 26** – הפלאגין מסומן עכשיו כתואם ל‑Node 26 ב‑Homebridge UI. אין שינוי בקוד, והעדכון בטוח לחלוטין.

## 2.5.6

- New versions are published to npm straight from GitHub (verified, with provenance). Nothing changes in the plugin itself.
- גרסאות חדשות מתפרסמות ל‑npm ישירות מ‑GitHub (מאומת, עם מקור מוצהר). בפלאגין עצמו לא השתנה כלום.

