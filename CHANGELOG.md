# Changelog · מה חדש

## 2.11.3

- 🛟 **A mistake in the ffmpeg path no longer stops Homebridge** – the camera shows its picture in the full size, and the log says what to fix.
- 🔒 **An address as a camera name** – if an extra location still has the address you typed as its name, the camera is now called "Rain Radar 2", so the address does not reach the Homebridge log. Its sensors keep their names.
- ✂️ **Long camera names** – a name that is too long for HomeKit is shortened, so the camera appears in Apple Home.
- 🌉 **Two settings blocks on two child bridges** no longer mix up their cameras.
- ✅ Nothing changes when you update: your camera, sensors, rooms and automations stay.
- 🛟 **טעות בנתיב של ffmpeg כבר לא עוצרת את Homebridge** – המצלמה מציגה את התמונה בגודל המלא, והלוג מסביר מה לתקן.
- 🔒 **כתובת בתור שם מצלמה** – אם למיקום נוסף עדיין יש שם שהוא הכתובת שהקלדתם, המצלמה תיקרא עכשיו למשל "מכ״ם גשם 2", כדי שהכתובת לא תופיע בלוג של Homebridge. שמות החיישנים שלה לא משתנים.
- ✂️ **שמות מצלמה ארוכים** – שם ארוך מדי ל‑HomeKit מתקצר, כדי שהמצלמה תופיע באפליקציית הבית.
- 🌉 **שתי הגדרות של הפלאגין על שני child bridges** כבר לא מתערבבות.
- ✅ שום דבר לא משתנה בעדכון: המצלמה, החיישנים, החדרים והאוטומציות נשארים.

## 2.11.2

- 🏷️ **Rename a camera without losing anything** – a new camera name, a new language or a new place now keeps the same camera and sensors in Apple Home, with their rooms and automations. Until now the sensors were removed and the camera had to be added again. Nothing changes when you update.
- 🔒 **Your location stays out of the log** – the place name, the coordinates and a typed address are no longer written to the Homebridge log, also not in error messages. Extra locations appear as "Location 2".
- 🌧️ **Still raining after a restart** – the rain sensor keeps its last state after a restart until there are enough readings, instead of first saying "no rain".
- ⏱️ **The weather no longer gets stuck** – when a weather server stops in the middle of an answer, the plugin gives up and tries again.
- 👯 **Two locations with the same name** now both work.
- 🏷️ **שינוי שם של מצלמה בלי לאבד כלום** – שם חדש, שפה חדשה או מקום חדש משאירים את אותה מצלמה ואותם חיישנים באפליקציית הבית, עם החדרים והאוטומציות. עד עכשיו החיישנים הוסרו והיה צריך להוסיף את המצלמה מחדש. שום דבר לא משתנה בעדכון.
- 🔒 **המיקום שלכם לא מופיע בלוג** – שם המקום, הקואורדינטות וכתובת שהקלדתם כבר לא נכתבים בלוג של Homebridge, גם לא בהודעות שגיאה. מיקומים נוספים מופיעים כ"מיקום 2".
- 🌧️ **עדיין יורד גשם אחרי הפעלה מחדש** – חיישן הגשם שומר על המצב האחרון עד שיש מספיק מדידות, במקום לדווח קודם "אין גשם".
- ⏱️ **מזג האוויר כבר לא נתקע** – כששרת מזג אוויר מפסיק באמצע תשובה, הפלאגין מוותר ומנסה שוב.
- 👯 **שני מיקומים עם אותו שם** עובדים עכשיו שניהם.

## 2.11.1

- 🌦️ **No old readings** – when the weather can't be updated for more than 3 hours, the sensors show "No Response" instead of staying on the last reading (such as "raining").
- 🛟 **A mistake in the settings no longer removes sensors** – if an extra location has a wrong city or lat/lon, its sensors stay in Apple Home with their rooms and automations until it is fixed.
- 🔒 The debug log no longer shows the encryption key of the live view.
- 🌦️ **בלי נתונים ישנים** – כשמזג האוויר לא מתעדכן יותר מ-3 שעות, החיישנים מציגים "לא מגיב" במקום להישאר על הנתון האחרון (למשל "יורד גשם").
- 🛟 **טעות בהגדרות כבר לא מוחקת חיישנים** – אם למיקום נוסף יש עיר או קואורדינטות שגויות, החיישנים שלו נשארים באפליקציית הבית עם החדרים והאוטומציות עד שמתקנים.
- 🔒 לוג ה-debug כבר לא מציג את מפתח ההצפנה של השידור החי.

