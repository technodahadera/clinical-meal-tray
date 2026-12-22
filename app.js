import { foods as F } from "./food.js";
import { RelayPeer } from "./relay.js";
import { joinSecret, createPair, validInvite } from "./secure.js";
const $ = (s) => document.querySelector(s),
  main = $("main"),
  dlg = $("dialog"),
  base = location.origin + location.pathname,
  teacher = location.search === "?teacher",
  project = location.search === "?screen",
  [code, secret, pub] = location.hash.slice(1).split("."),
  invite = { code, secret, pub, demo: location.hash.endsWith(".demo") },
  live = !!validInvite(invite),
  key = "tray-v1-" + (teacher ? "host" : live ? code : "practice"),
  read = () => JSON.parse(sessionStorage.getItem(key) || "null"),
  esc = (x) =>
    String(x ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;"),
  btn = (label, a, c = "") =>
    `<button class="${c}" data-a="${a}">${label}</button>`,
  go = (s, a) => btn(s, a, "btn"),
  tag = (s, c = "") => `<span class="badge ${c}">${s}</span>`,
  panel = (s) => `<section class="panel">${s}</section>`,
  row = (s) => `<div class="row">${s}</div>`,
  cases = [
    [
      "החלמה לאחר ניתוח",
      "הנער עבר ניתוח בעקבות פציעה. גופו נמצא בתהליך החלמה ושיקום רקמות ותיאבונו מעט ירוד.",
      "יש לספק חומרי גלם לבנייה ולתיקון רקמות לצד אנרגיה לתהליכי ההחלמה.",
      "הרכיבו ארוחה מגוונת שתתאים לתקופת ההחלמה.",
      "השוו מעדן מועשר בחלבון למקור חלבון אחר. כמה חלבון יש בכל מנה? מה תבחרו בהתחשב בתיאבון שלו?",
      "האם השוויתם את המנות שתגישו או רק את המספרים על האריזה?",
    ],
    [
      "התאוששות לאחר מאמץ",
      "הספורטאי סיים פעילות גופנית ממושכת והזיע במהלכה. כעת הוא מתאושש ומתכונן להמשך היום.",
      "עזרו לו לחדש את מאגרי הגליקוגן ולספק נוזלים וחומרי בניין להתאוששות.",
      "הרכיבו ארוחה ושתייה. הסבירו מה יסייע לחדש מאגרים, מה יתמוך בתיקון רקמות וכיצד תתייחסו להזעה.",
      "חבר הציע להגיש ביצה בלבד. על איזה צורך היא עונה ומה כדאי להוסיף? הסתמכו על נתון אחד לפחות.",
      "מה ההבדל בין התפקיד של הלחם לתפקיד של המים?",
    ],
    [
      "קושי בעיכול ובספיגה",
      "לנער יש סיסטיק פיברוזיס ואי־ספיקה של הלבלב. הוא מתקשה לעכל חלק מרכיבי המזון ומקבל טיפול באנזימי לבלב.",
      "במקרה זה הצוות קבע שיש צורך בתזונה מגוונת ועשירה באנרגיה וברכיבי תזונה, ללא הגבלת שומן.",
      "הרכיבו ארוחה ושתייה והסבירו מה תפקידם של השומנים ואילו רכיבים נוספים היא מספקת.",
      "מה עוד צריך לקרות כדי שהגוף יוכל לנצל את הרכיבים? התייחסו לטיפול שכבר נקבע בתיק.",
      "מה ההבדל בין שומן במזון לבין הרכיבים שהגוף הצליח לספוג?",
    ],
  ],
  tests = ["שומנים", "חלבונים", "עמילן", "סוכרים"],
  results = ["זוהה", "לא זוהה", "תוצאה לא ברורה"],
  steps = ["התיק שלנו", "הרכבת המגש", "נימוק ושליחה"],
  stages = ["הצטרפות", "חקר והרכבה", "נימוק ושליחה", "הצגת תוצרים", "מסקנה"],
  reasonQ =
    "הסבירו את בחירת המזונות במגש וכיצד הם מתאימים לצורכי המטופל. יישמו את הידע התזונתי שלמדתם בשיעור.",
  legacyQs = [
    "מה המטופל צריך עכשיו? ציינו פרט מהתיק.",
    "מה מספקים המזונות שבחרתם וכיצד הגוף ישתמש ברכיבים?",
    "האם נדרש מענה נוסף? התייחסו לשאלת החקר בתיק.",
  ],
  fresh = () => ({
    page: 0,
    q: {},
    ans: [""],
    compare: [],
    rev: 0,
    v: 2,
  }),
  empty = () => ({ lab: {}, phase: 0, manual: false }),
  start = () => ({
    ...fresh(),
    ...empty(),
    id: joinSecret(),
    n: 0,
    c: -1,
    gen: 0,
  });
function answersOf(s) {
  let a = s?.ans;
  if (typeof a === "string") return [a];
  if (!Array.isArray(a) || !a.length) return [""];
  return a.map((x) => String(x ?? ""));
}
function promptsOf(s) {
  return answersOf(s).length === 3 ? legacyQs : [reasonQ];
}
function migrateStudent(s) {
  if (!s || typeof s !== "object") return start();
  if (s.v !== 2) {
    if (s.page >= 3) s.page = 2;
    else if (s.page === 2) s.page = 1;
    let old = answersOf(s);
    s.ans = old.length === 3 ? [old.filter((x) => x.trim()).join("\n")] : [old[0] || ""];
    s.v = 2;
  }
  s.page = [0, 1, 2].includes(s.page) ? s.page : 0;
  s.q = s.q && typeof s.q === "object" ? s.q : {};
  s.ans = answersOf(s).length === 3 ? answersOf(s) : [answersOf(s)[0] || ""];
  if (s.v === 2 && s.ans.length === 3)
    s.ans = [s.ans.filter((x) => x.trim()).join("\n")];
  s.compare = Array.isArray(s.compare) ? s.compare : [];
  s.rev = Number.isSafeInteger(s.rev) ? s.rev : 0;
  return s;
}
function migrateHost(h) {
  if (!h || typeof h !== "object") return h;
  for (let t of Object.values(h.teams || {})) {
    t.q = t.q && typeof t.q === "object" ? t.q : {};
    t.ans = answersOf(t);
    if (t.page === 3) t.page = 2;
    else if (t.page === 2 && t.v !== 2) t.page = 1;
    t.page = [0, 1, 2].includes(t.page) ? t.page : 0;
  }
  return h;
}
let H = teacher ? migrateHost(read()) : null,
  S = teacher ? start() : migrateStudent(read() || start()),
  peer,
  conn,
  online = false,
  joined = false,
  ended = false,
  links = {},
  filter = 0,
  query = "",
  pending,
  screen,
  selection = [],
  hidden = false,
  show = false,
  noticeTimer,
  redrawTimer,
  saveTimer;
function save() {
  try {
    if (!ended) sessionStorage.setItem(key, JSON.stringify(teacher ? H : S));
  } catch {
    toast("השמירה במכשיר אינה זמינה. השאירו את הדף פתוח");
  }
}
function toast(t) {
  clearTimeout(noticeTimer);
  $("output").textContent = t;
  noticeTimer = setTimeout(() => ($("output").textContent = ""), 4200);
}
function modal(title, html) {
  dlg.innerHTML = `<div class="row between"><h2>${title}</h2>${btn("סגירה ×", "close")}</div>${html}`;
  dlg.showModal();
  dlg.scrollTop = 0;
}
function hero(title, body, action) {
  return `<section class="hero"><div class="hero-copy"><div class="eyebrow">המחלקה לתזונה קלינית &nbsp; / &nbsp; ${teacher ? "עמדת המדריך" : "אתגר הסיום"}</div><h1>${title}</h1><p>${body}</p>${action}</div><img src="cover.webp" alt="מגשי הארוחה במחלקה"></section>`;
}
function cards(active = false) {
  return (
    '<div class="three">' +
    cases
      .map(([t], i) => {
        let el = active ? "button" : "article";
        return `<${el} class="patient panel" ${active ? 'data-a="choose:' + i + '"' : ""}><img src="${i + 1}.webp" alt="מטופל 0${i + 1}"><div><span class="eyebrow">תיק 0${i + 1} ${active ? " · לבחירה ←" : ""}</span><h3>${t}</h3></div></${el}>`;
      })
      .join("") +
    "</div>"
  );
}
function info(i) {
  let [t, a, b, c, d] = cases[i];
  return `${tag("תיק מטופל 0" + (i + 1))}<h2>${t}</h2><p>${a}</p><h3>הנחיות הצוות המטפל</h3><p>${b}</p><h3>המשימה שלכם</h3><p>${c}</p><div class="hint">שאלת חקר · ${d}</div>`;
}
function needbar() {
  let [t, , b, c] = cases[S.c];
  return `<aside class="needbar panel"><div class="row between"><div>${tag("תיק 0" + (S.c + 1))}<h3>${t}</h3></div><img class="avatar" src="${S.c + 1}.webp" alt=""></div><p><b>צורכי המטופל:</b> ${b}</p><p><b>המשימה:</b> ${c}</p><details><summary>פרטי התיק המלאים</summary>${info(S.c)}</details></aside>`;
}
function pager() {
  let back =
      S.page > 0
        ? btn("→ חזרה", "back", "ghost")
        : '<span class="pager-slot"></span>',
    fwd =
      S.page < steps.length - 1
        ? go("המשך ←", "fwd")
        : '<span class="pager-slot"></span>';
  return `<div class="pager row between">${back}<span class="muted">שלב ${S.page + 1} מתוך ${steps.length} · ${steps[S.page]}</span>${fwd}</div>`;
}
const pic = (i, m = "") =>
    `<span data-i="${i}" class="pic ${m}" style="background-position:${(i % 5) * 25}% ${Math.floor(i / 5) * 25}%" role="img" aria-label="${F[i].name}"></span>`,
  round = (n) => Math.round(n * 10) / 10,
  drink = (i) => +i === 0 || +i === 12,
  ids = (s) => Object.keys(s.q).map(Number),
  mac = (v) =>
    '<div class="mac">' +
    v
      .map(
        (n, j) =>
          `<div><b>${round(n)} ג׳</b><small>${["חלבון", "פחמימות", "שומן"][j]}</small></div>`,
      )
      .join("") +
    "</div>",
  macros = (v) =>
    `<small class="macros">${round(v[0])} חלבון · ${round(v[1])} פחמ׳ · ${round(v[2])} שומן</small>`;
function tray(s, edit = false) {
  let list = ids(s);
  return (
    `<div class="tray">${list.map((i) => `<div>${pic(i)}${F[i].name}<br>${s.q[i]} × ${F[i].size}</div>`).join("")}${list.some((i) => !drink(i)) ? "" : tag("הוסיפו מזון")}${list.some(drink) ? "" : tag("הוסיפו שתייה")}</div>` +
    (edit
      ? list
          .map(
            (i) =>
              `<div class="row between line"><strong>${F[i].name}</strong>${row(btn("− ½", "minus:" + i) + s.q[i] + btn("+ ½", "plus:" + i) + btn("הסרה", "remove:" + i))}</div>`,
          )
          .join("")
      : "") +
    (list.length
      ? "<small>סך הרכיבים במגש · אומדן</small>" +
        mac(
          [0, 1, 2].map((j) =>
            list.reduce((r, i) => r + F[i].v[j] * s.q[i], 0),
          ),
        )
      : "")
  );
}
function findings(i, lab = S.lab) {
  return tests.map((t, j) => {
    let a = lab[i + "-" + j];
    return a
      ? t +
          " · " +
          results
            .flatMap((r, k) => (a[k] ? [r + " (" + a[k] + ")"] : []))
            .join(" / ")
      : "";
  });
}
function detail(i) {
  let f = F[i],
    a = findings(i);
  return `${pic(i)}<h3>${f.name} · ${f.size}</h3>${f.note}${mac(f.v)}<small>אומדן למנה · ${f.src.map((id) => `<a href="https://fdc.nal.usda.gov/food-details/${id}/nutrients" target="_blank" rel="noopener">USDA ${id}</a>`).join(" + ")}</small><div class="hint">${a.some(Boolean) ? a.map((t, j) => t || tests[j] + " · אין ממצא כיתתי").join("<br>") : "אין ממצא כיתתי"}</div>${row(go(S.q[i] ? "הוספת מנה נוספת" : "הוספה למגש", "add:" + i) + (S.q[i] ? btn("הסרה מהמגש", "remove:" + i) : "") + btn(S.compare.includes(i) ? "✓ להסרה מההשוואה" : "להשוואה", "compare:" + i))}`;
}
function qty(i) {
  return S.q[i]
    ? row(
        btn("−", "minus:" + i) +
          `<b class="qty">${S.q[i]}</b>` +
          btn("+", "plus:" + i) +
          btn("הסרה", "remove:" + i),
      )
    : row(
        btn("＋ הוספה למגש", "add:" + i, "on") +
          btn(S.compare.includes(i) ? "✓ השוואה" : "השוואה", "compare:" + i),
      );
}
function grid() {
  return (
    F.map((f, i) => {
      let lab = findings(i).some(Boolean);
      if (
        !f.name.includes(query) ||
        (filter === 1 && !lab) ||
        (filter === 2 && drink(i)) ||
        (filter === 3 && !drink(i))
      )
        return "";
      return `<article class="panel food"><button data-a="detail:${i}">${pic(i)}${f.name}<br><small>${f.size}${lab ? " · נבדק" : ""}</small>${macros(f.v)}</button>${qty(i)}</article>`;
    }).join("") || "אין מזונות מתאימים. נסו חיפוש אחר."
  );
}
function shop() {
  return (
    needbar() +
    `<div class="shop"><div>${panel(row('<input id="query" aria-label="חיפוש מזון" placeholder="חיפוש מזון…" value="' + esc(query) + '">' + ["הכול", "נבדק בכיתה", "מזון", "שתייה"].map((t, i) => btn(t, "filter:" + i, filter === i ? "on" : "")).join("")) + "<small>לחצו על תמונה לנתוני המנה. הוסיפו או הסירו מזון ישירות מהכרטיס. להשוואה סמנו שני מזונות.</small>" + (S.compare.length ? row(S.compare.map((i) => btn(F[i].name + " ×", "compare:" + i)).join("") + (S.compare.length === 2 ? go("הצגת השוואה", "showCompare") : "")) : ""))}<div class="grid">${grid()}</div></div><aside class="side panel"><h3>המגש שלנו</h3>${tray(S, true)}${S.c === 0 ? "<p>זכרו להשוות את המעדן המועשר למקור חלבון אחר.</p>" : ""}<small>אפשר לחזור לתיק המטופל בכל רגע בלי לאבד את המגש.</small></aside></div>`
  );
}
function report(s, reveal = true, n = "") {
  let ans = answersOf(s),
    prompts = promptsOf(s);
  return (
    `<h2>${n}תיק 0${s.c + 1} · ${cases[s.c][0]}</h2>${tray(s)}` +
    (reveal
      ? ans
          .map(
            (a, i) =>
              "<b>" + (prompts[i] || reasonQ) + "</b><p>" + esc(a) + "</p>",
          )
          .join("")
      : "")
  );
}
function intro() {
  let call =
    "צוותי התזונה הקלינית, הגיע הרגע ליישם את הידע שרכשתם! שלושת המטופלים ממתינים למענה שלכם. לרשותכם תיקי המטופלים, ממצאי מעבדת המזון ומאגר מידע תזונתי. המשימה שלכם היא להרכיב ארוחה המתאימה לצורכי המטופל ולהסביר את בחירתכם.";
  if (live && !S.n)
    return (
      hero(
        "הצטרפות לחדר " + code,
        "בחרו את מספר הצוות שקיבלתם מהמדריך. טאבלט אחד לכל צוות.",
        row(
          '<select id="num" aria-label="מספר צוות">' +
            Array.from(
              { length: 40 },
              (_, i) =>
                '<option value="' + (i + 1) + '">צוות ' + (i + 1) + "</option>",
            ).join("") +
            "</select>" +
            go("הצטרפות", "join"),
        ),
      ) + cards()
    );
  let choose = S.picking || (!live && S.started);
  return (
    hero(
      "מגש בהזמנה רפואית",
      call,
      choose
        ? "בחרו את התיק שקיבלתם מהמדריך"
        : !live
          ? go("פתיחת תיק המטופל ←", "begin") +
            '<p><small style="color:white">לפעילות כיתתית סרקו את קוד המדריך</small></p>'
          : S.phase
            ? go("פתיחת תיק המטופל ←", "begin")
            : "הצטרפתם בהצלחה · ממתינים לפתיחת התיקים",
    ) + cards(choose)
  );
}
function student() {
  if (!S.started || S.c < 0 || S.picking) return intro();
  let pre =
    (S.note ? '<div class="hint">מהמדריך · ' + esc(S.note) + "</div>" : "") +
    (S.closed ? '<div class="hint warn">ההגשות סגורות כעת</div>' : "");
  if (S.done || S.pending)
    return (
      pre +
      panel(
        "<h2>" +
          (S.done
            ? live
              ? "המגש של צוות " + S.n + " התקבל"
              : "התרגול הושלם"
            : "ממתינים לאישור קבלה…") +
          "</h2><p>בחרו נציג להצגה של דקה</p>" +
          report(S) +
          (live
            ? S.done
              ? btn(S.fix ? "נשלחה בקשת תיקון" : "בקשת תיקון", "fix")
              : btn("ניסיון שליחה נוסף", "retry")
            : btn("חזרה לעריכה", "edit")),
      )
    );
  let nav =
    '<nav class="strip row">' +
    steps
      .map((t, i) =>
        btn(
          t + (i === 1 ? " (" + ids(S).length + ")" : ""),
          "page:" + i,
          S.page === i ? "btn" : "",
        ),
      )
      .join("") +
    "</nav>";
  return (
    pre +
    nav +
    pager() +
    [
      S.page === 0 &&
        panel(
          `<div class="portrait"><img src="${S.c + 1}.webp" alt="המטופל"><div>${info(S.c)}${go("להרכבת המגש ←", "page:1")}</div></div>`,
        ),
      S.page === 1 && shop(),
      S.page === 2 &&
        panel(
          '<div class="reason"><h2>נימוק קבוצתי</h2><div class="reason-grid"><div>' +
            `<label>${reasonQ}<textarea rows="6" maxlength="700" id="ans0">${esc(answersOf(S)[0])}</textarea></label>` +
            row(
              btn("→ חזרה להרכבת המגש", "back") +
                go(live ? "שליחת המגש למדריך" : "סיום התרגול", "submit"),
            ) +
            "</div><div>" +
            needbar() +
            tray(S) +
            "</div></div></div>",
        ),
    ][S.page]
  );
}
function ready(s) {
  let list = ids(s);
  return !list.some((i) => !drink(i))
    ? "הוסיפו מזון לצד השתייה"
    : !list.some(drink)
      ? "מה ילווה את הארוחה? בחרו משקה"
      : "";
}
function goPage(i) {
  if (i === 2 && ready(S)) {
    toast(ready(S));
    i = 1;
  }
  S.page = i;
}
function studentAction(a, i) {
  switch (a) {
    case "join":
      S.n = +$("#num").value;
      send();
      toast(online ? "ממתינים לשיבוץ…" : "ממתינים לחיבור למדריך…");
      return;
    case "begin":
      S.started = true;
      if (S.c === -1) S.picking = true;
      break;
    case "choose":
      S.c = i;
      S.picking = false;
      S.page = 0;
      break;
    case "page":
      goPage(i);
      break;
    case "back":
      S.page = Math.max(0, S.page - 1);
      break;
    case "fwd":
      goPage(Math.min(steps.length - 1, S.page + 1));
      break;
    case "detail":
      return modal(
        "נתוני המנה",
        detail(i) +
          "<small>הבדיקה מעידה על זיהוי בתנאי הניסוי. היא אינה מודדת גרמים.</small>",
      );
    case "filter":
      filter = i;
      break;
    case "compare":
      if (S.compare.includes(i)) S.compare = S.compare.filter((x) => x !== i);
      else S.compare = [...S.compare.slice(-1), i];
      dlg.close();
      paint();
      if (S.compare.length < 2) return;
    case "showCompare":
      return modal(
        "השוואת מנות",
        '<div class="two">' +
          S.compare.map((j) => "<div>" + detail(j) + "</div>").join("") +
          "</div>",
      );
    case "add":
    case "plus":
    case "minus":
    case "remove": {
      let q =
        (S.q[i] || 0) + { add: 1, plus: 0.5, minus: -0.5, remove: -100 }[a];
      if (q > 0) S.q[i] = Math.min(20, q);
      else delete S.q[i];
      if (a === "add") toast(F[i].name + " · נוסף למגש");
      break;
    }
    case "submit": {
      if (ready(S)) {
        toast(ready(S));
        S.page = 1;
        break;
      }
      let text = answersOf(S)[0].trim();
      if (!text) {
        $("#ans0")?.focus();
        return toast("כתבו נימוק לפני השליחה");
      }
      if (S.closed) return toast("ההגשות סגורות");
      S.ans = [text];
      S.pending = live;
      S.done = !live;
      break;
    }
    case "edit":
      S.done = false;
      S.page = 2;
      break;
    case "retry":
      send();
      return;
    case "help":
      S.help = true;
      toast("בקשת העזרה סומנה");
      break;
    case "fix":
      S.fix = true;
      break;
    case "reset":
      if (confirm("להתחיל תרגול מחדש?")) {
        sessionStorage.removeItem(key);
        location.reload();
      }
      return;
    default:
      return;
  }
  dlg.close();
  S.rev++;
  save();
  send();
  paint();
  if (["page", "back", "fwd", "begin", "choose", "submit"].includes(a))
    scrollTo(0, 0);
}
const teams = () => Object.values(H.teams),
  joinURL = () =>
    base +
    "#" +
    H.code +
    "." +
    H.secret +
    "." +
    H.pub +
    (H.demo ? ".demo" : "");
function qr() {
  let q = qrcode(0, "M");
  q.addData(joinURL());
  q.make();
  return (
    '<div class="qr">' +
    q.createSvgTag(4, 16) +
    "<h3>חדר " +
    H.code +
    " · " +
    teams().length +
    " צוותים</h3></div>"
  );
}
function stepLabel(t) {
  if (t.done) return "הוגש";
  let p = t.page === 3 ? 2 : t.page;
  return steps[p] || steps[0];
}
function board() {
  if (!H)
    return (
      hero(
        "עמדת המדריך",
        "מגש בהזמנה רפואית · 10–15 דקות · 4–5 תלמידים לצוות. פתחו חדר חדש והשאירו לשונית זו פתוחה. הקרינו לכיתה רק את חלון ההקרנה.",
        row(go("פתיחת חדר והצגת QR", "new") + btn("הדגמה במחשב זה", "demo")),
      ) +
      cards() +
      panel(
        "<h3>לפני שמתחילים</h3>הכינו טאבלט לכל צוות, מחשב ומקרן. הורידו קובץ CSV מהמעבדה לתזונה קלינית או המשיכו עם נתוני המנות בלבד. כל צוות יקבל תיק, ירכיב מגש ויגיש ארוחה עם נימוק. אין צורך במזון אמיתי.",
      )
    );
  let all = teams(),
    done = all.filter((t) => t.done);
  return (
    panel(
      `<div class="row between"><h2>חדר ${H.code} · ${stages[H.phase]}</h2>${row(go("מצב הקרנה", "project") + btn("קוד הצטרפות", "qr") + btn("העתקת קישור", "copy") + btn("סיום חדר", "end"))}</div>${row(tag(all.length + " הצטרפו") + tag(done.length + " הגישו", "ok") + tag(all.filter((t) => t.help || t.fix).length + " בקשות", "warn") + btn("ממצאי המעבדה · " + Object.keys(H.lab).length, "lab") + btn(H.closed ? "פתיחת הגשות" : "סגירת הגשות", "lock"))}`,
    ) +
    (!H.phase
      ? `<div class="two">${panel(qr())}${panel("<h2>הכנת החדר</h2><h3>1 · ממצאי הכיתה</h3>" + row(btn("ייבוא מהמעבדה", "lab") + btn("הזנה ידנית", "manual")) + "<p>ללא ממצאים התלמידים ייעזרו בנתוני המנות.</p><h3>2 · חלוקת התיקים</h3>" + row(btn("חלוקה מאוזנת", "auto", !H.manual ? "on" : "") + btn("בחירה בהנחיה", "pickMode", H.manual ? "on" : "")) + "<p>אפשר לשנות שיבוץ בלחיצה על כרטיס הצוות.</p>" + go("התחלת האתגר · 8 דקות", "next"))}</div>`
      : panel(
          row(
            (H.phase < 4
              ? go("לשלב הבא · " + stages[H.phase + 1], "next")
              : "") +
              btn(H.pause != null ? "המשך" : "השהיה", "pause") +
              btn("הוספת דקה", "more") +
              btn("הצגת מסקנה", "summary"),
          ) + '<div id="alarm"></div>',
        )) +
    (done.length
      ? panel(
          "<h3>מגשים שהוגשו · סמנו אחד או שניים מאותו תיק</h3>" +
            row(
              done
                .sort((a, b) => a.c - b.c)
                .map((t) =>
                  btn(
                    (selection.includes(t.n) ? "✓ " : "") +
                      "תיק 0" +
                      (t.c + 1) +
                      " / צוות " +
                      t.n,
                    "select:" + t.n,
                    selection.includes(t.n) ? "on" : "",
                  ),
                )
                .join(""),
            ) +
            "<hr>" +
            row(
              go(
                selection.length === 2 ? "השוואת מגשים" : "הצגה לכיתה",
                "present",
              ) +
                btn(hidden ? "הצגת מספר צוות" : "הסתרת מספר צוות", "hide") +
                btn(show ? "הסתרת נימוק" : "חשיפת נימוק", "reveal"),
            ),
        )
      : "") +
    '<div class="three">' +
    [0, 1, 2, -1]
      .map((i) => {
        let list = all.filter((t) => t.c === i);
        if (i < 0 && !list.length) return "";
        return panel(
          (i < 0
            ? "<h3>ממתינים לבחירה</h3>"
            : row(
                `<img class="avatar" src="${i + 1}.webp" alt=""><b>0${i + 1} · ${cases[i][0]}</b>`,
              )) +
            (list
              .map(
                (t) =>
                  `<div class="team"><div class="row between"><b>צוות ${t.n}</b>${tag(stepLabel(t), t.done ? "ok" : "")}</div>${ids(t).length} פריטים · ${ids(t).some(drink) ? "כולל שתייה" : "חסרה שתייה"}<br><small>${links[t.n]?.open ? "מחובר" : "מנותק"} · עדכון ${new Date(t.time).toLocaleTimeString("he-IL")}</small>${t.help ? tag("עזרה", "warn") : t.fix ? tag("בקשת תיקון", "warn") : ""}${row(btn("פרטים ומשוב", "team:" + t.n) + btn("שיבוץ", "assign:" + t.n))}</div>`,
              )
              .join("") || "<p>טרם שובץ צוות</p>"),
        );
      })
      .join("") +
    "</div>"
  );
}
function labModal() {
  modal(
    "ממצאי המעבדה",
    '<label>בחרו קובץ CSV שייצאתם מהמעבדה<input type="file" id="file" accept=".csv"></label><p>הקריאה מקומית. נשמרות רק ספירות לפי מזון, בדיקה ותוצאה. אישור יחליף את הממצאים הקיימים.</p>' +
      row(btn("הזנה ידנית", "manual") + btn("ניקוי ממצאים", "clear")) +
      F.map((f, i) =>
        findings(i, H.lab).some(Boolean)
          ? "<p>" +
            f.name +
            " · " +
            findings(i, H.lab).filter(Boolean).join(", ") +
            "</p>"
          : "",
      ).join(""),
  );
}
function addLab(l, i, j, k) {
  (l[i + "-" + j] ??= [0, 0, 0])[k]++;
}
function importCSV(text) {
  let { data, errors } = Papa.parse(text, {
    header: true,
    delimiter: ",",
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim(),
  });
  pending = {};
  let skip = [],
    count = 0;
  data.forEach((r, n) => {
    let i = F.findIndex((f) => f.name === r["מזון"]?.trim()),
      j = tests.indexOf(r["בדיקה"]?.trim()),
      k = results.indexOf(r["תוצאה"]?.trim());
    if (i < 0 || j < 0 || k < 0 || errors.some((e) => e.row === n))
      skip.push(
        n +
          2 +
          " · " +
          (i < 0
            ? "מזון לא מוכר"
            : j < 0
              ? "בדיקה לא מוכרת"
              : "תוצאה או מבנה לא תקינים"),
      );
    else {
      addLab(pending, i, j, k);
      count++;
    }
  });
  modal(
    "תצוגה מקדימה",
    `<p>${count} דיווחים תקינים · ${skip.length} דילוגים</p>${skip.slice(0, 40).join("<br>")}${F.map((f, i) => (findings(i, pending).some(Boolean) ? "<p>" + f.name + " · " + findings(i, pending).filter(Boolean).join(", ") + "</p>" : "")).join("")}${count ? go("אישור והחלפת הממצאים", "import") : btn("בחירה מחדש", "lab")}`,
  );
}
const select = (id, list) =>
  `<select aria-label="${id}" id="${id}">${list.map((s, i) => '<option value="' + i + '">' + s + "</option>").join("")}</select>`;
let mode = "qr";
function display() {
  if (!screen || screen.closed || !H) return;
  let list = selection.map((n) => H.teams[n]).filter((t) => t?.done);
  if (!screen.document.querySelector("main")) return;
  screen.document.querySelector("main").innerHTML =
    mode === "qr"
      ? panel(
          "<center><h2>סרקו להצטרפות · טאבלט אחד לצוות</h2></center>" + qr(),
        )
      : mode === "summary"
        ? hero(
            "מה גילינו?",
            "איזה מזון יכול להתאים ליותר ממטופל אחד, ומדוע?",
            "אפשר להרכיב מגשים שונים לאותו מטופל. הסבירו כיצד הנתונים תומכים בבחירה שלכם.",
          ) + cards()
        : list.length
          ? row(
              '<img class="avatar" src="' +
                (list[0].c + 1) +
                '.webp">' +
                cases[list[0].c][2],
            ) +
            '<div class="' +
            (list.length === 2 ? "two" : "") +
            '">' +
            list
              .map((t) =>
                panel(report(t, show, hidden ? "" : "צוות " + t.n + " · ")),
              )
              .join("") +
            "</div>"
          : cards();
}
function projectNow(m) {
  mode = m;
  if (!screen || screen.closed) {
    screen = window.open(base + "?screen", "tray-" + H.code);
    if (!screen) return toast("אפשרו חלונות קופצים למצב הקרנה");
    screen.addEventListener("load", display);
    setTimeout(display, 800);
  } else display();
}
async function hostAction(a, i) {
  let t = H?.teams[i];
  switch (a) {
    case "demo":
    case "new":
      H = {
        demo: a === "demo",
        ...empty(),
        ...(await createPair()),
        secret: joinSecret(),
        code: Array.from(
          crypto.getRandomValues(new Uint8Array(6)),
          (b) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"[b % 32],
        ).join(""),
        teams: {},
      };
      connect();
      break;
    case "copy":
      try {
        await navigator.clipboard.writeText(joinURL());
        toast("קישור ההצטרפות הועתק");
      } catch {
        prompt("העתיקו את הקישור", joinURL());
      }
      return;
    case "qr":
      return modal("הצטרפות", qr() + btn("העתקת קישור", "copy"));
    case "lab":
      return labModal();
    case "manual":
      return modal(
        "הוספת דיווח",
        row(
          select(
            "food",
            F.map((f) => f.name),
          ) +
            select("test", tests) +
            select("result", results) +
            go("שמירת דיווח", "record"),
        ),
      );
    case "record":
      addLab(H.lab, +$("#food").value, +$("#test").value, +$("#result").value);
      toast("הדיווח נשמר");
      break;
    case "clear":
      if (!confirm("לנקות את ממצאי החדר?")) return;
      H.lab = {};
      break;
    case "import":
      H.lab = pending;
      break;
    case "auto":
    case "pickMode":
      H.manual = a === "pickMode";
      teams().forEach((x, j) => (x.c = H.manual ? -1 : j % 3));
      break;
    case "next":
      if (H.phase >= 4) return;
      H.phase++;
      H.pause = null;
      H.until = Date.now() + [0, 8, 3, 4, 1][H.phase] * 60000;
      if (screen) projectNow(H.phase === 4 ? "summary" : "idle");
      break;
    case "pause":
      if (H.pause != null) {
        H.until = Date.now() + H.pause;
        H.pause = null;
      } else H.pause = Math.max(0, H.until - Date.now());
      break;
    case "more":
      if (H.pause != null) H.pause += 60000;
      else H.until = Math.max(Date.now(), H.until) + 60000;
      break;
    case "lock":
      if (
        !H.closed &&
        !confirm(
          "טרם הגישו " +
            teams().filter((x) => !x.done).length +
            " צוותים. לסגור הגשות?",
        )
      )
        return;
      H.closed = !H.closed;
      break;
    case "assign":
      return modal(
        "שיבוץ צוות " + i,
        select(
          "case",
          cases.map((c) => c[0]),
        ) + go("אישור שיבוץ", "set:" + i),
      );
    case "set":
      if (H.phase && !confirm("לשמור את העבודה הקודמת בנפרד ולעבור לתיק חדש?"))
        return;
      t.archive = [
        ...(t.archive || []),
        { c: t.c, q: t.q, ans: t.ans, proof: t.proof || "" },
      ];
      Object.assign(t, fresh(), {
        gen: t.gen + 1,
        c: +$("#case").value,
        note: "התיק עודכן על ידי המדריך",
        done: false,
        fix: false,
      });
      selection = selection.filter((n) => n !== i);
      break;
    case "team":
      return modal(
        "צוות " + i,
        (t.c < 0 ? "טרם נבחר תיק" : report(t)) +
          '<label>משוב פרטי<textarea id="note" maxlength="240">' +
          esc(t.c < 0 ? "" : cases[t.c][5]) +
          "</textarea></label>" +
          row(
            btn("בטיפול", "handle:" + i) +
              go("שליחת משוב", "note:" + i) +
              (t.done ? btn("החזרה לתיקון", "return:" + i) : ""),
          ) +
          (t.archive || [])
            .filter((x) => x.c >= 0)
            .map(
              (x) =>
                "<details><summary>טיוטה קודמת</summary>" +
                report(x) +
                "</details>",
            )
            .join(""),
      );
    case "return":
      t.done = false;
      t.fix = false;
      t.gen++;
      selection = selection.filter((n) => n !== i);
    case "handle":
    case "note":
      t.help = false;
      t.note =
        a === "handle"
          ? "בקשתכם בטיפול"
          : $("#note").value || "בדקו שוב את המגש";
      break;
    case "project":
      return projectNow("qr");
    case "summary":
      return projectNow("summary");
    case "select":
      if (selection.includes(i)) selection = selection.filter((n) => n !== i);
      else {
        if (selection.length && H.teams[selection[0]].c !== t.c) selection = [];
        selection = [...selection.slice(-1), i];
      }
      show = false;
      break;
    case "present":
      if (!selection.length) return toast("בחרו מגש להצגה");
      return projectNow("trays");
    case "reveal":
      show = !show;
      break;
    case "hide":
      hidden = !hidden;
      break;
    case "end":
      if (!confirm("לסיים את החדר ולמחוק את נתוני הסבב?")) return;
      ended = true;
      sessionStorage.removeItem(key);
      Object.values(links).forEach((c) => c.send({ end: true }));
      if (screen && !screen.closed)
        screen.document.querySelector("main").innerHTML =
          "<h1>תודה לצוותי התזונה!</h1>";
      main.innerHTML = panel(
        "החדר נסגר. תודה לצוותי התזונה! " + btn("חדר חדש", "reload"),
      );
      setTimeout(() => peer?.destroy(), 1400);
      return;
    default:
      return;
  }
  dlg.close();
  broadcast();
  paint();
  display();
}
function reply(t, c) {
  const { phase, lab, until, pause, closed, manual } = H;
  c.send({
    phase,
    lab,
    until,
    pause,
    closed,
    manual,
    c: t.c,
    n: t.n,
    gen: t.gen,
    done: t.done,
    note: t.note,
    help: t.help,
    fix: t.fix,
    ack: t.rev,
    at: Date.now(),
  });
}
function broadcast() {
  save();
  for (let t of teams()) if (links[t.n]?.open) reply(t, links[t.n]);
}
function receive(c, m) {
  if (
    ended ||
    !m ||
    !Number.isInteger(m.n) ||
    m.n < 1 ||
    m.n > 40 ||
    !/^[-_a-zA-Z0-9]{32}$/.test(m.id)
  )
    return;
  let t = H.teams[m.n];
  if (!t && H.closed) return c.send({ locked: true });
  if (t && t.id !== m.id) return c.send({ taken: true });
  if (!t) {
    let counts = [0, 1, 2].map((j) => teams().filter((x) => x.c === j).length);
    t = H.teams[m.n] = {
      ...fresh(),
      id: m.id,
      n: m.n,
      c: H.manual ? -1 : counts.indexOf(Math.min(...counts)),
      gen: 0,
      time: Date.now(),
    };
  }
  if (links[t.n] !== c) {
    links[t.n] = c;
    c.on("close", () => {
      if (!ended) paint();
    });
  }
  let ans = Array.isArray(m.ans)
      ? m.ans
      : typeof m.ans === "string"
        ? [m.ans]
        : null,
    page = m.page === 3 ? 2 : m.page;
  if (
    m.gen === t.gen &&
    Number.isSafeInteger(m.rev) &&
    m.rev >= t.rev &&
    m.q &&
    typeof m.q === "object" &&
    Object.entries(m.q).every(
      ([k, v]) =>
        F[Number(k)] &&
        String(Number(k)) === k &&
        v > 0 &&
        v <= 20 &&
        Number.isInteger(v * 2),
    ) &&
    ans &&
    (ans.length === 1 || ans.length === 3) &&
    ans.every((a) => typeof a === "string" && a.length <= 900) &&
    (m.proof == null ||
      (typeof m.proof === "string" && m.proof.length < 600)) &&
    [0, 1, 2].includes(page)
  ) {
    if (t.c < 0 && H.phase && [0, 1, 2].includes(m.c)) t.c = m.c;
    if (t.done) t.fix = !!m.fix;
    else if (t.c === m.c && m.rev > t.rev) {
      Object.assign(t, {
        page,
        q: m.q,
        ans,
        proof: typeof m.proof === "string" ? m.proof : "",
        rev: m.rev,
        help: !!m.help,
        time: Date.now(),
        v: 2,
      });
      if (
        m.pending &&
        !H.closed &&
        t.c >= 0 &&
        !ready(t) &&
        answersOf(t).some((a) => a.trim()) &&
        answersOf(t).every((a) => a.trim())
      )
        t.done = true;
    }
  }
  reply(t, c);
  save();
  clearTimeout(redrawTimer);
  redrawTimer = setTimeout(() => {
    if (!ended) {
      paint();
      if (mode === "qr") display();
    }
  }, 130);
}
function accept(m) {
  if (m.end) {
    ended = true;
    sessionStorage.removeItem(key);
    dlg.close();
    main.innerHTML = panel("<h2>תודה לצוותי התזונה!</h2>הפעילות הסתיימה.");
    peer.destroy();
    return;
  }
  if (m.locked) {
    S.n = 0;
    paint();
    toast("החדר סגור להצטרפות");
    return;
  }
  if (m.taken) {
    S = start();
    joined = false;
    save();
    paint();
    return toast("המספר תפוס. בחרו מספר צוות אחר");
  }
  if (m.n !== S.n || m.gen < S.gen) return;
  let initial = !joined;
  joined = true;
  let changed = S.gen !== m.gen || S.c !== m.c;
  if (changed) {
    dlg.close();
    if (S.c !== m.c || m.note?.startsWith("התיק עודכן"))
      Object.assign(S, fresh(), { started: false, picking: false });
    S.pending = false;
    S.done = false;
    S.fix = false;
    S.gen = m.gen;
    S.c = m.c;
  }
  if (m.phase !== S.phase && m.phase) toast(stages[m.phase]);
  if (m.done) {
    S.done = true;
    S.pending = false;
  }
  if (m.closed && S.pending) S.pending = false;
  if (m.ack >= S.rev) {
    S.help = !!m.help;
    S.fix = !!m.fix;
  }
  let repaint =
    initial ||
    changed ||
    S.phase !== m.phase ||
    S.note !== m.note ||
    S.closed !== m.closed ||
    m.done ||
    m.closed ||
    JSON.stringify(S.lab) !== JSON.stringify(m.lab);
  Object.assign(S, {
    note: m.note,
    phase: m.phase,
    lab: m.lab,
    closed: m.closed,
    pause: m.pause,
    until: m.until ? Date.now() + m.until - m.at : null,
  });
  save();
  if (repaint) paint();
  else tick();
}
function send() {
  if (!live || teacher || !S.n || ended) return;
  save();
  if (conn?.open) {
    let { n, id, gen, c, page, q, ans, rev, help, pending, fix } = S;
    conn.send({
      n,
      id,
      gen,
      c,
      page,
      q,
      ans: answersOf(S),
      rev,
      help,
      proof: "",
      pending,
      fix,
    });
  }
  tick();
}
function connect() {
  if (ended) return;
  let p = (peer = new RelayPeer(teacher ? H : null)),
    retry;
  function fail() {
    if (ended || retry || p !== peer) return;
    online = false;
    tick();
    retry = setTimeout(() => {
      p.destroy();
      connect();
    }, 3500);
  }
  p.on("error", fail);
  if (teacher) {
    p.on("open", () => {
      online = true;
      tick();
    });
    p.on("connection", (c) => c.on("data", (m) => receive(c, m)));
  } else {
    conn = p.connect(invite);
    conn.on("data", accept);
    conn.on("open", () => {
      online = true;
      send();
      tick();
    });
    conn.on("close", fail);
  }
}
function tick() {
  if (project || ended) return;
  let x = teacher ? H : S;
  if (
    teacher &&
    screen &&
    !screen.closed &&
    screen.document.querySelector("#time")
  )
    screen.document.querySelector("#time").textContent = $("#time").textContent;
  $("#status").textContent = teacher
    ? H
      ? online
        ? H.demo
          ? "הדגמה מקומית בלבד"
          : "מעקב פעיל"
        : "ממתינים לרשת · המעקב לא פעיל"
      : "מסך מדריך"
    : live
      ? (S.n
          ? "צוות " + S.n + (S.c >= 0 ? " · תיק 0" + (S.c + 1) : "") + " · "
          : "") +
        (online ? (invite.demo ? "הדגמה" : "מחובר") : "ממתינים לחיבור")
      : "תרגול עצמאי";
  let time = x?.until
    ? Math.max(0, Math.ceil((x.pause ?? x.until - Date.now()) / 1000))
    : null;
  $("#time").textContent =
    time == null
      ? ""
      : (x.pause != null ? "Ⅱ " : "") +
        Math.floor(time / 60) +
        ":" +
        String(time % 60).padStart(2, "0");
  if ($("#alarm"))
    $("#alarm").textContent =
      time === 0 ? "הזמן הסתיים. עברו לשלב הבא או הוסיפו דקה." : "";
}
function paint() {
  if (ended || project) return;
  let focus = document.activeElement,
    id = focus.id,
    pos = focus.selectionStart;
  if (!teacher) {
    $("#tools").innerHTML =
      live && S.n ? btn(S.help ? "ממתינים לעזרה" : "בקשת עזרה", "help") : "";
    $("#reset").innerHTML = !live ? btn("איפוס התרגול", "reset") : "";
  }
  main.innerHTML = teacher ? board() : student();
  tick();
  if (id && /^(ans0|query)$/.test(id) && document.getElementById(id)) {
    let target = document.getElementById(id);
    target.focus();
    target.setSelectionRange(pos, pos);
  }
}
document.addEventListener("click", (e) => {
  let b = e.target.closest("[data-a]");
  if (!b) return;
  let [a, i] = b.dataset.a.split(":");
  if (a === "close") return dlg.close();
  if (a === "reload") return location.reload();
  if (teacher) hostAction(a, +i);
  else studentAction(a, +i);
});
document.addEventListener("input", (e) => {
  let el = e.target;
  if (el.id === "query") {
    query = el.value.trim();
    $(".grid").innerHTML = grid();
  }
  if (el.id === "ans0") {
    S.ans = [el.value];
    S.rev++;
    save();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(send, 500);
  }
});
document.addEventListener("change", async (e) => {
  if (e.target.id === "file" && e.target.files[0])
    importCSV(await e.target.files[0].text());
});
if (project) {
  main.classList.add("screen");
  main.innerHTML = cards();
  window.opener?.postMessage("screenReady", location.origin);
} else {
  window.addEventListener("message", (e) => {
    if (
      e.origin === location.origin &&
      screen &&
      e.source === screen &&
      e.data === "screenReady"
    )
      display();
  });
  if ((teacher && H) || (!teacher && live)) connect();
  paint();
  setInterval(tick, 500);
  setInterval(() => {
    if (S.pending || (live && S.n && !joined)) send();
  }, 4500);
}
