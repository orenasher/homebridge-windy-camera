<p align="center"><img src="icon-512.png" width="120" alt=""></p>

# Rain & Weather Radar Israel (homebridge-windy-camera)

[![npm](https://img.shields.io/npm/v/homebridge-windy-camera)](https://www.npmjs.com/package/homebridge-windy-camera) [![downloads](https://img.shields.io/npm/dt/homebridge-windy-camera)](https://www.npmjs.com/package/homebridge-windy-camera) [![Donate](https://img.shields.io/badge/Donate-PayPal-blue?logo=paypal)](https://paypal.me/orenasher)

English | [עברית](#מדריך-בעברית)

A **fully standalone** Homebridge plugin that shows a live **Windy.com rain radar** as a camera in Apple Home, with the **current weather and forecast drawn on the picture**, and a **"is it raining right now?" sensor**.

No other plugin (no camera-ui), no external script, no manual files. Install it, pick your city, done.

<!-- community-links:start -->
<div align="center">

<a href="https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M"><img alt="Follow the WhatsApp channel" src="https://img.shields.io/badge/Follow%20the%20WhatsApp%20channel-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" height="64"></a>

<h3>Apple Home Israel · בית חכם</h3>

<b>New plugins, updates and smart-home tips – first on the WhatsApp channel</b><br>
<b>פלאגינים חדשים, עדכונים וטיפים לבית החכם – קודם כל בערוץ הוואטסאפ</b>

<a href="https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M"><b>👈 לחצו כאן ועקבו אחרי הערוץ בוואטסאפ 👉</b></a>

<a href="https://chat.whatsapp.com/CeHGsakbDbu6c12ygPSpp5"><img alt="WhatsApp community" src="https://img.shields.io/badge/WhatsApp%20community-128C7E?style=for-the-badge&logo=whatsapp&logoColor=white"></a>
<a href="https://www.facebook.com/share/g/1DbzBW7MWB/"><img alt="Facebook group" src="https://img.shields.io/badge/Facebook%20group-1877F2?style=for-the-badge&logo=facebook&logoColor=white"></a>
<a href="https://www.facebook.com/share/18DkzAx47R/"><img alt="Facebook page" src="https://img.shields.io/badge/Facebook%20page-0866FF?style=for-the-badge&logo=facebook&logoColor=white"></a>
<a href="https://t.me/homekitisrael"><img alt="Telegram" src="https://img.shields.io/badge/Telegram-229ED9?style=for-the-badge&logo=telegram&logoColor=white"></a>
<a href="https://www.instagram.com/homekitisrael"><img alt="Instagram" src="https://img.shields.io/badge/Instagram-E4405F?style=for-the-badge&logo=instagram&logoColor=white"></a>
<a href="https://www.tiktok.com/@homekitisrael"><img alt="TikTok" src="https://img.shields.io/badge/TikTok-000000?style=for-the-badge&logo=tiktok&logoColor=white"></a>

</div>
<!-- community-links:end -->

## Features

- Rain radar (or satellite / clouds / wind / temperature) of your area as a HomeKit camera – snapshot **and** live view
- Current weather + forecast on the image (Open-Meteo, free, no API key)
- **Choose where it appears** (8 positions), the **layout** (compact / card / detailed / banner / your own HTML) and the **theme** – and restyle everything with colors, size, opacity, fonts or your own CSS
- **Image quality** presets: low / medium / high / ultra (or exact width/height/JPEG quality)
- HomeKit **rain sensor** (motion / leak / occupancy / contact – your choice), optional outdoor **temperature** and **humidity** sensors
- **English by default, Hebrew optional** (`"language": "he"`), metric & imperial
- Fully covered by the normal Homebridge backup/restore – everything lives in `config.json`; nothing else to save

## Design templates & the visual settings screen

Open the plugin **Settings** in Homebridge UI: you get a designer with a **live preview** and a gallery of **12 ready-made templates** (Classic, Minimal, Frosted glass, Dark/Light banner, Neon, Sunset, Ocean, Forest, High contrast, Big (TV), Full forecast). Click a template, pick the position on a 3×3 grid, layout, theme, size and forecast days, the image quality and the sensors – then **Save**. The **All settings** button opens the full form (colors, fonts, custom CSS/HTML, Windy layer, intervals…). Anything you set yourself overrides the template.

In `config.json` this is simply `"template": "neon"` (ids: `classic` `minimal` `glass` `banner-dark` `banner-light` `neon` `sunset` `ocean` `forest` `high-contrast` `big-tv` `full-forecast`).

## Dependencies & requirements

**Independent:** this plugin needs **no other Homebridge plugin** (no homebridge-camera-ui) and **no external script or startup hook**. Everything runs inside the plugin.

What it does rely on:

| What | Needed? | Why / how to get it |
| --- | --- | --- |
| Homebridge 1.6+ and Node 18+ | required | – |
| `playwright-core` (npm) | installed automatically | controls the browser; the only dependency the plugin brings |
| **Chromium** on the Homebridge machine | **required** | takes the radar picture: `sudo apt install chromium` (Raspberry Pi OS / Debian / Ubuntu) |
| **ffmpeg** | needed for live view and sharper snapshots | `sudo apt install ffmpeg`, or the optional `ffmpeg-for-homebridge` package. Without it you still get still-image snapshots |
| `fonts-noto-color-emoji` | only for the emoji weather icons | `sudo apt install fonts-noto-color-emoji`, or turn icons off in the settings |
| Internet access to **windy.com** (radar) and **open-meteo.com** (weather, free, no API key) | required | if one is down, the last picture / last weather (up to 3 hours) keeps being shown |

## Installation

Homebridge UI → Plugins → search `homebridge-windy-camera` → Install. Then open the plugin **Settings**, choose your city and save. Restart Homebridge.

### Add the camera to Apple Home

By default the camera is published as a **separate accessory**: Homebridge UI → **Status** → **Unpaired Accessories** → *Windy Camera* → Setup, or in the Home app: **+ → Add Accessory → More options** and enter the same PIN as your Homebridge bridge. (Prefer it inside the bridge? Set *How to expose the camera* to "Inside the Homebridge bridge".)

The sensors are normal bridge accessories and appear in Home automatically after the restart.


> 📢 **Stay updated:** [follow the WhatsApp channel](https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M) for new plugins and updates first. Need help? Ask in the [WhatsApp community](https://chat.whatsapp.com/CeHGsakbDbu6c12ygPSpp5), the [Facebook group](https://www.facebook.com/share/g/1DbzBW7MWB/) or on [Telegram](https://t.me/homekitisrael). Also on [Instagram](https://www.instagram.com/homekitisrael) and [TikTok](https://www.tiktok.com/@homekitisrael).

## Configuration

Everything is available in the plugin Settings screen. Minimal config:

```json
{
  "platform": "WindyCamera",
  "name": "Rain Radar",
  "city": "כפר יונה"
}
```

Cities can be written in English (`Kfar Yona`) or Hebrew (`כפר יונה`). Custom location: set `"city": "מותאם אישית (הזן קווים ידנית)"` with `"lat"` and `"lon"` (and optionally `"locationName"`).

Full example:

```json
{
  "platform": "WindyCamera",
  "name": "Rain Radar",
  "language": "en",
  "city": "Kfar Yona",
  "quality": "high",
  "captureIntervalMs": 120000,
  "weather": { "units": "metric", "rainDetection": "both" },
  "overlay": {
    "position": "bottom-right",
    "layout": "detailed",
    "theme": "glass",
    "forecastDays": 3,
    "hourlyCount": 4,
    "scale": 1.2
  },
  "sensors": { "rain": true, "rainType": "motion", "temperature": true, "humidity": true },
  "streaming": { "enabled": true, "fps": 5 }
}
```

### Main options

| Option | Values | Default |
| --- | --- | --- |
| `language` | `en` (default) · `he` – language of the overlay, log messages and default names | `en` |
| `aspectRatio` | `16:9` · `4:3` · `13:9` (the old 1300×900 shape). **Use 16:9 to avoid black bars in the Home app** | `16:9` |
| `quality` | `low` · `medium` · `high` · `ultra` (2x sharpness, heavy). With 16:9: 960×540 · 1280×720 · 1600×900 · 1600×900 @2x | `high` |
| `width`, `height`, `jpegQuality` | override the preset (an explicit width/height wins over aspectRatio) | – |
| `captureIntervalMs` | ≥ 30000 | 120000 |
| `windyOverlay` | `radar` `satellite` `rain` `clouds` `wind` `temp` | `radar` |
| `zoom` | 3–12 | 9 |
| `template` | see ids above | `classic` |
| `overlay.position` | `top-left` `top-center` `top-right` `middle-left` `middle-right` `bottom-left` `bottom-center` `bottom-right` | `top-left` |
| `overlay.layout` | `compact` `card` `detailed` `banner` `custom` | `card` |
| `overlay.theme` | `dark` `light` `glass` `transparent` `custom` | `dark` |
| `overlay.scale` / `opacity` / `margin` / `borderRadius` | numbers | 1 / 0.85 / 24 / 16 |
| `overlay.textColor` / `backgroundColor` / `accentColor` / `fontFamily` | any CSS value | theme |
| `overlay.forecastDays` / `hourlyCount` | 0–5 / 0–8 | 3 / 0 |
| `overlay.show*` | City, FeelsLike, Humidity, Wind, RainStatus, Timestamp | all on |
| `overlay.icons` | emoji icons on/off | on |
| `sensors.rainType` | `motion` `leak` `occupancy` `contact` | `motion` |
| `weather.rainDetection` | `both` `precipitation` `weatherCode` | `both` |
| `weather.rainThresholdMm` | mm | 0.1 |
| `weather.rainConfirmReadings` | 1-6; rain must appear in this many consecutive refreshes before the sensor turns on (turns off immediately). Reduces false alerts | 2 |
| `cameraMode` | `external` `bridged` | `external` |

### Design it yourself

- **Colors/size:** `textColor`, `backgroundColor` (e.g. `rgba(0,0,0,.5)`), `accentColor`, `scale`, `fontFamily`.
- **Custom CSS:** the overlay is `#wc-overlay` with the classes `.wc-city .wc-icon .wc-temp .wc-desc .wc-stats .wc-rain .wc-row .wc-cell`. Example: `"customCss": "#wc-overlay{border:2px solid #fff} .wc-temp{font-size:70px}"`.
- **Own template:** `"layout": "custom"` and `"customHtml": "<b>{{city}}</b> {{icon}} {{temp}}{{unit}} – {{rain}}"`. Placeholders: `{{city}} {{icon}} {{temp}} {{unit}} {{desc}} {{feels}} {{humidity}} {{wind}} {{windUnit}} {{rain}} {{rainIcon}} {{time}} {{forecast}}`.

### The rain sensor

HomeKit has no "rain" sensor, so choose the type that suits you. **Motion** (notifications + automations: "when motion is detected → …") is the most flexible. Contact: *open* = raining. Rain is detected when Open-Meteo reports measured precipitation above the threshold **or** a rain/drizzle/shower/thunderstorm weather code (configurable).

## Map styles (colorful / satellite)

By default the picture is the Windy map (gray base). In the settings screen ("Map style") or via the `map` block you can pick a more colorful base instead:

| `map.style` | Look |
|---|---|
| `windy` | Windy website (default) |
| `satellite` | Satellite photo (Esri World Imagery) |
| `streets` | OpenStreetMap, colorful |
| `voyager` | Colorful street map (Esri World Street Map) |
| `dark` | Dark map (Esri Dark Gray) |
| `topo` | Topographic map |
| `custom` | Your own tile URL in `map.customTileUrl` (must contain `{z}`, `{x}`, `{y}`) |

Other options: `map.radar` (show rain radar), `map.radarColors` (`rainbow`, `twc`, `nexrad`, `titan`, `original`, `blue`, `meteored`, `darksky`), `map.radarOpacity`, `map.marker`, `map.attribution`.
Non-Windy styles use free map tiles plus RainViewer radar (max zoom 7, so the radar looks slightly softer than Windy). They need internet access to the tile servers; if no tiles load, the previous picture is kept and a warning is logged. Map credits are drawn on the image (can be turned off, please keep them where licenses require).

## New in 2.5 (everything is OFF by default - your current setup does not change)

Turn on only what you want, in the settings screen or JSON.

**More sensors** (`sensors.*`, each also has a `*Name`): `rainSoon` (rain expected within `weather.soonMinutes`, default 60), `storm` (thunderstorm code, gusts >= `stormGustKmh` 60, or >= `stormHeavyMm` 4 mm), `windy` (wind >= `windyKmh` 35), `uvHigh` (UV >= `uvHighIndex` 6). They use the same sensor type as the rain sensor (`rainType`).

**Confirm rain with the radar** - `weather.rainConfirm`: `none` (default), `radar` (rain only if the weather model **and** a radar echo at your location agree - fewer false alerts), `radarOnly` (radar echo only). Tune with `weather.radarRadiusPx` (default 2). If the radar can't be read, the weather model is used.

**Scattered showers (sensor flickers or misses rain):** set `weather.radarFrames` to 2-3 (rain counts if any of the newest radar pictures shows an echo near you) and `weather.rainHoldReadings` to 2-3 (the sensor turns off only after that many dry readings in a row, 10 min each). The log line shows `radar echo=true/false` so you can see what the radar said.

**Missed showers / the radar says dry but it rains:** (all off by default) set `weather.radarSource` to `map` to check the same radar you see in the picture; set `weather.lightRainMm` (try `0.2`, needs `rainConfirm: radar`) to count rain when the weather model reports that many mm even without a radar echo; turn on `weather.fastRefresh` to refresh every `weather.fastRefreshMinutes` (default 3) instead of every 10 minutes while it rains.

**Israeli radar:** set `map.radarSource` to `ims` to draw the Israel Meteorological Service radar (sharper over Israel, every 5 minutes) instead of RainViewer, and `weather.radarSource` to `ims` to use it for rain confirmation. Needs a non-Windy map style for the picture.

**Backup weather source** - `weather.fallback`: `metno` (default; if Open-Meteo is down the plugin uses MET Norway) or `none`.

**Animated radar in the live view** - `map.animation: true` (+ `animationFrames` 2-12, `animationFps` 1-10). Needs a non-Windy map style (e.g. `satellite`). Snapshots stay a still picture; the live view loops the last radar frames with the time shown.

**Clouds (infrared satellite)** - `map.clouds: true`, `map.cloudsOpacity`. Non-Windy styles only.

**Overlay extras** (`overlay.*`): `showSun` (sunrise/sunset), `showWindDir` (wind arrow), `showUv`, `autoTheme` (light theme turns dark at night).

## New in 2.10 (everything is OFF by default)

- **Address search for every extra location.** In the designer screen, *Extra locations (up to 3)*: add a location, type its address and press *Find*. Its camera and sensors then work from that exact point.
- **Sensors on the close-up camera.** `closeUp.sensors: true` (designer: *Also add rain / temperature sensors for the close-up*) gives the close-up camera its own sensors, using the same sensor settings as the main camera.
- The data limits still apply: the forecast grid is a few km and a radar pixel is about 600 m - 1 km, so an address is as exact as that data allows.

## New in 2.9 (everything is OFF by default)

- **A different map for each camera.** `closeUp.mapStyle` and `extraLocations[].mapStyle` (`satellite`, `streets`, `voyager`, `dark`, `topo`; empty = same as the main camera). For example: satellite on the main camera and *streets* (roads and street names) on the close-up. In the designer screen, *Close-up map style*.
- **Sharper map.** `map.sharpTiles: true` loads map tiles one zoom level deeper and scales them down, so the picture is crisper (about 4x the map downloads per picture). For even more detail raise `zoom` or set `quality` to `ultra`.

## New in 2.8 (everything is OFF by default)

- **Address search.** In the settings screen, type any address (street and city) and press *Find*: the exact point is saved as your location. Note that the radar picture itself is about 600 m per pixel, so an address is as exact as the data allows.
- **Close-up camera.** Turn on `closeUp.enabled` (designer screen: *Close-up camera*) for a second, zoomed-in camera on the same place. Pair it in Apple Home like the main camera (same PIN). It takes extra CPU; raise `closeUp.captureIntervalMs` if your Raspberry Pi is busy.
- **Extra locations (up to 3).** `extraLocations` in *All settings*: each one is its own camera and (optionally) its own rain / temperature sensors, for example another city or a family member's home.
- About 80 Israeli cities in the city list.
- **Sensor names.** Every sensor can be renamed (`sensors.rainName`, `temperatureName`, `humidityName`, `rainSoonName`, `stormName`, `windyName`, `uvHighName`), also from the *Sensor names* box in the settings screen. Sensors of the close-up camera and extra locations get the camera name after a dash.

## How it works

Every `captureIntervalMs` the plugin opens Windy's embedded map in headless Chromium, draws the weather card on top and saves one JPEG. HomeKit snapshots and the live view (ffmpeg → SRTP) serve that image. Weather comes from [Open-Meteo](https://open-meteo.com/). The plugin has no startup hooks and touches no files outside the Homebridge storage folder (`windy-camera/rain.jpg`).

## Upgrading from 1.x

Version 2 no longer needs **homebridge-camera-ui** or any helper script.

1. Update the plugin and restart Homebridge.
2. In camera-ui (port 8081) delete the old *Windy* camera, and in Apple Home remove the old camera accessory.
3. If the log mentions a *legacy startup hook*, delete the file it names: `sudo rm /etc/hb-service/homebridge/prestart.d/<file>`.
4. Add the new camera as described above. (Your `city`, `lat`, `lon`, `width`, `height`, `captureIntervalMs` and `chromiumPath` keep working as they are.)

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Black bars on the sides in the Home app | Set `aspectRatio` to `16:9` (and remove a custom `width`/`height` such as 1300×900) |
| Log: *Chromium was not found* | `sudo apt install chromium` or set `chromiumPath` |
| Image never updates | Check the log for `Capture failed`; the Pi needs internet access to windy.com |
| Squares instead of icons | `sudo apt install fonts-noto-color-emoji`, or set `overlay.icons` to off |
| Live view does not start | `sudo apt install ffmpeg`; check `streaming.enabled` |
| Hebrew letters look wrong | `sudo apt install fonts-dejavu fonts-noto-core` |
| Camera not in Unpaired Accessories | Restart Homebridge; make sure it is not already paired |

---

## Support

If this plugin saves you time, you can buy me a coffee: [paypal.me/orenasher](https://paypal.me/orenasher). Thank you!

# מדריך בעברית

תוסף **עצמאי לחלוטין** ל‑Homebridge: מכ״ם גשם של Windy.com כמצלמה באפל הום, עם **מזג האוויר העכשווי והתחזית על התמונה**, ו**חיישן "יורד גשם עכשיו?"**. בלי camera‑ui, בלי סקריפט חיצוני ובלי קבצים ידניים.

להפעלת הממשק בעברית (התחזית על התמונה, הודעות הלוג ושמות ברירת המחדל) הגדירו `"language": "he"`. ברירת המחדל היא אנגלית. מסך ההגדרות דו‑לשוני.

## מה יש בו

- מכ״ם גשם (או לווין / עננים / רוח / טמפרטורה) של האזור שלך – תמונה וגם צפייה חיה
- מזג אוויר עכשווי ותחזית על התמונה (Open‑Meteo – חינמי, בלי מפתח)
- **בחירת מיקום** התחזית על התמונה (8 מיקומים), **תבנית** (קומפקטי / כרטיס / מפורט / פס רחב / HTML משלך) ו**ערכת נושא**, ועיצוב מלא: צבעים, גודל, שקיפות, גופן, CSS משלך
- **איכות תמונה**: נמוכה / בינונית / גבוהה / אולטרה
- **חיישן גשם** ב‑HomeKit (תנועה / נזילה / נוכחות / מגע) + חיישני טמפרטורה ולחות חיצוניים אופציונליים
- עברית ואנגלית, מעלות צלזיוס או פרנהייט
- גיבוי ושחזור רגילים של Homebridge מכסים הכול – הכול נמצא ב‑`config.json`

## תבניות עיצוב ומסך הגדרות חזותי

ב‑Settings של התוסף ב‑Homebridge UI תמצאו מעצב עם **תצוגה מקדימה חיה** וגלריה של **12 תבניות מוכנות**. לוחצים על תבנית, בוחרים מיקום ברשת 3×3, פריסה, ערכת נושא, גודל, איכות וחיישנים, ושומרים. הכפתור **כל ההגדרות** פותח את הטופס המלא (צבעים, גופנים, CSS/HTML מותאם ועוד). כל מה שתגדירו בעצמכם גובר על התבנית. ב‑`config.json`: `"template": "neon"`.

## תלויות ודרישות

**עצמאי:** התוסף **לא צריך שום תוסף Homebridge אחר** (לא homebridge-camera-ui) ו**לא שום סקריפט חיצוני או hook בהפעלה**. הכול רץ בתוך התוסף.

ועל מה כן הוא נשען:

| רכיב | נחוץ? | למה ואיך מתקינים |
| --- | --- | --- |
| Homebridge 1.6 ומעלה, Node 18 ומעלה | חובה | – |
| `playwright-core` (npm) | מותקן אוטומטית | שולט בדפדפן; התלות היחידה שהתוסף מביא איתו |
| **Chromium** במחשב של Homebridge | **חובה** | מצלם את תמונת המכ״ם: `sudo apt install chromium` |
| **ffmpeg** | לצפייה חיה ולתמונות חדות יותר | `sudo apt install ffmpeg`, או החבילה האופציונלית `ffmpeg-for-homebridge`. בלעדיו עדיין מקבלים תמונה סטטית |
| `fonts-noto-color-emoji` | רק לאייקוני האימוג׳י של מזג האוויר | `sudo apt install fonts-noto-color-emoji`, או לכבות אייקונים בהגדרות |
| גישה לאינטרנט אל **windy.com** (מכ״ם) ו‑**open-meteo.com** (מזג אוויר, חינמי, בלי מפתח) | חובה | אם אחד לא זמין, מוצגים התמונה האחרונה ומזג האוויר האחרון (עד 3 שעות) |

## התקנה

Homebridge UI ← Plugins ← חפשו `homebridge-windy-camera` ← Install. פתחו **Settings**, בחרו עיר, שמרו, והפעילו מחדש.

**הוספה לאפל הום:** המצלמה מתפרסמת כאביזר נפרד. ב‑Homebridge UI: **Status ← Unpaired Accessories ← Windy Camera ← Setup**, או באפליקציית הבית: **+ ← הוסף אביזר ← אפשרויות נוספות** והזינו את אותו קוד PIN של ה‑Bridge. החיישנים מופיעים אוטומטית.


> 📢 **רוצים להתעדכן?** [עקבו אחרי ערוץ הוואטסאפ](https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M) – פלאגינים חדשים ועדכונים קודם כל שם. צריכים עזרה? שאלו ב[קהילת הוואטסאפ](https://chat.whatsapp.com/CeHGsakbDbu6c12ygPSpp5), ב[קבוצת הפייסבוק](https://www.facebook.com/share/g/1DbzBW7MWB/) או ב[טלגרם](https://t.me/homekitisrael). עקבו גם ב[אינסטגרם](https://www.instagram.com/homekitisrael) וב[טיקטוק](https://www.tiktok.com/@homekitisrael).

## סגנונות מפה (צבעוני / לוויין)

כברירת מחדל התמונה היא מפת Windy (רקע אפור). במסך ההגדרות ("סגנון מפה") או בבלוק `map` אפשר לבחור רקע צבעוני יותר: `satellite` (צילום לוויין), `streets` (רחובות צבעוני), `voyager` (צבעים רכים), `dark` (כהה), `topo` (טופוגרפי), או `custom` (כתובת אריחים משלך ב-`map.customTileUrl` עם `{z}` `{x}` `{y}`).
אפשרויות נוספות: `map.radar` (הצגת מכ״ם), `map.radarColors` (פלטת צבעי המכ״ם), `map.radarOpacity`, `map.marker`, `map.attribution`.
הסגנונות שאינם Windy משתמשים באריחי מפה חינמיים ובמכ״ם של RainViewer (זום מקסימלי 7, לכן המכ״ם מעט פחות חד מ-Windy) ודורשים גישה לאינטרנט. אם האריחים לא נטענים, התמונה הקודמת נשמרת ומופיעה אזהרה בלוג.

## עיצוב עצמי

- `overlay.position` – איפה התחזית תופיע על המצלמה (למשל `bottom-right`)
- `overlay.layout` – `compact` / `card` / `detailed` / `banner` / `custom`
- `overlay.theme`, `textColor`, `backgroundColor`, `accentColor`, `scale`, `opacity`, `fontFamily`
- `customCss` – CSS משלכם (האלמנט `#wc-overlay`)
- `layout: "custom"` + `customHtml` – תבנית משלכם עם `{{city}} {{icon}} {{temp}} {{desc}} {{rain}}` ועוד
- `quality` – `low` / `medium` / `high` / `ultra`

## חיישן הגשם

ב‑HomeKit אין חיישן גשם, לכן בוחרים סוג (`sensors.rainType`). **חיישן תנועה** הוא הגמיש ביותר להתראות ואוטומציות. גשם מזוהה לפי כמות משקעים שנמדדה או לפי קוד מזג אוויר של גשם/טפטוף/ממטרים/סופת רעמים (ניתן לשינוי ב‑`weather.rainDetection`).

**התראות שווא:** החיישן נדלק רק אחרי שהגשם דווח ב‑`weather.rainConfirmReadings` רענוני מזג אוויר רצופים (ברירת מחדל 2) וכבה מיד בקריאה יבשה הראשונה. אם עדיין יש התראות שווא, הגדירו `weather.rainDetection: "precipitation"` ו‑`weather.rainThresholdMm: 0.3`.

## חדש בגרסה 2.5 (הכול כבוי כברירת מחדל - ההגדרה הקיימת שלכם לא משתנה)

מפעילים רק מה שרוצים, במסך ההגדרות או ב‑JSON.

**חיישנים נוספים** (`sensors.*`, לכל אחד גם `*Name`): `rainSoon` (גשם צפוי בתוך `weather.soonMinutes`, ברירת מחדל 60 דקות), `storm` (קוד סופת רעמים, משבים מעל `stormGustKmh` 60, או מעל `stormHeavyMm` 4 מ״מ), `windy` (רוח מעל `windyKmh` 35), `uvHigh` (UV מעל `uvHighIndex` 6). הם באותו סוג חיישן כמו חיישן הגשם (`rainType`).

**אישור גשם במכ״ם** - `weather.rainConfirm`: `none` (ברירת מחדל), `radar` (גשם רק אם מודל מזג האוויר **וגם** ההד במכ״ם במיקום שלכם מסכימים - פחות התראות שווא), `radarOnly` (רק מכ״ם). כוונון: `weather.radarRadiusPx` (ברירת מחדל 2). אם אי אפשר לקרוא את המכ״ם משתמשים במודל.

**ממטרים מפוזרים (החיישן מהבהב או מפספס):** הגדירו `weather.radarFrames` ל‑2-3 (גשם נספר אם באחת מתמונות המכ״ם האחרונות יש הד לידכם) ו‑`weather.rainHoldReadings` ל‑2-3 (החיישן יכבה רק אחרי כמה קריאות יבשות ברצף, 10 דק׳ כל אחת). שורת הלוג מציגה `הד מכ״ם=true/false` כדי לראות מה המכ״ם אמר.

**פספוס ממטרים / המכ״ם יבש ובפועל יורד גשם:** (הכול כבוי כברירת מחדל) הגדירו `weather.radarSource` ל‑`map` כדי לבדוק את אותו מכ״ם שרואים בתמונה; הגדירו `weather.lightRainMm` (מומלץ `0.2`, דורש `rainConfirm: radar`) כדי לספור גשם כשהמודל מדווח על כמות כזו גם בלי הד במכ״ם; הפעילו `weather.fastRefresh` כדי לרענן כל `weather.fastRefreshMinutes` (ברירת מחדל 3) במקום כל 10 דקות בזמן גשם.

**המכ״ם הישראלי:** הגדירו `map.radarSource` ל‑`ims` כדי לצייר את מכ״ם השירות המטאורולוגי הישראלי (חד יותר מעל ישראל, כל 5 דקות) במקום RainViewer, ו‑`weather.radarSource` ל‑`ims` כדי להשתמש בו לאישור גשם. התמונה דורשת סגנון מפה שאינו Windy.

**מקור מזג אוויר גיבוי** - `weather.fallback`: `metno` (ברירת מחדל; אם Open-Meteo לא זמין עוברים ל‑MET Norway) או `none`.

**מכ״ם מונפש בצפייה חיה** - `map.animation: true` (+ `animationFrames` 2-12, `animationFps` 1-10). דורש סגנון מפה שאינו Windy (למשל `satellite`). תמונת התצוגה המקדימה נשארת סטטית; בצפייה החיה רצות לולאה של התמונות האחרונות עם שעה.

**עננים (לוויין אינפרא‑אדום)** - `map.clouds: true`, `map.cloudsOpacity`. רק בסגנונות שאינם Windy.

**תוספות לשכבת המידע** (`overlay.*`): `showSun` (זריחה/שקיעה), `showWindDir` (חץ כיוון רוח), `showUv`, `autoTheme` (ערכת נושא בהירה הופכת כהה בלילה).

## חדש בגרסה 2.10 (הכול כבוי כברירת מחדל)

- **חיפוש כתובת לכל מיקום נוסף.** במסך המעצב, *מיקומים נוספים (עד 3)*: מוסיפים מיקום, כותבים כתובת ולוחצים *חפש*. המצלמה והחיישנים שלו עובדים מהנקודה המדויקת הזאת.
- **חיישנים למצלמה הקרובה.** `closeUp.sensors: true` (במעצב: *הוסף גם חיישני גשם / טמפרטורה למצלמה הקרובה*) נותן למצלמה הקרובה חיישנים משלה, באותן הגדרות חיישנים של המצלמה הראשית.
- מגבלות הנתונים נשארות: רשת התחזית היא כמה ק״מ ופיקסל מכ״ם הוא כ‑600 מ׳ עד קילומטר, ולכן כתובת מדויקת כמו שהנתונים מאפשרים.

## חדש בגרסה 2.9 (הכול כבוי כברירת מחדל)

- **מפה שונה לכל מצלמה.** `closeUp.mapStyle` ו‑`extraLocations[].mapStyle` (`satellite`, `streets`, `voyager`, `dark`, `topo`; ריק = כמו המצלמה הראשית). למשל: לוויין במצלמה הראשית ו*רחובות* (כבישים ושמות רחובות) במצלמה הקרובה. במסך המעצב: *סגנון מפה למצלמה הקרובה*.
- **מפה חדה יותר.** `map.sharpTiles: true` טוען אריחי מפה ברמת זום עמוקה יותר ומקטין אותם, כך שהתמונה חדה יותר (בערך פי 4 הורדות מפה לכל תמונה). לעוד פירוט אפשר להעלות את `zoom` או לקבוע `quality` ל‑`ultra`.

## חדש בגרסה 2.8 (הכול כבוי כברירת מחדל)

- **חיפוש כתובת.** במסך ההגדרות כותבים כל כתובת (רחוב ועיר) ולוחצים *חפש*: הנקודה המדויקת נשמרת כמיקום. שימו לב שתמונת המכ״ם עצמה היא בערך 600 מטר לפיקסל, כך שהכתובת מדויקת כמו שהנתונים מאפשרים.
- **מצלמה קרובה.** מפעילים `closeUp.enabled` (במסך המעצב: *מצלמה קרובה*) לקבלת מצלמה שנייה, מוגדלת, על אותו מקום. מצמידים ב‑Apple Home כמו המצלמה הראשית (אותו PIN). היא צורכת עוד מעבד; הגדילו את `closeUp.captureIntervalMs` אם ה‑Raspberry Pi עמוס.
- **מיקומים נוספים (עד 3).** `extraLocations` ב"כל ההגדרות": כל אחד הוא מצלמה נפרדת ואפשר גם חיישני גשם / טמפרטורה משלו, למשל עיר אחרת או בית של בן משפחה.
- כ‑80 ערים בישראל ברשימת הערים.
- **שמות חיישנים.** אפשר לשנות שם לכל חיישן (`sensors.rainName`, `temperatureName`, `humidityName`, `rainSoonName`, `stormName`, `windyName`, `uvHighName`), גם מהתיבה *שמות החיישנים* במסך ההגדרות. חיישנים של המצלמה הקרובה ושל מיקומים נוספים מקבלים את שם המצלמה אחרי מקף.

## שדרוג מגרסה 1.x

גרסה 2 **לא צריכה** את camera‑ui ולא שום סקריפט.

1. עדכנו את התוסף והפעילו מחדש את Homebridge.
2. ב‑camera‑ui (פורט 8081) מחקו את מצלמת Windy הישנה, ובאפל הום הסירו את המצלמה הישנה.
3. אם בלוג מופיעה אזהרה על *legacy startup hook* – מחקו את הקובץ שהיא מציינת: `sudo rm /etc/hb-service/homebridge/prestart.d/<file>`.
4. הוסיפו את המצלמה החדשה כמתואר למעלה. ההגדרות הקיימות (`city`, `lat`, `lon`, `width`, `height`, `captureIntervalMs`, `chromiumPath`) ממשיכות לעבוד.

## פתרון בעיות

- *Chromium was not found* – `sudo apt install chromium`
- התמונה לא מתעדכנת – חפשו `Capture failed` בלוג; נדרש אינטרנט ל‑windy.com
- פסים שחורים בצדדים באפל הום – הגדירו `aspectRatio` ל‑`16:9` (והסירו `width`/`height` מותאמים כמו 1300×900)
- ריבועים במקום אייקונים – `sudo apt install fonts-noto-color-emoji` או כבו `overlay.icons`
- צפייה חיה לא עובדת – `sudo apt install ffmpeg`

## תמיכה

אם התוסף חוסך לך זמן, אפשר לקנות לי קפה: [paypal.me/orenasher](https://paypal.me/orenasher). תודה!

<!-- community-links-footer:start -->
## 📢 Community · קהילה

<div align="center">

<a href="https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M"><img alt="Follow the WhatsApp channel" src="https://img.shields.io/badge/Follow%20the%20WhatsApp%20channel-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" height="64"></a>

</div>

**English** – Join **Apple Home Israel**, Israel's Apple Home community. The best way to stay in the loop is the **WhatsApp channel**: new plugins, updates and smart-home tips are posted there first.

| | Where | |
|:--:|---|---|
| ![](https://img.shields.io/badge/WhatsApp-25D366?style=flat-square&logo=whatsapp&logoColor=white) | **WhatsApp channel** – news first ⭐ | **[Follow](https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M)** |
| ![](https://img.shields.io/badge/WhatsApp-128C7E?style=flat-square&logo=whatsapp&logoColor=white) | WhatsApp community – questions and help | [Join](https://chat.whatsapp.com/CeHGsakbDbu6c12ygPSpp5) |
| ![](https://img.shields.io/badge/Facebook-1877F2?style=flat-square&logo=facebook&logoColor=white) | Facebook group – Apple HomeKit Israel | [Join](https://www.facebook.com/share/g/1DbzBW7MWB/) |
| ![](https://img.shields.io/badge/Facebook-0866FF?style=flat-square&logo=facebook&logoColor=white) | Facebook page | [Like](https://www.facebook.com/share/18DkzAx47R/) |
| ![](https://img.shields.io/badge/Telegram-229ED9?style=flat-square&logo=telegram&logoColor=white) | Telegram channel | [Join](https://t.me/homekitisrael) |
| ![](https://img.shields.io/badge/Instagram-E4405F?style=flat-square&logo=instagram&logoColor=white) | Instagram | [Follow](https://www.instagram.com/homekitisrael) |
| ![](https://img.shields.io/badge/TikTok-000000?style=flat-square&logo=tiktok&logoColor=white) | TikTok | [Follow](https://www.tiktok.com/@homekitisrael) |

**עברית** – הצטרפו ל‑**בית חכם – Apple Home Israel**, קהילת הבית החכם של אפל בישראל. הדרך הכי טובה להתעדכן היא **ערוץ הוואטסאפ**: פלאגינים חדשים, עדכונים וטיפים מתפרסמים שם קודם.

| | איפה | |
|:--:|---|---|
| ![](https://img.shields.io/badge/WhatsApp-25D366?style=flat-square&logo=whatsapp&logoColor=white) | **ערוץ הוואטסאפ** – החדשות קודם כל ⭐ | **[עקבו](https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M)** |
| ![](https://img.shields.io/badge/WhatsApp-128C7E?style=flat-square&logo=whatsapp&logoColor=white) | הקהילה בוואטסאפ – שאלות ועזרה | [הצטרפו](https://chat.whatsapp.com/CeHGsakbDbu6c12ygPSpp5) |
| ![](https://img.shields.io/badge/Facebook-1877F2?style=flat-square&logo=facebook&logoColor=white) | הקבוצה בפייסבוק – Apple HomeKit ישראל | [הצטרפו](https://www.facebook.com/share/g/1DbzBW7MWB/) |
| ![](https://img.shields.io/badge/Facebook-0866FF?style=flat-square&logo=facebook&logoColor=white) | הדף בפייסבוק | [לייק](https://www.facebook.com/share/18DkzAx47R/) |
| ![](https://img.shields.io/badge/Telegram-229ED9?style=flat-square&logo=telegram&logoColor=white) | ערוץ הטלגרם | [הצטרפו](https://t.me/homekitisrael) |
| ![](https://img.shields.io/badge/Instagram-E4405F?style=flat-square&logo=instagram&logoColor=white) | אינסטגרם | [עקבו](https://www.instagram.com/homekitisrael) |
| ![](https://img.shields.io/badge/TikTok-000000?style=flat-square&logo=tiktok&logoColor=white) | טיקטוק | [עקבו](https://www.tiktok.com/@homekitisrael) |
<!-- community-links-footer:end -->