## 2.11.0

- 🎯 **Fewer missed showers.** Three new options, all **off by default** (existing setups do not change):
  - `weather.radarSource: "map"` – confirm rain with **the same radar as the picture** (so what you see is what is checked). Also in the designer: *Radar for confirmation → Same radar as the picture*.
  - `weather.lightRainMm` – with *Model + radar*, count rain when the weather model reports at least this many mm even though the radar shows no echo (the radar often misses drizzle). Try `0.2`.
  - `weather.fastRefresh` (+ `fastRefreshMinutes`, default 3) – while rain is reported, refresh the weather and sensors every few minutes instead of every 10.
- 💡 All three are in the designer under *Confirm rain with the radar*.
- 🎯 **פחות פספוסי ממטרים.** שלוש אפשרויות חדשות, כולן **כבויות כברירת מחדל** (התקנות קיימות לא משתנות):
  - `weather.radarSource: "map"` – אישור גשם לפי **אותו מכ״ם כמו התמונה**, כך שמה שרואים הוא מה שנבדק. זמין גם במעצב: *מכ״ם לאישור ← אותו מכ״ם כמו התמונה*.
  - `weather.lightRainMm` – עם *מודל + מכ״ם*, גשם נספר גם בלי הד במכ״ם אם מודל מזג האוויר מדווח לפחות על כמות זו במ״מ (המכ״ם מפספס טפטוף). מומלץ לנסות `0.2`.
  - `weather.fastRefresh` (ועוד `fastRefreshMinutes`, ברירת מחדל 3) – בזמן גשם, מזג האוויר והחיישנים מתרעננים כל כמה דקות במקום כל 10.
- 💡 שלושתן במעצב תחת *אישור גשם במכ״ם*.

## 2.10.3

- ✏️ **Rename every sensor.** New *Sensor names* box in the settings screen: rain, temperature, humidity, rain soon, storm, strong wind and high UV. Leave a field empty for the default name. (The same names can also be set in All settings.)
- 🏷️ Sensors of the close-up camera and of extra locations now carry the camera name after a dash (for example *Raining – Close-up*), so they can never be mixed up with the main ones.
- ✏️ **שינוי שם לכל חיישן.** תיבה חדשה *שמות החיישנים* במסך ההגדרות: גשם, טמפרטורה, לחות, גשם בקרוב, סערה, רוח חזקה ו‑UV גבוה. שדה ריק = שם ברירת המחדל. (אפשר גם ב"כל ההגדרות".)
- 🏷️ חיישנים של המצלמה הקרובה ושל מיקומים נוספים מקבלים עכשיו את שם המצלמה אחרי מקף (למשל *יורד גשם – קרוב*), כך שלא יתבלבלו עם החיישנים הראשיים.

## 2.10.2

- 📢 **A bigger WhatsApp channel banner** – the **Apple Home Israel WhatsApp channel** is now big at the very top of the settings screen and the guide, and every link has its network's own logo: WhatsApp, Facebook, Telegram, Instagram and TikTok. Nothing changes in how the plugin works.
- 📢 **באנר גדול לערוץ הוואטסאפ** – **ערוץ הוואטסאפ של בית חכם – Apple Home Israel** מופיע עכשיו בגדול בראש מסך ההגדרות והמדריך, וליד כל קישור יש את הסמל של הרשת: וואטסאפ, פייסבוק, טלגרם, אינסטגרם וטיקטוק. בפעולת הפלאגין לא השתנה כלום.

## 2.10.1

