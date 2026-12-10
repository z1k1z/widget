// Variables used by Scriptable.
// icon-color: red; icon-glyph: graduation-cap;

const bells = [
  ["08:30", "09:15"], ["09:30", "10:15"], ["10:30", "11:15"], ["11:30", "12:15"],
  ["12:30", "13:15"], ["13:30", "14:15"], ["14:30", "15:15"], ["15:25", "16:10"]
]
// Индекс строки соответствует дню недели в JavaScript (воскресенье = 0).
// Пустая ячейка сохраняет номер пропущенного урока.
const week = [
  [],
  [null, "Английский", "Литература", "Алгебра", "Геометрия", "История", "ВИС", "Информатика"],
  ["Русский язык", "Обществознание", "История", "Геометрия", "Биология", "Алгебра", "География"],
  ["Английский", "Геометрия", "Алгебра", "Английский", "Физ-ра", "Литература", "Химия"],
  [null, "ТФПКИТП", "Информатика", "Информатика", "Физика", "Алгебра", "Физ-ра", "ИП"],
  ["Физика", "ОБЗР", "Обществознание", "Литература", "Русский язык", "Информатика"],
  []
]
const weekdays = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"]
const rooms = [
  [],
  [null, 316, 217, 402, 402, 305, 208, 418],
  [217, 108, 305, 402, 411, 402, 205],
  [316, 402, 402, 316, null, 217, 219],
  [null, 418, 418, 418, 321, 402, null, 208],
  [321, 303, 108, 217, 217, 418],
  []
]

function atTime(day, clock) {
  const [hours, minutes] = clock.split(":").map(Number)
  const date = new Date(day)
  date.setHours(hours, minutes, 0, 0)
  return date
}

// После последнего звонка поиск продолжается до ближайшего учебного дня.
function schedule(now) {
  const day = new Date(now)
  day.setHours(0, 0, 0, 0)
  for (let offset = 0; offset < 8; offset++, day.setDate(day.getDate() + 1)) {
    const lessons = week[day.getDay()].map((name, i) => ({
      name, number: i + 1, start: bells[i][0], end: bells[i][1], room: rooms[day.getDay()][i]
    })).filter(lesson => lesson.name)
    const index = lessons.findIndex(lesson => now < atTime(day, lesson.end))
    if (index < 0) continue
    const lesson = lessons[index]
    const start = atTime(day, lesson.start)
    const active = now >= start
    const refresh = active ? atTime(day, lesson.end) : start
    return { day, lessons, lesson, index, active, refresh }
  }
}

const defaultColor = "#FF2D55"
const settingsKey = "school-widget-10g-accent-v1"
const monoKey = "school-widget-10g-monochrome"
const white = new Color("#FFFFFF")
const gray = new Color("#D0D0D0")
const outline = new Color("#101010", 0.9)

// Сохраняем выбранный HEX, а для мелких надписей осветляем слишком тёмный акцент.
function readableAccentHex(hex) {
  const rgb = hex.slice(1).match(/../g).map(pair => parseInt(pair, 16))
  const linear = rgb.map(n => n <= 10 ? n / 3294.6 : ((n / 255 + 0.055) / 1.055) ** 2.4)
  const luminance = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
  if (luminance >= 0.21) return hex
  const lighter = rgb.map(n => Math.round((n + 255) / 2).toString(16).padStart(2, "0"))
  return "#" + lighter.join("")
}

// Короткие подписи помогают сохранить одинаковый макет на двух размерах.
const subjects = {
  "Английский": ["Англ. яз", "globe"],
  "Литература": ["Лит-ра", "book.fill"],
  "Алгебра": ["Алгебра", "function"],
  "Геометрия": ["Геометр.", "triangle"],
  "История": ["Истор.", "building.columns.fill"],
  "ВИС": ["ВИС", "book.closed.fill"],
  "Информатика": ["Инф.", "desktopcomputer"],
  "Русский язык": ["Рус. яз", "pencil"],
  "Обществознание": ["Общ.", "person.2.fill"],
  "Биология": ["Биология", "leaf.fill"],
  "География": ["Геогр.", "globe"],
  "Физ-ра": ["Физ-ра", "figure.walk"],
  "Химия": ["Химия", "flask.fill"],
  "ТФПКИТП": ["ТФПКИТП", "desktopcomputer"],
  "Физика": ["Физика", "bolt.fill"],
  "ИП": ["ИП", "folder.fill"],
  "ОБЗР": ["ОБЗР", "shield.fill"]
}

