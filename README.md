<a name="english"></a>

# Pickle Queen · מלכת החמוצים

[**Play in your browser**](https://arielliv.github.io/pickle-queen/) · [How it works](#how-it-works) · [Run locally](#run-locally) · [עברית](#hebrew)

Pickle Queen is a Hebrew arcade game inspired by the Israeli classic *Falafel King* (מלך הפלאפל). You're running a seaside pickle bar with one jar and two seats. Can you serve eight orders before three hungry guests walk out?

[![The chef holds up a jar of pickles for four guests at a seaside bar](docs/assets/cover.webp)](https://arielliv.github.io/pickle-queen/)

## How to play

1. Tap **למשחק** (Play). The first guest gives you 26 seconds to learn the controls.
2. Pick the vegetables shown in one guest's speech bubble, in any order. Tap **ביטול** (Undo) to remove the last one.
3. Tap the jar or **לכבוש!** (Pickle!) and wait for the lid to close.
4. When the jar says **מוכן!** (Ready!), tap the guest who ordered it. You can start the next order while they eat.

Each guest has a countdown. Orange means they're getting impatient. Red means 30% or less of their time remains. A guest who leaves hungry costs you one heart. Each retry adds five seconds per order, up to 20 extra seconds.

## How it works

The game runs entirely in the browser using HTML, CSS, and vanilla JavaScript. The browser renders the scene as layered images and buttons. All assets ship with the game, so deployment requires only a static file server.

### Game loop and order matching

[`docs/game.js`](docs/game.js) uses `requestAnimationFrame` to advance a shared game clock by the elapsed milliseconds between frames. Every guest has an individual deadline on that clock. Pausing freezes both the deadlines and the pickling process. Switching away from the tab automatically pauses the game.

The jar progresses through `fill` → `mix` → `ready`. The game compares sorted copies of the selected vegetables and the requested ingredients, so the order of taps doesn't matter. Pickling takes 1.05 seconds. The guest's clock keeps ticking during that time, so a last-second order is only safe once it's served.

The two seats update independently. A guest can take a bite, chew, smile, and leave while another guest is still waiting. After the final order or the loss of the last heart, the game waits for the last reaction to finish before changing screens.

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
- [Gameplay tests](tests/game.cjs) play through wins and losses across four viewport sizes. They also check undo, incorrect deliveries, retries, and Hebrew interface text.

Set `GAME_URL` to run the tests against a deployed site instead of the local server.

## Deployment

GitHub Pages publishes [`docs/`](docs/) from the `main` branch. To host the game elsewhere, publish the contents of that directory and update the `og:image` URL in [`index.html`](docs/index.html) for link previews.

## Author

**Ariel Livshits** · [LinkedIn](https://www.linkedin.com/in/ariel-livshits-b11b95142) · [GitHub](https://github.com/Arielliv)

The bundled Rubik typeface is distributed under the [SIL Open Font License](docs/assets/Rubik-LICENSE.txt).

---

<a name="hebrew"></a>

<div dir="rtl" lang="he">

# מלכת החמוצים

[**למשחק בדפדפן**](https://arielliv.github.io/pickle-queen/) · [English](#english)

״מלכת החמוצים״ הוא משחק ארקייד בעברית בהשראת הקלאסיקה הישראלית *מלך הפלאפל*. את מנהלת בר חמוצים מול הים עם צנצנת אחת ושני מקומות ישיבה. תספיקי להגיש שמונה הזמנות לפני ששלושה סועדים יעזבו רעבים?

## איך משחקים?

1. לחצי על **למשחק**. להזמנה הראשונה יש לך 26 שניות, כדי שתוכלי להכיר את המשחק.
2. בחרי את הירקות שמופיעים בבועה של אחד הסועדים. הסדר לא משנה. לחצי על **ביטול** כדי להוציא את הירק האחרון שהוספת.
3. לחצי על הצנצנת או על **לכבוש!** וחכי שהמכסה ייסגר.
4. כשמופיע הכיתוב **מוכן!**, לחצי על הסועד שהזמין את הירקות. בזמן שהוא אוכל, את כבר יכולה להתחיל להכין את ההזמנה הבאה.

לכל סועד יש שעון משלו. כשהסבלנות מתחילה להיגמר, המד הופך לכתום. כשנשארים 30% מהזמן או פחות, הוא הופך לאדום. כל סועד שעוזב רעב עולה לך בלב אחד. בכל ניסיון חוזר תקבלי עוד חמש שניות לכל הזמנה, עד לתוספת של 20 שניות.

## איך המשחק עובד?

המשחק כולו רץ בדפדפן וכתוב ב־HTML, ב־CSS וב־JavaScript ללא ספריות חיצוניות. הדפדפן מציג את הדמויות, הירקות והכפתורים בשכבות. כל קובצי המשחק כלולים באתר, כך שדי בשרת קבצים סטטיים כדי להפעיל אותו.

### לולאת המשחק והתאמת ההזמנות

הקוד בקובץ [`docs/game.js`](docs/game.js) משתמש ב־`requestAnimationFrame` כדי לקדם את שעון המשחק לפי מספר אלפיות השנייה שחלפו בין תמונה לתמונה. לכל סועד נקבע מועד אחרון להגשה לפי השעון הזה. השהיית המשחק עוצרת גם את הספירה לאחור וגם את תהליך הכבישה. מעבר ללשונית אחרת משהה את המשחק אוטומטית.

הצנצנת עוברת בין שלושה מצבים — מילוי (`fill`), כבישה (`mix`) ומוכנות להגשה (`ready`). המשחק ממיין עותקים של שתי רשימות הירקות, זו שבצנצנת וזו שבהזמנה, ומשווה ביניהן. כך אפשר לבחור את הירקות בכל סדר. הכבישה נמשכת 1.05 שניות, ובזמן הזה השעון של הסועד ממשיך לרוץ. כדי לעמוד בזמן צריך גם להספיק להגיש.

כל מקום ישיבה מתעדכן בנפרד. סועד אחד יכול לנגוס, ללעוס, לחייך ולעזוב בזמן שהשני עדיין מחכה. אחרי ההזמנה האחרונה או אובדן הלב האחרון, המשחק מחכה לסיום התגובה של הסועד לפני המעבר למסך הבא.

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
- [בדיקות המשחק](tests/game.cjs) מדמות ניצחון והפסד בארבעה גדלי מסך. הן בודקות גם ביטול בחירה, הגשה לסועד הלא נכון, ניסיונות חוזרים ואת הטקסט בעברית בממשק.

כדי לבדוק את האתר שפורסם במקום את השרת המקומי, הגדירו את כתובת האתר במשתנה הסביבה `GAME_URL`.

## פרסום

השירות GitHub Pages מפרסם את תוכן התיקייה [`docs/`](docs/) מהענף `main`. כדי לארח את המשחק בשרת אחר, העלו אליו את תוכן התיקייה ועדכנו את הכתובת בשדה `og:image` בקובץ [`index.html`](docs/index.html) כדי שתמונת התצוגה המקדימה תופיע בשיתוף הקישור.

## יוצר המשחק

**אריאל ליבשיץ** · [לינקדאין](https://www.linkedin.com/in/ariel-livshits-b11b95142) · [גיטהאב](https://github.com/Arielliv)

הגופן רוביק המצורף למשחק מופץ לפי תנאי [רישיון הגופן הפתוח של SIL](docs/assets/Rubik-LICENSE.txt).

</div>