- 📢 **Community links:** the Apple Home Israel Instagram page and TikTok account were added next to the WhatsApp channel, WhatsApp community, Facebook group/page and Telegram, in the settings screen, the guide and the release notes. Nothing else changes.
- 📢 **קישורי קהילה:** הוספנו את האינסטגרם והטיקטוק של בית חכם – Apple Home Israel ליד ערוץ הוואטסאפ, קהילת הוואטסאפ, קבוצת ודף הפייסבוק והטלגרם, במסך ההגדרות, במדריך ובהערות הגרסה. שום דבר אחר לא משתנה.

## 2.10.0

- 📍 **Address search for every extra location.** In the designer screen, under *Extra locations (up to 3)*, add a location, type its address and press *Find*. Its camera and sensors use that exact point. Off by default (no extra locations until you add one).
- 🌡️ **Sensors on the close-up camera.** New `closeUp.sensors` (off by default, also a switch in the designer): the close-up camera gets its own rain / temperature sensors, with the same settings as the main camera.
- ℹ️ Data limits still apply: the forecast grid is a few km and a radar pixel is about 600 m - 1 km.
- 📍 **חיפוש כתובת לכל מיקום נוסף.** במסך המעצב, ב*מיקומים נוספים (עד 3)*, מוסיפים מיקום, כותבים כתובת ולוחצים *חפש*. המצלמה והחיישנים שלו משתמשים בנקודה המדויקת. כבוי כברירת מחדל (אין מיקומים נוספים עד שמוסיפים).
- 🌡️ **חיישנים למצלמה הקרובה.** חדש: `closeUp.sensors` (כבוי כברירת מחדל, וגם מתג במעצב): המצלמה הקרובה מקבלת חיישני גשם / טמפרטורה משלה, באותן הגדרות כמו המצלמה הראשית.
- ℹ️ מגבלות הנתונים נשארות: רשת התחזית היא כמה ק״מ ופיקסל מכ״ם הוא כ‑600 מ׳ עד קילומטר.

## 2.9.0

- 🗺️ **A different map for each camera.** New `closeUp.mapStyle` and `extraLocations[].mapStyle`: satellite, streets (roads and street names), voyager, dark or topographic. For example satellite on the main camera and streets on the close-up. Also in the designer screen for the close-up camera. Empty = same as the main camera, so nothing changes unless you pick one.
- 🔍 **Sharper map.** New `map.sharpTiles` (off by default; also a switch in the designer screen): loads map tiles one zoom level deeper and scales them down, so the satellite and street pictures are crisper. It uses about 4x the map downloads per picture.
- 🗺️ **מפה שונה לכל מצלמה.** חדשים: `closeUp.mapStyle` ו‑`extraLocations[].mapStyle`: לוויין, רחובות (כבישים ושמות רחובות), voyager, כהה או טופוגרפי. למשל לוויין במצלמה הראשית ורחובות בקרובה. גם במסך המעצב למצלמה הקרובה. ריק = כמו המצלמה הראשית, ולכן שום דבר לא משתנה בלי שבוחרים.
- 🔍 **מפה חדה יותר.** חדש: `map.sharpTiles` (כבוי כברירת מחדל; וגם מתג במסך המעצב): טוען אריחי מפה ברמת זום עמוקה יותר ומקטין אותם, כך שתמונות הלוויין והרחובות חדות יותר. צורך בערך פי 4 הורדות מפה לכל תמונה.

## 2.8.1

- 🏷️ **New name: "Rain & Weather Radar Israel".** The plugin shows an Israeli weather forecast and radar, so the name now says so. Nothing else changes: the package name `homebridge-windy-camera`, your settings and your cameras stay the same.
- 🏷️ **שם חדש: "Rain & Weather Radar Israel".** הפלאגין מציג תחזית ומכ״ם של ישראל, ולכן השם אומר את זה עכשיו. שום דבר אחר לא משתנה: שם החבילה `homebridge-windy-camera`, ההגדרות והמצלמות שלכם נשארים אותו דבר.

## 2.8.0