function label(stack, value, size, bold, color) {
  const item = stack.addText(value)
  item.font = bold ? Font.boldSystemFont(size) : Font.mediumSystemFont(size)
  item.textColor = color
  item.shadowColor = outline
  item.shadowRadius = 1.5
  item.shadowOffset = new Point(0, 0.5)
  item.lineLimit = 1
  item.minimumScaleFactor = 0.72
  return item
}

function subjectLine(parent, lesson, size, iconColor) {
  const row = parent.addStack()
  row.centerAlignContent()
  const [name, glyph] = subjects[lesson.name]
  const symbol = SFSymbol.named(glyph) || SFSymbol.named("book.fill")
  symbol.applyFont(Font.boldSystemFont(size))
  const icon = row.addImage(symbol.image)
  icon.imageSize = new Size(size, size)
  icon.tintColor = iconColor
  row.addSpacer(size > 15 ? 5 : 3)
  label(row, name, size, true, white)
  if (lesson.room != null) {
    row.addSpacer(3)
    label(row, "(" + lesson.room + ")", size > 15 ? 12 : 10, false, gray)
  }
}

function drawRing(fraction, value, accent) {
  const ctx = new DrawContext()
  ctx.size = new Size(46, 46)
  ctx.opaque = false
  ctx.respectScreenScale = true
  ctx.setLineWidth(4)
  ctx.setStrokeColor(new Color("#FFFFFF", 0.3))
  ctx.strokeEllipse(new Rect(3, 3, 40, 40))
  if (fraction > 0) {
    const path = new Path()
    const steps = Math.ceil(100 * fraction)
    for (let i = 0; i <= steps; i++) {
      const angle = -Math.PI / 2 + 2 * Math.PI * fraction * i / steps
      const point = new Point(23 + 20 * Math.cos(angle), 23 + 20 * Math.sin(angle))
      if (i === 0) path.move(point)
      else path.addLine(point)
    }
    ctx.addPath(path)
    ctx.setStrokeColor(accent)
    ctx.strokePath()
  }
  ctx.setFont(Font.boldSystemFont(15))
  ctx.setTextAlignedCenter()
  ctx.setTextColor(outline)
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    ctx.drawTextInRect(value, new Rect(dx, 13 + dy, 46, 21))
  }
  ctx.setTextColor(white)
  ctx.drawTextInRect(value, new Rect(0, 13, 46, 21))
  return ctx.getImage()
}

function snowBackground(now, family) {
  const width = family === "small" ? 160 : 340
  const height = 160
  const ctx = new DrawContext()
  ctx.size = new Size(width, height)
  ctx.opaque = true
  ctx.respectScreenScale = true
  ctx.setFillColor(new Color("#000000"))
  ctx.fillRect(new Rect(0, 0, width, height))
  const minute = now.getTime() / 60000
  for (let i = 0; i < Math.round(width / 4); i++) {
    const depth = ((i * 13) % 17) / 17
    const diameter = 0.8 + 1.8 * depth
    const x = ((i * 73 + 5 * Math.sin(i + minute / 8)) % width + width) % width
    const y = (i * 47 + minute * (1.3 + 2.4 * depth)) % height
    ctx.setFillColor(new Color("#FFFFFF", 0.25 + 0.5 * depth))
    ctx.fillEllipse(new Rect(x, y, diameter, diameter))
  }
  return ctx.getImage()
}

const sceneHeight = 36

function snowSurface(x) {
  return 30 - 2 * Math.sin(x / 12) - 1.4 * Math.cos(x / 7)
}

// Один и тот же полёт снежинок на кадре виджета и в живом просмотре.
function traceSnow(width, height, seconds, line) {
  const count = Math.ceil(width / 13) * Math.ceil(height / 90)
  for (let i = 0; i < count; i++) {
    const depth = ((i * 13 + 5) % 19) / 18
    const sway = Math.sin(seconds * (0.45 + depth * 0.3) + i) * (2 + 3 * depth)
    const x = (i * 73.3 + seconds * (1.1 + depth) + sway + 8) % (width + 8) - 4
    const y = (i * 47.7 + seconds * (4 + 5.3 * depth)) % (height + 8) - 4
    const radius = 1.15 + 1.55 * depth
    if (y + radius >= height - sceneHeight + snowSurface(x)) continue
    const tilt = i + seconds * (i % 2 ? 0.32 : -0.24)
    for (let arm = 0; arm < 3; arm++) {
      const angle = tilt + arm * Math.PI / 3
      const dx = radius * Math.cos(angle)
      const dy = radius * Math.sin(angle)
      line(x - dx, y - dy, x + dx, y + dy)
    }
  }
}

