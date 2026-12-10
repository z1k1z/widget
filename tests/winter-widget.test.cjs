const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const vm = require("node:vm")
const test = require("node:test")

const script = fs.readFileSync(path.join(__dirname, "..", "Расписание 10Г.js"), "utf8")

class Stack {
  children = []
  addStack() { const item = new Stack(); this.children.push(item); return item }
  addText(text) { const item = { text }; this.children.push(item); return item }
  addImage(image) { const item = { image }; this.children.push(item); return item }
  addDate(date) {
    const item = { date, applyTimerStyle() { this.style = "timer" } }
    this.children.push(item)
    return item
  }
  layoutVertically() {}
  centerAlignContent() {}
  setPadding() {}
  addSpacer() {}
}
class Canvas {
  strokes = []
  setFillColor() {}
  setStrokeColor() {}
  setLineWidth() {}
  addPath(p) { this.path = p }
  strokePath() { this.strokes.push(this.path.lines) }
  fillPath() {}
  fillEllipse() {}
  strokeEllipse() {}
  getImage() { return this }
}
class DrawingPath {
  lines = []
  move(p) { this.lines.push(p) }
  addLine(p) { this.lines.push(p) }
  addCurve() {}
  addQuadCurve() {}
  addEllipse() {}
  addRect() {}
  closeSubpath() {}
}
class Point { constructor(x, y) { this.x = x; this.y = y } }
class Size { constructor(width, height) { this.width = width; this.height = height } }

const start = new Date(2026, 11, 10, 12, 15).getTime() // Перемена перед уроком в 12:30.
async function home({ now = start, family = "small", action, settings = new Map(), os = 17, actions = true } = {}) {
  class WidgetNode extends Stack {
    addStack() { const item = new WidgetNode(); this.children.push(item); return item }
  }
  if (actions) WidgetNode.prototype.setAction = function (title, options) { this.action = options.id }
  let widget
  await vm.runInNewContext("(async()=>{\n" + script + "\n})()", {
    config: { runsInWidget: true, widgetFamily: family }, args: { widgetAction: action },
    Keychain: { contains: k => settings.has(k), get: k => settings.get(k), set: (k, v) => settings.set(k, v) },
    Device: { systemVersion: () => String(os) }, Date: class extends Date {
      constructor(...args) { super(...(args.length ? args : [now])) }
    },
    Color: class { constructor(hex) { this.hex = hex } }, Path: DrawingPath, Point, Size, Rect: class {},
    DrawContext: Canvas, Font: { boldSystemFont() {}, mediumSystemFont() {} },
    SFSymbol: { named: () => ({ applyFont() {}, image: {} }) }, ListWidget: WidgetNode,
    URLScheme: { forRunningScript: () => "scriptable:///run/Schedule" },
    Script: { setWidget: w => { widget = w }, complete() {} }
  })
  const panel = widget.children[0]
  const elements = []
  function visit(item) { elements.push(item); item.children?.forEach(visit) }
  visit(panel)
  return { elements, panel, snow: panel.backgroundImage.strokes[0], widget }
}

test("snow behind labels and native countdown target the next bell in both families", async () => {
  for (const family of ["small", "medium"]) {
    const settings = new Map([["school-widget-10g-monochrome", "1"]])
    for (const [minutes, bellMinutes] of [[0, 15], [15, 60], [60, 75]]) {
      const { elements, snow, panel } = await home({ settings, family, now: start + minutes * 60000 })
      assert.ok(snow.some(p => p.y > 4 && p.y < 95))
      assert.equal(panel.backgroundImage.opaque, false)
      const timer = elements.find(item => item.style === "timer")
      assert.equal(+timer.date, start + bellMinutes * 60000)
      assert.ok(elements.some(item => item.action === "snow-gust"))
    }
  }
})

test("a landscape tap changes the scene, survives the next render and expires", async () => {
  const settings = new Map()
  const quiet = await home({ settings })
  const windy = await home({ settings, action: { id: "snow-gust" } })
  assert.notDeepEqual(windy.snow, quiet.snow)
  assert.deepEqual((await home({ settings })).snow, windy.snow)
  const later = start + 10 * 60000
  assert.deepEqual((await home({ settings, now: later })).snow, (await home({ now: later })).snow)
})

test("older Scriptable and iOS versions retain the timer and the normal widget link", async () => {
  for (const options of [{ actions: false }, { os: 16 }]) {
    const { widget, elements } = await home(options)
    assert.ok(widget.url)
    assert.ok(elements.some(item => item.style === "timer"))
    assert.ok(elements.every(item => !item.action))
  }
})