- 🔎 **Address search** in the settings screen: type any address and press *Find*, and the exact point is saved as your location.
- 🔭 **Close-up camera:** a second, zoomed-in camera on the same place (`closeUp.enabled`, also in the designer screen). Off by default.
- 📍 **Extra locations (up to 3):** `extraLocations` in All settings. Each location is its own camera and, if you want, its own sensors. Off by default.
- ℹ️ Each extra camera is paired separately in Apple Home (same PIN) and uses CPU for its own pictures. Nothing changes unless you turn them on.
- 🔎 **חיפוש כתובת** במסך ההגדרות: כותבים כל כתובת ולוחצים *חפש*, והנקודה המדויקת נשמרת כמיקום.
- 🔭 **מצלמה קרובה:** מצלמה שנייה, מוגדלת, על אותו מקום (`closeUp.enabled`, וגם במסך המעצב). כבויה כברירת מחדל.
- 📍 **מיקומים נוספים (עד 3):** `extraLocations` ב"כל ההגדרות". כל מיקום הוא מצלמה נפרדת ואם רוצים גם חיישנים משלו. כבוי כברירת מחדל.
- ℹ️ כל מצלמה נוספת מוצמדת בנפרד ב‑Apple Home (אותו PIN) וצורכת מעבד לתמונות שלה. שום דבר לא משתנה אם לא מפעילים.

## 2.7.1

- 🎨 **New icon.** A radar with rings, a sweep and green/yellow/orange rain echoes behind a rain cloud, so it is clear at a glance that this is a rain radar.
- 🎨 **אייקון חדש.** מכ״ם עם טבעות, קרן סריקה והדי גשם בירוק/צהוב/כתום מאחורי ענן גשם, כך שרואים מיד שזה מכ״ם גשם.

## 2.7.0

- ✅ **Many more cities.** The city list now has about 80 Israeli cities and towns (all the big cities plus the north, south, centre, Sharon and Judea areas). Anything not on the list still works with "custom" + latitude/longitude.
- ✅ **הרבה יותר ערים.** רשימת הערים כוללת עכשיו כ‑80 ערים ויישובים בישראל (כל הערים הגדולות, הצפון, הדרום, המרכז, השרון ויהודה). מקום שאינו ברשימה עדיין עובד עם "מותאם אישית" + קווי אורך ורוחב.
- ✅ **Israeli radar option.** New setting `map.radarSource`: `rainviewer` (default, same as before) or `ims` – the radar of the Israel Meteorological Service, sharper over Israel and updated every 5 minutes. Works with the satellite / streets / dark / topo map styles and the animated loop (not with the Windy style). The data is the Service's public radar; the credit "Radar © Israel Meteorological Service" is drawn on the picture.
- ✅ **Rain confirmation by the Israeli radar.** New setting `weather.radarSource` (`rainviewer` default / `ims`) for the radar echo check. `radarRadiusPx` now means roughly kilometres for both sources.
- ✅ Both options are in the designer screen too. Nothing changes unless you pick them.
- ✅ **אפשרות למכ״ם הישראלי.** הגדרה חדשה `map.radarSource`: `rainviewer` (ברירת מחדל, כמו קודם) או `ims` – מכ״ם השירות המטאורולוגי הישראלי, חד יותר מעל ישראל ומתעדכן כל 5 דקות. עובד עם סגנונות המפה לוויין / רחובות / כהה / טופוגרפי ועם לולאת האנימציה (לא עם סגנון Windy). הנתונים הם המכ״ם הציבורי של השירות, והקרדיט "Radar © Israel Meteorological Service" מצויר על התמונה.
- ✅ **אישור גשם לפי המכ״ם הישראלי.** הגדרה חדשה `weather.radarSource` (`rainviewer` ברירת מחדל / `ims`) לבדיקת ההד. `radarRadiusPx` משמעותו עכשיו בערך קילומטרים בשני המקורות.
- ✅ שתי האפשרויות מופיעות גם במסך המעצב. שום דבר לא משתנה בלי שבוחרים אותן.

## 2.6.0