function winterScene(width, monochrome, now) {
  const ctx = new DrawContext()
  ctx.size = new Size(width, sceneHeight)
  ctx.opaque = false
  ctx.respectScreenScale = true
  const ink = monochrome ? white : new Color("#DEF6FF")
  const powder = new Color(monochrome ? "#FFFFFF" : "#B9E4F6", 0.32)
  function stroke(path, color, weight) {
    ctx.addPath(path)
    ctx.setStrokeColor(color)
    ctx.setLineWidth(weight)
    ctx.strokePath()
  }
  function snowyShape(path) {
    ctx.addPath(path)
    ctx.setFillColor(powder)
    ctx.fillPath()
    stroke(path, outline, 2.6)
    stroke(path, ink, 1.2)
  }
  function segment(path, x1, y1, x2, y2) {
    path.move(new Point(x1, y1))
    path.addLine(new Point(x2, y2))
  }
  if (now) {
    const flakes = new Path()
    traceSnow(width, sceneHeight, now.getTime() / 1000,
      (x1, y1, x2, y2) => segment(flakes, x1, y1, x2, y2))
    stroke(flakes, outline, 1.9)
    stroke(flakes, ink, 0.95)
  }

  const x = width / 2 - 13
  const foot = snowSurface(x)
  const dome = new Path()
  dome.move(new Point(x - 18, snowSurface(x - 18)))
  dome.addCurve(new Point(x + 18, snowSurface(x + 18)),
    new Point(x - 17, foot - 25), new Point(x + 16, foot - 25))
  dome.addLine(new Point(x + 12, snowSurface(x + 12)))
  dome.addQuadCurve(new Point(x + 2, snowSurface(x + 2)), new Point(x + 7, foot - 18))
  dome.closeSubpath()
  snowyShape(dome)

  const details = new Path()
  segment(details, x - 13, foot - 12, x + 12, foot - 12)
  segment(details, x - 16, foot - 6, x + 3, foot - 6)
  segment(details, x - 3, foot - 17, x - 3, foot - 12)
  segment(details, x - 8, foot - 12, x - 8, foot - 6)

  const mx = x + 39
  const base = snowSurface(mx)
  const body = new Path()
  body.addEllipse(new Rect(mx - 7, base - 13, 14, 14))
  body.addEllipse(new Rect(mx - 4.5, base - 22, 9, 9))
  snowyShape(body)
  details.addRect(new Rect(mx - 3, base - 27, 6, 4))
  segment(details, mx - 6, base - 22, mx + 6, base - 22)
  segment(details, mx - 4, base - 13, mx + 4, base - 13)
  segment(details, mx + 3, base - 13, mx + 6, base - 9)
  segment(details, mx + 4, base - 18, mx + 7, base - 17)
  segment(details, mx, base - 19, mx + 0.8, base - 19)
  segment(details, mx, base - 8, mx + 1, base - 8)
  segment(details, mx, base - 4, mx + 1, base - 4)
  segment(details, mx - 6, base - 9, mx - 12, base - 14)
  segment(details, mx + 6, base - 9, mx + 11, base - 15)
  stroke(details, outline, 2.2)
  stroke(details, ink, 1)

  const bank = new Path()
  bank.move(new Point(-2, snowSurface(-2)))
  for (let sx = 0; sx < width; sx += 2) bank.addLine(new Point(sx, snowSurface(sx)))
  bank.addLine(new Point(width + 2, snowSurface(width + 2)))
  bank.addLine(new Point(width + 2, sceneHeight + 2))
  bank.addLine(new Point(-2, sceneHeight + 2))
  bank.closeSubpath()
  snowyShape(bank)

  // Крупинки того же оттенка оставляют фактуру даже при системном тонировании.
  ctx.setFillColor(new Color("#FFFFFF", 0.72))
  for (let sx = 2; sx < width; sx += 3) {
    const sy = snowSurface(sx) + 1.8 + (sx * 7 % 13) / 3
    ctx.fillEllipse(new Rect(sx, sy, 0.85, 0.85))
  }
  for (const [sx, sy] of [[x - 11, foot - 8], [x, foot - 15], [x - 5, foot - 3],
    [mx - 3, base - 6], [mx + 3, base - 9], [mx - 2, base - 17]]) {
    ctx.fillEllipse(new Rect(sx, sy, 1, 1))
  }
  return ctx.getImage()
}

