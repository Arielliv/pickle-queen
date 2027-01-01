<a name="english"></a>

# Pickle Queen · מלכת החמוצים

[**Play in your browser**](https://arielliv.github.io/pickle-queen/) · [How it works](#how-it-works) · [Run locally](#run-locally) · [עברית](#hebrew)

Pickle Queen is a Hebrew arcade game inspired by the Israeli classic *Falafel King* (מלך הפלאפל). You're running a seaside pickle bar with one jar and two seats. How many orders can you serve before three hungry guests walk out?

[![The chef holds up a jar of pickles for four guests at a seaside bar](docs/assets/cover.webp)](https://arielliv.github.io/pickle-queen/)

## How to play

1. Tap **למשחק** (Play). The first guest gives you 26 seconds to learn the controls.
2. Pick the vegetables shown in one guest's speech bubble, in any order. Tap **ביטול** (Undo) to remove the last one.
3. Tap the jar or **לכבוש!** (Pickle!) and wait for the lid to close.
4. When the jar says **מוכן!** (Ready!), tap the guest who ordered it. You can start the next order while they eat.

Each guest has a countdown. Orange means they're getting impatient. Red means 30% or less of their time remains. A guest who leaves hungry costs you one heart. There is no order limit. Each round starts with three hearts.

After four deliveries, new guests order three vegetables. After eight, one seat at a time starts asking for four. After twelve, every new guest wants four. Seats turn over faster and the wait gets shorter until everyone arriving after the 32nd delivery gives you just four seconds. Guests already at the bar keep their original countdowns.

## Scoring and high scores

Each order earns 1,000 points. Its speed bonus starts at 100 and drops by one every 200 milliseconds the guest waits, down to zero. The counter shows your orders and points throughout the round.

When the last heart is gone, enter a nickname and tap **שמירת השיא** to publish your best score, or tap **משחק נוסף** to play again. The trophy button opens the top ten. Nicknames are public and case-insensitive. Friends who choose the same nickname share one record. The browser remembers the last nickname you saved on that device.

## How it works

The game runs in the browser using HTML, CSS, and vanilla JavaScript. All game assets ship with the static site. The leaderboard and aggregate usage counters use a backend. Gameplay works without either service.

[The results screen](docs/results.js) calls a [Cloudflare Worker](leaderboard/worker.mjs) over HTTPS. The Worker checks the nickname and score components with the same [scoring rules](docs/scoring.js) as the browser. A [D1 database](leaderboard/schema.sql) keeps each nickname's best score and the time it was reached. Ties go to the earlier submission. The service rate-limits submissions. Players report their own results, so this is a friendly competition without verified accounts or authoritative replays.

### Private usage report

The [browser](docs/analytics.js) encrypts each event with the public key before sending it. The [Worker](leaderboard/worker.mjs) accepts fixed-size ciphertext at a write-only endpoint. D1 stores encrypted events. The [local report](leaderboard/stats.cjs) decrypts and validates them, then calculates daily totals in Israel time. Cloudflare administrators can see traffic volume and manage stored records. A visit is a visible page load. Every new round counts as a start, including replays. Resuming a paused game does not add a start. The play rate counts visits with at least one start. A finished round reaches the results screen. Average score, orders and active time use finished rounds only.

Last-visit and last-play dates stay in browser storage. The encrypted event includes the current date and a frequency category. Daily visitor and player counts estimate distinct browsers. The lifetime counts sum first visits and first plays. Clearing storage or using another device can count someone again. Blocked or failed requests can cause undercounts. Analytics records no nickname, IP address or persistent identifier in D1.

On the Mac with the matching private key and an authenticated Cloudflare CLI, double-click [Stats.command](Stats.command) on macOS or run `npm run stats` from the project root. This refreshes `reports/index.html` and `reports/daily.csv` under `~/Library/Application Support/Pickle Queen/`, outside the repository. Keep a secure backup of the private key. Cloudflare access alone cannot recover the report. The report contains a 14-day chart and all daily totals. Use `npm run stats -- --local` for a separate local snapshot. Run `node tests/analytics.cjs` with the local game and Worker running to test the counters.

### Game loop and order matching

[`docs/game.js`](docs/game.js) uses `requestAnimationFrame` to advance a shared game clock by the elapsed milliseconds between frames. Every guest has an individual deadline on that clock. Pausing freezes both the deadlines and the pickling process. Switching away from the tab automatically pauses the game.

The jar progresses through `fill` → `mix` → `ready`. The game compares sorted copies of the selected vegetables and the requested ingredients, so the order of taps doesn't matter. Pickling takes 1.05 seconds. The guest's clock keeps ticking during that time, so a last-second order is only safe once it's served.

The two seats update independently. A guest can take a bite, chew, smile, and leave while another guest is still waiting. After the loss of the last heart, the game waits for the last reaction to finish before changing screens.

### Rendering, input, and sound

| Technology | Role in the game |
| --- | --- |
| [HTML](docs/index.html) and inline SVG | Native buttons handle taps and clicks. Hebrew language and right-to-left direction are set on the document. SVG symbols supply the controls and hearts. |
| [CSS](docs/style.css) | Aspect-ratio media queries arrange the vegetables beside the jar on phones and across the counter on wide screens. Safe-area insets keep controls clear of screen edges. |
| WebP sprites and CSS keyframes | Swapping portraits changes each guest's expression. Keyframes animate entrances, chewing, exits, bubbling brine, and the lid. The game respects the device's reduced-motion setting. |
| Web Animations API | The game measures the positions of the tapped vegetable, jar, and guest to calculate flight paths for the current screen size. |
| Web Audio API and HTML audio | Oscillators generate short feedback sounds. A separate audio element loops the [soundtrack](docs/assets/bar.mp3). One mute control handles both. |

## Run locally

With Python 3 installed, run this command from the repository root. No build or package installation is needed to play.

```sh
python3 -m http.server 8143 --directory docs --bind 127.0.0.1
```

Open [the local game](http://127.0.0.1:8143/). If you have npm installed, `npm start` runs the same command.

### Optional local leaderboard

With the game running, start a local copy of the Worker in a second terminal. The local game uses port 8789 and leaves the public board untouched.

```sh
cd leaderboard
npx wrangler@4 d1 execute pickle-queen-rankings --local --file=schema.sql --yes
npx wrangler@4 dev --local --port 8789
```

Run `node tests/leaderboard.cjs` from the repository root to check two independent browser sessions against the local database.

## Test with Playwright

Keep the server running and open a second terminal. The tests use Node.js 20 or newer, npm, and an installed copy of Google Chrome by default.

```sh
npm ci
npm test
```

On macOS or Linux, these commands run the same tests in WebKit.

```sh
npx playwright install webkit
WEBKIT=1 npm test
```

- [Reaction tests](tests/reactions.cjs) check changes in patience, timeouts, pausing mid-pickle, last-second service, and happy departures.
- [Difficulty tests](tests/difficulty.cjs) simulate 44 deliveries, check that each countdown stays fair, and cover mixed order sizes, expired jars and restarting.
- [Gameplay tests](tests/game.cjs) serve ten orders and then run out of hearts across four viewport sizes. They also check undo, incorrect deliveries, retries, and Hebrew interface text.

Set `GAME_URL` to run the tests against a deployed site instead of the local server.

## Deployment

GitHub Pages publishes [`docs/`](docs/) from the `main` branch. To host the game elsewhere, publish the contents of that directory and update the `og:image` URL in [`index.html`](docs/index.html) for link previews.

Deploy the leaderboard separately with `npx wrangler@4 deploy` from the `leaderboard` directory. For a new installation, create a D1 database, set its binding in [wrangler.jsonc](leaderboard/wrangler.jsonc), apply `schema.sql` remotely, and set the game origin in `worker.mjs` and Worker URL in `docs/api.js`.

## Author

**Ariel Livshits** · [LinkedIn](https://www.linkedin.com/in/ariel-livshits-b11b95142) · [GitHub](https://github.com/Arielliv)

The bundled Rubik typeface is distributed under the [SIL Open Font License](docs/assets/Rubik-LICENSE.txt).

---

<a name="hebrew"></a>

<div dir="rtl" lang="he">

# מלכת החמוצים

[**למשחק בדפדפן**](https://arielliv.github.io/pickle-queen/) · [English](#english)

״מלכת החמוצים״ הוא משחק ארקייד בעברית בהשראת הקלאסיקה הישראלית *מלך הפלאפל*. את מנהלת בר חמוצים מול הים עם צנצנת אחת ושני מקומות ישיבה. כמה הזמנות תספיקי להגיש לפני ששלושה סועדים יעזבו רעבים?

## איך משחקים?

1. לחצי על **למשחק**. להזמנה הראשונה יש לך 26 שניות, כדי שתוכלי להכיר את המשחק.
2. בחרי את הירקות שמופיעים בבועה של אחד הסועדים. הסדר לא משנה. לחצי על **ביטול** כדי להוציא את הירק האחרון שהוספת.
3. לחצי על הצנצנת או על **לכבוש!** וחכי שהמכסה ייסגר.
4. כשמופיע הכיתוב **מוכן!**, לחצי על הסועד שהזמין את הירקות. בזמן שהוא אוכל, את כבר יכולה להתחיל להכין את ההזמנה הבאה.

לכל סועד יש שעון משלו. כשהסבלנות מתחילה להיגמר, המד הופך לכתום. כשנשארים 30% מהזמן או פחות, הוא הופך לאדום. כל סועד שעוזב רעב עולה לך בלב אחד. אין הגבלה על מספר ההזמנות. בכל סיבוב מתחילים עם שלושה לבבות.

אחרי ארבע הגשות הסועדים החדשים מזמינים שלושה ירקות. אחרי שמונה הגשות מתחילות להופיע הזמנות של ארבעה ירקות במושב אחד בכל פעם. אחרי 12 הגשות כל סועד חדש מזמין ארבעה ירקות. המושבים מתפנים מהר יותר וזמן ההמתנה מתקצר בהדרגה. אחרי 32 הגשות כל סועד חדש מחכה ארבע שניות בלבד. זמן ההמתנה של מי שכבר יושב בבר לא משתנה.

## ניקוד וטבלת השיאים

כל הזמנה שווה 1,000 נקודות. בונוס המהירות מתחיל ב־100 נקודות ויורד בנקודה אחת בכל חמישית שנייה של המתנה, עד לאפס. מספר ההזמנות והניקוד מוצגים לאורך כל המשחק.

אחרי אובדן הלב האחרון אפשר להזין כינוי וללחוץ על **שמירת השיא**, או לבחור **משחק נוסף**. כפתור הגביע מציג את עשרת השיאים המובילים. הכינויים גלויים לכולם. אם שני שחקנים בוחרים באותו כינוי, נשמר רק השיא הגבוה מביניהם. אין הבדל בין אותיות גדולות לקטנות. הדפדפן זוכר את הכינוי האחרון שנשמר במכשיר.

## איך המשחק עובד?

המשחק רץ בדפדפן וכתוב ב־HTML, ב־CSS וב־JavaScript ללא ספריות חיצוניות. כל קובצי המשחק כלולים באתר הסטטי. טבלת השיאים וספירת הפעילות משתמשות בשרת. אפשר לשחק גם בלעדיו.

[מסך התוצאות](docs/results.js) פונה ל־[Cloudflare Worker](leaderboard/worker.mjs) דרך HTTPS. השרת בודק את הכינוי ואת מרכיבי הניקוד לפי [אותם כללים](docs/scoring.js) שבהם משתמש הדפדפן. [מסד הנתונים מסוג D1](leaderboard/schema.sql) שומר לכל כינוי את השיא ואת מועד השגתו. במקרה של שוויון, מי ששמר קודם מקבל עדיפות. השרת מגביל את קצב השליחה. התחרות מיועדת לחברים ומסתמכת על התוצאות שהדפדפן מדווח, ללא אימות זהות או שחזור של מהלך המשחק.

### דוח פעילות פרטי

[הדפדפן](docs/analytics.js) מצפין כל אירוע במפתח הציבורי לפני השליחה. [השרת](leaderboard/worker.mjs) מאפשר רק שליחה של אירועים מוצפנים בגודל קבוע. מסד הנתונים שומר את האירועים המוצפנים. [הדוח המקומי](leaderboard/stats.cjs) מפענח ובודק את הנתונים ומחשב סיכומים יומיים לפי שעון ישראל. מנהלי חשבון Cloudflare יכולים לראות את נפח התעבורה ולנהל את הרשומות המוצפנות. טעינת דף גלוי נספרת ככניסה. כל התחלה של סיבוב חדש נספרת, גם במשחק חוזר. המשך מהשהיה לא מוסיף סיבוב. שיעור הכניסות שהובילו למשחק מבוסס על כניסות שבהן התחיל לפחות סיבוב אחד. ממוצעי הניקוד, ההזמנות וזמן המשחק מבוססים רק על סיבובים שהגיעו למסך התוצאות.

תאריכי הכניסה והמשחק האחרונים נשמרים בדפדפן בלבד. האירוע המוצפן כולל את התאריך הנוכחי וסיווג של תדירות השימוש. מספרי המבקרים והשחקנים הם אומדן לפי דפדפנים. מעבר מכשיר או מחיקת נתונים עלולים לגרום לספירה חוזרת. חסימת בקשות או תקלות ברשת עלולות לגרום לספירת חסר. נתוני הפעילות במסד הנתונים אינם כוללים כינויים, כתובות IP או מזהים קבועים.

במחשב המק שבו שמור המפתח הפרטי ושיש בו חיבור לחשבון Cloudflare אפשר ללחוץ פעמיים על [Stats.command](Stats.command) במק או להריץ <code dir="ltr">npm run stats</code> מתיקיית הפרויקט. הפעולה מעדכנת את <code>reports/index.html</code> ואת <code>reports/daily.csv</code> בתיקייה <code dir="ltr">~/Library/Application Support/Pickle Queen/</code> מחוץ לפרויקט. חשוב לגבות את המפתח הפרטי במקום מאובטח. גישה לחשבון Cloudflare לבדה אינה מאפשרת שחזור של הדוח. הדוח כולל גרף של 14 הימים האחרונים ואת כל הסיכומים היומיים. לבדיקת נתונים מקומיים בלבד יש להריץ <code dir="ltr">npm run stats -- --local</code>. כשהמשחק והשרת המקומי פועלים, אפשר לבדוק את הספירה באמצעות <code dir="ltr">node tests/analytics.cjs</code>.

### לולאת המשחק והתאמת ההזמנות

הקוד בקובץ [`docs/game.js`](docs/game.js) משתמש ב־`requestAnimationFrame` כדי לקדם את שעון המשחק לפי מספר אלפיות השנייה שחלפו בין תמונה לתמונה. לכל סועד נקבע מועד אחרון להגשה לפי השעון הזה. השהיית המשחק עוצרת גם את הספירה לאחור וגם את תהליך הכבישה. מעבר ללשונית אחרת משהה את המשחק אוטומטית.

הצנצנת עוברת בין שלושה מצבים — מילוי (`fill`), כבישה (`mix`) ומוכנות להגשה (`ready`). המשחק ממיין עותקים של שתי רשימות הירקות, זו שבצנצנת וזו שבהזמנה, ומשווה ביניהן. כך אפשר לבחור את הירקות בכל סדר. הכבישה נמשכת 1.05 שניות, ובזמן הזה השעון של הסועד ממשיך לרוץ. כדי לעמוד בזמן צריך גם להספיק להגיש.

כל מקום ישיבה מתעדכן בנפרד. סועד אחד יכול לנגוס, ללעוס, לחייך ולעזוב בזמן שהשני עדיין מחכה. אחרי אובדן הלב האחרון, המשחק מחכה לסיום התגובה של הסועד לפני המעבר למסך הבא.

### תצוגה, קלט וצליל

| טכנולוגיה | תפקיד במשחק |
| --- | --- |
| [HTML](docs/index.html) ו־SVG | כפתורי הדפדפן מגיבים למגע וללחיצות עכבר. שפת המסמך היא עברית וכיוון הכתיבה מימין לשמאל. סמלי הכפתורים והלבבות מצוירים ב־SVG. |
| [CSS](docs/style.css) | הפריסה משתנה לפי היחס בין רוחב המסך לגובהו. בטלפון הירקות מסודרים משני צדי הצנצנת, ובמסך רחב הם פרוסים לאורך הדלפק. שוליים מותאמים למסך מרחיקים את הכפתורים מהמגרעת ומקצות התצוגה. |
| תמונות WebP והנפשות CSS | החלפת תמונות הפנים משנה את הבעות הסועדים. הנפשות מציגות את הכניסה לבר, הלעיסה, העזיבה, הבועות במי הכבישה וסגירת המכסה. המשחק מכבד את הגדרת הפחתת התנועה במכשיר. |
| Web Animations API | המשחק מודד את מיקום הירק שנבחר, הצנצנת והסועד כדי לחשב את מסלולי התנועה ביניהם בהתאם לגודל המסך. |
| Web Audio API ורכיב השמע של HTML | מתנדים מייצרים צלילי משוב קצרים. רכיב שמע נפרד משמיע את [מוזיקת המשחק](docs/assets/bar.mp3) בלולאה. כפתור אחד משתיק את שניהם. |

## הפעלה במחשב

במחשב שמותקן בו פייתון 3, הריצו את הפקודה הבאה מהתיקייה הראשית של הפרויקט. אין צורך בשלב בנייה או בהתקנת חבילות כדי לשחק.

<div dir="ltr">

```sh
python3 -m http.server 8143 --directory docs --bind 127.0.0.1
```

</div>

פתחו את [המשחק המקומי](http://127.0.0.1:8143/). אם מותקן אצלכם npm, אפשר להריץ את אותה פקודה באמצעות `npm start`.

### הפעלה מקומית של טבלת השיאים

בזמן שהמשחק רץ, אפשר להפעיל בחלון מסוף נוסף עותק מקומי של השירות. המשחק המקומי פונה ליציאה 8789 והבדיקות אינן משפיעות על הטבלה הציבורית.

<div dir="ltr">

```sh
cd leaderboard
npx wrangler@4 d1 execute pickle-queen-rankings --local --file=schema.sql --yes
npx wrangler@4 dev --local --port 8789
```

</div>

כדי לבדוק שמירת שיאים משני דפדפנים נפרדים, הריצו את הפקודה <code dir="ltr">node tests/leaderboard.cjs</code> מתיקיית הפרויקט הראשית.

## בדיקות באמצעות Playwright

השאירו את השרת פועל ופתחו חלון מסוף נוסף. הבדיקות דורשות Node.js בגרסה 20 ומעלה ו־npm. כברירת מחדל הן משתמשות בדפדפן גוגל כרום שמותקן במחשב.

<div dir="ltr">

```sh
npm ci
npm test
```

</div>

במערכות macOS ולינוקס אפשר להריץ את אותן בדיקות במנוע WebKit באמצעות הפקודות הבאות.

<div dir="ltr">

```sh
npx playwright install webkit
WEBKIT=1 npm test
```

</div>

- [בדיקות התגובות](tests/reactions.cjs) בוחנות את השינויים בסבלנות הסועדים, את סיום הזמן, את ההשהיה באמצע הכבישה, את ההגשה ברגע האחרון ואת העזיבה בשמחה.
- [בדיקות רמת הקושי](tests/difficulty.cjs) מדמות 44 הגשות ובודקות את זמני ההמתנה, ההזמנות בגדלים שונים, הצנצנות שזמן הגשתן עבר והתחלת סיבוב חדש.
- [בדיקות המשחק](tests/game.cjs) מדמות הגשת עשר הזמנות ואובדן שלושה לבבות בארבעה גדלי מסך. הן בודקות גם ביטול בחירה, הגשה לסועד הלא נכון, ניסיונות חוזרים ואת הטקסט בעברית בממשק.

כדי לבדוק את האתר שפורסם במקום את השרת המקומי, הגדירו את כתובת האתר במשתנה הסביבה `GAME_URL`.

## פרסום

השירות GitHub Pages מפרסם את תוכן התיקייה [`docs/`](docs/) מהענף `main`. כדי לארח את המשחק בשרת אחר, העלו אליו את תוכן התיקייה ועדכנו את הכתובת בשדה `og:image` בקובץ [`index.html`](docs/index.html) כדי שתמונת התצוגה המקדימה תופיע בשיתוף הקישור.

את טבלת השיאים מפרסמים בנפרד באמצעות <code dir="ltr">npx wrangler@4 deploy</code> מתיקיית <code>leaderboard</code>. בהתקנה חדשה יש ליצור מסד נתונים מסוג D1, לחבר אותו דרך [קובץ ההגדרות](leaderboard/wrangler.jsonc), להחיל עליו את <code>schema.sql</code> ולעדכן את כתובת האתר בקובץ <code>worker.mjs</code> ואת כתובת השירות בקובץ <code>docs/api.js</code>.

## יוצר המשחק

**אריאל ליבשיץ** · [לינקדאין](https://www.linkedin.com/in/ariel-livshits-b11b95142) · [גיטהאב](https://github.com/Arielliv)

הגופן רוביק המצורף למשחק מופץ לפי תנאי [רישיון הגופן הפתוח של SIL](docs/assets/Rubik-LICENSE.txt).

</div>