- ✅ **Steadier rain sensor.** New `weather.rainHoldReadings` (default 1 = same as before): the sensor turns off only after N dry readings in a row, so it no longer flickers on/off during scattered showers.
- ✅ **Radar looks at more than one picture.** New `weather.radarFrames` (default 1 = same as before, max 3): rain counts if any of the newest radar frames shows an echo near you. Radar pictures are 10 minutes apart and showers are patchy, so one picture often misses them.
- ✅ The weather line in the log now also shows the radar result (`radar echo=true/false`) whenever radar confirmation is on, so it is easy to see why the sensor did what it did.
- ✅ **חיישן גשם יציב יותר.** אפשרות חדשה `weather.rainHoldReadings` (ברירת מחדל 1 = כמו קודם): החיישן יכבה רק אחרי N קריאות יבשות ברצף, ולכן לא יידלק ויכבה שוב ושוב בממטרים מפוזרים.
- ✅ **המכ״ם בודק יותר מתמונה אחת.** אפשרות חדשה `weather.radarFrames` (ברירת מחדל 1 = כמו קודם, עד 3): גשם נספר אם באחת מתמונות המכ״ם האחרונות יש הד לידך. תמונות המכ״ם רחוקות 10 דקות זו מזו וממטרים הם נקודתיים, ולכן תמונה אחת מפספסת אותם לא פעם.
- ✅ שורת מזג האוויר בלוג מציגה עכשיו גם את תוצאת המכ״ם (`הד מכ״ם=true/false`) כשאימות המכ״ם פעיל, כדי להבין למה החיישן פעל כפי שפעל.
- ℹ️ Nothing changes unless you change these settings. / שום דבר לא משתנה אם לא משנים את ההגדרות.

## 2.5.10

- 📢 **A new look for the community links** – a fresh banner at the top of the settings screen and in the guide, led by the **Apple Home Israel WhatsApp channel** (new plugins and updates are posted there first), plus the WhatsApp community, the Facebook group and page, and Telegram. Nothing changes in how the plugin works.
- 📢 **עיצוב חדש לקישורי הקהילה** – באנר חדש בראש מסך ההגדרות ובמדריך, ובמרכזו **ערוץ הוואטסאפ של בית חכם – Apple Home Israel** (פלאגינים חדשים ועדכונים מתפרסמים שם קודם), ולצידו הקהילה בוואטסאפ, הקבוצה והדף בפייסבוק והטלגרם. בפעולת הפלאגין לא השתנה כלום.

## 2.5.9

- 📰 **What's new, right in the settings screen** – after every update, the settings screen shows a "What's new" box with the latest changes in English and Hebrew. The release notes in Homebridge UI now also carry the links to the Apple Home Israel WhatsApp community and channel. Nothing changes in how the plugin works.
- 📰 **מה חדש – ישר במסך ההגדרות** – אחרי כל עדכון מופיעה במסך ההגדרות תיבת "מה חדש" עם השינויים האחרונים, באנגלית ובעברית. גם הערות העדכון ב‑Homebridge UI כוללות עכשיו את הקישורים לקהילה ולערוץ של בית חכם – Apple Home Israel בוואטסאפ. בפעולת הפלאגין לא השתנה כלום.

## 2.5.8

- 💬 **Join the Apple Home Israel community on WhatsApp** – links to the WhatsApp community and channel now appear at the top of the settings screen and in the guide. Get help with setup, ask questions and be the first to hear about new plugins and updates. Nothing changes in how the plugin works.
- 💬 **הצטרפו לקהילת בית חכם – Apple Home Israel בוואטסאפ** – קישורים לקהילה ולערוץ בוואטסאפ מופיעים עכשיו בראש מסך ההגדרות ובמדריך. מקבלים עזרה בהתקנה, שואלים שאלות ושומעים ראשונים על פלאגינים חדשים ועדכונים. בפעולת הפלאגין לא השתנה כלום.

## 2.5.7

- ✅ **Node.js 26 support** – the plugin is now marked compatible with Node 26 in Homebridge UI. No code changes.
- ✅ **תמיכה ב‑Node.js 26** – הפלאגין מסומן עכשיו כתואם ל‑Node 26 ב‑Homebridge UI. אין שינוי בקוד, והעדכון בטוח לחלוטין.

## 2.5.6

- New versions are published to npm straight from GitHub (verified, with provenance). Nothing changes in the plugin itself.
- גרסאות חדשות מתפרסמות ל‑npm ישירות מ‑GitHub (מאומת, עם מקור מוצהר). בפלאגין עצמו לא השתנה כלום.