async function presentLiveSnow(monochrome) {
  const width = 186
  const landscape = Data.fromPNG(winterScene(width, monochrome)).toBase64String()
  const sky = monochrome ? "#222222, #080808" : "#20354A, #09131E"
  const view = new WebView()
  await view.loadHTML(`<!doctype html><html lang="ru"><meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <style>
  html,body{height:100%;margin:0;overflow:hidden;background:linear-gradient(0deg,${sky})}
  canvas{position:absolute;inset:0;width:100%;height:100%}
  img{position:absolute;bottom:0;left:0;width:100%;height:auto;pointer-events:none}
  </style><canvas aria-hidden="true"></canvas>
  <img alt="Иглу и снеговик на сугробах" src="data:image/png;base64,${landscape}">
  <script>
  const sceneHeight = ${sceneHeight}
  ${snowSurface.toString()}
  ${traceSnow.toString()}
  const canvas = document.querySelector("canvas")
  const ctx = canvas.getContext("2d")
  const motion = matchMedia("(prefers-reduced-motion: reduce)")
  let frame
  function draw() {
    const height = canvas.clientHeight * ${width} / canvas.clientWidth
    ctx.clearRect(0, 0, ${width}, height)
    ctx.beginPath()
    traceSnow(${width}, height, Date.now() / 1000, (x1, y1, x2, y2) => {
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
    })
    ctx.strokeStyle = "rgba(255,255,255,0.82)"
    ctx.lineWidth = 0.8
    ctx.stroke()
    if (!motion.matches && !document.hidden) frame = requestAnimationFrame(draw)
  }
  function resize() {
    cancelAnimationFrame(frame)
    if (!canvas.clientWidth || !canvas.clientHeight) return
    const ratio = Math.min(window.devicePixelRatio || 1, 3)
    canvas.width = Math.round(canvas.clientWidth * ratio)
    canvas.height = Math.round(canvas.clientHeight * ratio)
    const scale = canvas.width / ${width}
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    draw()
  }
  addEventListener("resize", resize)
  document.addEventListener("visibilitychange", resize)
  motion.addEventListener("change", resize)
  resize()
  </script></html>`)
  await view.present()
}

function makeWidget(now, family, hex, monochrome) {
  const state = schedule(now)
  const {day, lesson, lessons, index, active} = state
  const next = lessons[index + 1]
  const accent = monochrome ? white : new Color(readableAccentHex(hex))
  const w = new ListWidget()
  w.backgroundImage = snowBackground(now, family)
  w.url = URLScheme.forRunningScript()
  w.setPadding(5, 0, 0, 0)
  const remaining = Math.ceil((state.refresh - now) / 60000)
  const sameDay = day.toDateString() === now.toDateString()
  const near = sameDay && remaining <= 60
  let fraction = 0
  if (active) {
    fraction = (now - atTime(day, lesson.start)) / (state.refresh - atTime(day, lesson.start))
  } else if (index > 0) {
    const previousEnd = atTime(day, lessons[index - 1].end)
    fraction = (now - previousEnd) / (state.refresh - previousEnd)
  }
  const inOneMinute = new Date(now)
  inOneMinute.setSeconds(60, 0)
  // iOS сама назначает момент перерисовки. Здесь задаётся ближайшее желаемое обновление.
  const leadIn = new Date(state.refresh.getTime() - 3600000)
  if (near) w.refreshAfterDate = new Date(Math.min(+inOneMinute, +state.refresh))
  else w.refreshAfterDate = new Date(Math.min(+now + 30 * 60000, +(leadIn > now ? leadIn : state.refresh)))

  w.addSpacer()
  const layout = w.addStack()
  layout.centerAlignContent()
  layout.setPadding(0, 10, 0, 10)
  const left = layout.addStack()
  left.layoutVertically()
  const top = left.addStack()
  top.centerAlignContent()
  const prefix = active ? "до " + lesson.end : weekdays[day.getDay()] + " " + lesson.start
  label(top, prefix, 11, false, gray)
  top.addSpacer(4)
  label(top, "УРОК " + lesson.number, 11, true, accent)
  left.addSpacer(3)
  subjectLine(left, lesson, 21, accent)
  left.addSpacer(7)
  const footer = left.addStack()
  footer.centerAlignContent()
  const ringValue = near ? String(remaining) : weekdays[day.getDay()]
  const ring = footer.addImage(drawRing(fraction, ringValue, accent))
  ring.imageSize = new Size(40, 40)
  footer.addSpacer(6)
  const following = footer.addStack()
  following.layoutVertically()
  label(following, next ? "Далее:" : "После урока", 10, false, gray)
  following.addSpacer(1)
  if (next) subjectLine(following, next, 11, white)
  else label(following, "Домой", 12, true, white)
  left.addSpacer(2)
  if (family !== "small") {
    layout.addSpacer()
    const list = layout.addStack()
    list.layoutVertically()
    lessons.forEach((item, i) => {
      const shade = i === index ? accent : i < index ? gray : white
      const roomSuffix = item.room == null ? "" : " (" + item.room + ")"
      const marker = i === index ? "› " : ""
      label(list, marker + item.number + ".  " + subjects[item.name][0] + roomSuffix, i === index ? 13 : 11.5, i === index, shade)
      if (lessons.length < 7 && i < lessons.length - 1) list.addSpacer(1)
    })
  }
  w.addSpacer()
  const width = family === "small" ? 150 : 316
  const winter = w.addImage(winterScene(width, monochrome, now))
  winter.imageSize = new Size(width, sceneHeight)
  winter.centerAlignImage()
  return w
}

