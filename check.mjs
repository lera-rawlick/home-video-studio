// Проверка data.js перед публикацией: node check.mjs
// Ловит то, что ломает сайт или ссылки: синтаксис, неизвестный магазин, нет картинки, цена текстом.
import { readFileSync, existsSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const ctx = { window: {} };
vm.runInNewContext(readFileSync(new URL("./data.js", import.meta.url), "utf8"), ctx);
const D = ctx.window.DATA;
assert.ok(D && Array.isArray(D.sections), "window.DATA.sections не найден");

const ids = new Set();
let items = 0, budget = 0;
for (const s of D.sections) {
  assert.ok(s.id && !ids.has(s.id), `раздел без id или id повторяется: ${s.title}`);
  ids.add(s.id);
  for (const b of s.blocks || [])
    for (const it of b.items || []) {
      items++;
      const where = `«${it.name || b.title}» (${s.title})`;
      assert.ok(it.name || b.title, `карточка без name в блоке без title, раздел ${s.title}`);
      if ("price" in it) assert.equal(typeof it.price, "number", `price должна быть числом: ${where}`);
      if ("qty" in it) assert.equal(typeof it.qty, "number", `qty должна быть числом: ${where}`);
      if (it.img) assert.ok(existsSync(new URL(it.img, import.meta.url)), `нет файла ${it.img}: ${where}`);
      for (const l of it.links || []) {
        assert.ok(Array.isArray(l) && l.length >= 1 && l.length <= 2, `ссылка должна быть ["магазин", "запрос"]: ${where}`);
        assert.ok(D.stores[l[0]] || /^https:\/\//.test(l[1]), `неизвестный магазин "${l[0]}": ${where}`);
      }
      for (const p of it.parts || []) {
        assert.ok(p.name, `в «Что входит» пункт без name: ${where}`);
        if (p.img) assert.ok(existsSync(new URL(p.img, import.meta.url)), `нет файла ${p.img}: ${where}`);
      }
      if (b.budget !== false && it.budget !== false && typeof it.price === "number") budget += it.price * (it.qty || 1);
    }
}
console.log(`OK: ${D.sections.length} разделов, ${items} карточек, бюджет основного списка ${budget} ${D.currency}`);