function storedColor() {
  const value = Keychain.contains(settingsKey) ? Keychain.get(settingsKey) : ""
  return /^#[0-9a-f]{6}$/i.test(value) ? value : defaultColor
}

async function pickColor(hex) {
  const view = new WebView()
  await view.loadHTML(`<!doctype html><html lang="ru"><meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
  :root{color-scheme:dark}body{background:#000;color:white;font:16px -apple-system,sans-serif;margin:32px 22px}
  h1{font-size:26px}p{color:#aaa;line-height:1.45}input[type=color]{width:90px;height:46px}
  .sample{margin:30px 0;padding:20px;border:1px solid #444;border-radius:20px}
  strong{font-size:24px}b{font-size:13px}input[type=text]{font:18px ui-monospace,monospace;width:100px;padding:8px}
  label{display:flex;gap:14px;align-items:center;margin:15px 0}
  </style><h1>Цвет виджета</h1>
  <div class="sample"><b id="accent">УРОК 4</b><br><strong>Лит-ра</strong></div>
  <label>Палитра <input id="picker" type="color" value="${hex}"></label>
  <label>HEX <input id="code" type="text" value="${hex}" maxlength="7" autocapitalize="characters" spellcheck="false"></label>
  <p>Выбери оттенок или введи его код. Закрой это окно кнопкой «Готово», чтобы применить цвет.</p>
  <script>
  ${readableAccentHex.toString()}
  const picker=document.getElementById("picker"), code=document.getElementById("code"), accent=document.getElementById("accent");
  function updateSample(){accent.style.color=readableAccentHex(picker.value)}
  function sync(){code.value=picker.value.toUpperCase();updateSample()}
  picker.oninput=sync;picker.onchange=sync;
  code.oninput=()=>{const v=code.value.replace(/^#/,"");if(/^[0-9a-f]{6}$/i.test(v)){picker.value="#"+v;updateSample()}};
  sync();
  </script></html>`)
  await view.present()
  const chosen = await view.evaluateJavaScript("document.getElementById('code').value.trim()", false)
  const digits = String(chosen).replace(/^#/, "")
  if (/^[0-9a-f]{6}$/i.test(digits)) {
    const value = "#" + digits.toUpperCase()
    Keychain.set(settingsKey, value)
    return value
  }
  const error = new Alert()
  error.title = "Проверь код цвета"
  error.message = "Нужно шесть цифр или букв от A до F. Сохранён предыдущий цвет."
  error.addAction("Понятно")
  await error.presentAlert()
  return hex
}

let hex = storedColor()
let monochrome = Keychain.contains(monoKey) && Keychain.get(monoKey) === "1"
let family = config.widgetFamily || "medium"
if (!config.runsInWidget) {
  const menu = new Alert()
  menu.title = "Расписание 10Г"
  menu.addAction("Средний виджет")
  menu.addAction("Маленький виджет")
  menu.addAction("Изменить цвет")
  menu.addAction(monochrome ? "Включить цвет" : "Однотонный режим")
  menu.addAction("Живой снег")
  menu.addCancelAction("Закрыть")
  const choice = await menu.presentSheet()
  if (choice === 4) {
    await presentLiveSnow(monochrome)
  } else if (choice >= 0) {
    if (choice === 2) hex = await pickColor(hex)
    if (choice === 3) {
      monochrome = !monochrome
      Keychain.set(monoKey, monochrome ? "1" : "0")
    }
    family = choice === 1 ? "small" : "medium"
    const preview = makeWidget(new Date(), family, hex, monochrome)
    if (family === "small") await preview.presentSmall()
    else await preview.presentMedium()
  }
} else {
  Script.setWidget(makeWidget(new Date(), family, hex, monochrome))
}
Script.complete()
