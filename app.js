// Показывает содержимое data.js как приложение: главный экран с разделами,
// у каждого раздела свой экран (адрес вида …/#light) с раскрывающимися блоками.
// Текст здесь не правим — только в data.js.
(function () {
  const app = document.getElementById("app");
  const D = window.DATA;

  // data.js не загрузился или сломан (лишняя/пропущенная запятая, кавычка) — говорим об этом, а не показываем пустоту
  if (!D || !Array.isArray(D.sections)) {
    app.innerHTML = '<div class="err"><b>Ошибка в data.js.</b><br>Проверьте последнюю правку: кавычки и запятые. Откатить можно в истории файла на GitHub (History).</div>';
    return;
  }

  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  // Неразрывный пробел: «600 ₾» никогда не разъезжается на две строки
  const money = (n) => n.toLocaleString("ru-RU") + "\u00a0" + D.currency;
  // Свой цвет у каждого блока раздела, чтобы было видно, где кончается один и начинается следующий
  const ACCENTS = ["#f1c996", "#ff9f7a", "#7fd1c7", "#b9a2ff", "#8fbaff", "#f0e27a", "#ff8fb1"];
  const pad = (i) => String(i + 1).padStart(2, "0");

  // Позиции основного списка: есть цена-число, а блок и позиция не помечены budget: false
  function budgetRows() {
    const rows = [];
    for (const s of D.sections)
      for (const b of s.blocks || [])
        if (b.items && b.budget !== false)
          for (const it of b.items)
            if (typeof it.price === "number" && it.budget !== false)
              rows.push({ s, b, it, qty: it.qty || 1, sum: it.price * (it.qty || 1) });
    return rows;
  }

  // ["photovideo", "запрос"] → поиск в магазине; ["batumi"] → адрес на карте; ["Название", "https://…"] → как есть
  function link([key, q]) {
    const st = D.stores[key];
    let name = key, href = q, hint = "";
    if (st && st.map) [name, href, hint] = [st.name, st.map, st.address];
    else if (st) [name, href, hint] = [st.name, st.search + encodeURIComponent(q), q];
    return `<a href="${esc(href)}" target="_blank" rel="noopener"${st && st.map ? ' class="shop"' : ""}><span><b>${esc(name)}</b>${hint ? `<small>${esc(hint)}</small>` : ""}</span><i aria-hidden="true">↗</i></a>`;
  }

  // Схема расстановки сверху: стена, человек, камера и лучи от источников
  const SCHEMES = {
    soft: [
      { x: 62, y: 168, tx: 160, ty: 122, s: 16, c: "#f3eadb", label: "1 — на человека", lx: 14, ly: 196, a: "start" },
      { x: 262, y: 150, tx: 205, ty: 22, s: 34, c: "#f3eadb", label: "2 — на стену / фон", lx: 306, ly: 178, a: "end" },
    ],
    back: [{ x: 228, y: 58, tx: 166, ty: 116, s: 14, c: "#f1c996", label: "контровой — позади", lx: 306, ly: 46, a: "end" }],
    all: [
      { x: 62, y: 168, tx: 160, ty: 122, s: 16, c: "#f3eadb", label: "софтбокс 1", lx: 14, ly: 196, a: "start" },
      { x: 262, y: 150, tx: 205, ty: 22, s: 34, c: "#f3eadb", label: "софтбокс 2", lx: 306, ly: 178, a: "end" },
      { x: 214, y: 66, tx: 166, ty: 116, s: 12, c: "#f1c996", label: "контровой", lx: 226, ly: 70, a: "start" },
      { x: 34, y: 100, tx: 58, ty: 22, s: 20, c: "#f5c542", label: "", lx: 0, ly: 0 },
      { x: 104, y: 76, tx: 118, ty: 22, s: 20, c: "#4a8cff", label: "цветной ×2", lx: 14, ly: 128, a: "start" },
    ],
    rgb: [
      { x: 64, y: 92, tx: 110, ty: 22, s: 30, c: "#f5c542", label: "", lx: 0, ly: 0 },
      { x: 256, y: 92, tx: 210, ty: 22, s: 30, c: "#4a8cff", label: "", lx: 0, ly: 0 },
      { x: 0, y: 0, tx: 0, ty: 0, s: 0, c: "", label: "цветной свет → на стену", lx: 160, ly: 86, a: "middle" },
    ],
  };
  function scheme(key) {
    const L = SCHEMES[key];
    if (!L) return "";
    const beams = L.filter((l) => l.s).map((l) => {
      const dx = l.tx - l.x, dy = l.ty - l.y, d = Math.hypot(dx, dy), px = (-dy / d) * l.s, py = (dx / d) * l.s;
      return `<polygon points="${l.x},${l.y} ${l.tx + px},${l.ty + py} ${l.tx - px},${l.ty - py}" fill="${l.c}" opacity=".22"/>
        <circle cx="${l.x}" cy="${l.y}" r="9" fill="${l.c}" stroke="#171513" stroke-width="2"/>`;
    }).join("");
    const labels = L.filter((l) => l.label).map((l) => `<text x="${l.lx}" y="${l.ly}" text-anchor="${l.a}" class="lb">${esc(l.label)}</text>`).join("");
    return `<figure class="scheme"><svg viewBox="0 0 320 240" role="img" aria-label="Схема расстановки: вид сверху">
      <rect x="10" y="8" width="300" height="12" rx="3" fill="#5b5146"/><text x="160" y="36" text-anchor="middle" class="mt">стена / фон</text>
      ${beams}
      <circle cx="160" cy="122" r="15" fill="#d8aa78"/><text x="160" y="156" text-anchor="middle" class="mt">человек</text>
      <rect x="148" y="196" width="24" height="15" rx="3" fill="#b8aa98"/><text x="160" y="230" text-anchor="middle" class="mt">камера</text>
      ${labels}</svg><figcaption>Схема — вид сверху</figcaption></figure>`;
  }

  function price(it) {
    if (typeof it.price !== "number") return it.priceText ? `<p class="price"><span>Цена</span><b>${esc(it.priceText)}</b></p>` : "";
    let p = `<b>≈\u00a0${money(it.price)}</b>` + (it.priceNote ? ` ${esc(it.priceNote)}` : "");
    if (it.qty > 1) p += ` × ${it.qty}\u00a0=\u00a0<b>${money(it.price * it.qty)}</b>`;
    return `<p class="price"><span>Примерная стоимость</span>${p}</p>`;
  }

  function appCard(it) {
    return `<div class="appcard"><img src="${esc(it.img)}" alt="Значок ${esc(it.name)}"><div>
      <h3>${esc(it.name)}</h3>${it.qtyText ? `<span class="pill">${esc(it.qtyText)}</span>` : ""}
      <p class="desc">${esc(it.desc)}</p><div class="links">${(it.links || []).map(link).join("")}</div></div></div>`;
  }

  // Одна карточка внутри раскрывающегося блока
  function piece(it, b = {}) {
    if (it.app) return appCard(it);
    const ph = it.img
      ? `<div class="ph${it.full ? " full" : ""}"><img src="${esc(it.img)}" alt="${esc(it.name || "")}" loading="lazy"></div>`
      : it.emoji ? `<div class="ph emoji" aria-hidden="true">${it.emoji}</div>` : "";
    return `<div class="piece">
      ${it.name ? `<h3>${esc(it.name)}</h3>` : ""}${ph}
      ${it.qtyText ? `<span class="pill">${esc(it.qtyText)}</span>` : ""}
      ${it.desc ? `<p class="desc">${esc(it.desc)}</p>` : ""}
      ${it.qty ? `<p class="qty">Рекомендуемое количество: <b>${it.qty} шт.</b></p>` : ""}
      ${scheme(it.scheme)}
      ${it.list ? `<ul class="list">${it.list.map((p) => (p[0] === "!" ? `<li class="imp">${esc(p.slice(1))}</li>` : `<li>${esc(p)}</li>`)).join("")}</ul>` : ""}
      ${it.parts ? `<h4>Что входит</h4><div class="parts">${it.parts.map((p) => `<div class="part">
        ${p.img ? `<img src="${esc(p.img)}" alt="${esc(p.name)}" loading="lazy">` : ""}<div><b>${esc(p.name)}</b>
        ${p.what ? `<p>${esc(p.what)}</p>` : ""}${p.example ? `<small>${esc(p.example)}</small>` : ""}</div></div>`).join("")}</div>` : ""}
      ${it.diagram ? `<div class="diagram"><span class="node">${esc(it.diagram[0])}</span><span class="wifi">${esc(it.diagram[1])}</span><span class="node">${esc(it.diagram[2])}</span></div>` : ""}
      ${it.steps ? `<ol class="steps">${it.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>` : ""}
      ${it.note ? `<div class="note">${esc(it.note)}</div>` : ""}
      ${!it.links ? "" : b.plainBuy
        ? `<h4>${esc(b.buyTitle || "Где купить")}</h4><div class="links">${it.links.map(link).join("")}</div>`
        : `<details class="buy"><summary>🛒 Где купить</summary><div class="links">${it.links.map(link).join("")}</div></details>`}
      ${price(it)}
    </div>`;
  }

  function budgetTable() {
    const rows = budgetRows();
    const total = rows.reduce((a, r) => a + r.sum, 0);
    return `<table class="budget">${rows.map((r) => `<tr><td>${esc(r.it.name || r.b.title)}<br><small>${esc(r.s.title)}</small></td>
      <td><small>${r.qty} × ${money(r.it.price)}</small></td><td>${money(r.sum)}</td></tr>`).join("")}
      <tr class="sum"><td>Итого</td><td></td><td>≈ ${money(total)}</td></tr></table>
      <p class="foot">${esc(D.priceNote)}</p>`;
  }

  // Блок раздела: красная плашка (alert) или раскрывающийся блок с карточками
  function block(b, i) {
    if (b.alert) return `<div class="note alert"><b>⚠️ ${esc(b.title)}</b>${esc(b.text)}</div>`;
    // Подсказка в шапке — только когда блок и есть одна позиция без своего названия (как в «Свете»)
    const one = b.items && b.items.length === 1 && !b.items[0].name ? b.items[0] : null;
    const hint = one && one.qty ? `рекомендуется ${one.qty} шт.` : "";
    let body = "";
    if (b.budgetTable) body = budgetTable();
    else if (b.items && b.items.length) body = b.items.map((it) => piece(it, b)).join("");
    else if (b.empty) body = `<p class="empty">${esc(b.empty)}</p>`;
    return `<details class="acc${b.budgetTable ? " hl" : ""}" style="--ac:${ACCENTS[i % ACCENTS.length]}"${b.open ? " open" : ""}><summary><span>${esc(b.title)}</span>
      ${hint ? `<small>${esc(hint)}</small>` : ""}</summary><div class="acc-body">${body}</div></details>`;
  }

  function topbar() {
    return `<header class="top"><a class="logo" href="#" aria-label="На главную"><b>RAWLICK</b><span>VIDEO</span></a>
      <details class="menu"><summary aria-label="Меню разделов">☰</summary><nav>
        <a href="#">🏠 Главная</a>${D.sections.map((s) => `<a href="#${s.id}">${s.icon} ${esc(s.title)}</a>`).join("")}
      </nav></details></header>`;
  }

  function home() {
    return `${topbar()}<section class="hero"><div><div class="eyebrow">Home video studio · гид</div>
      <h1>${esc(D.title)}</h1><p>${esc(D.subtitle)}</p></div></section>
      <main class="wrap">${D.start ? `<section class="start"><h2>Как пользоваться гидом</h2><ol>${D.start.map((t) => `<li>${esc(t)}</li>`).join("")}</ol></section>` : ""}<div class="tiles">${D.sections.map((s, i) => `<a class="tile" href="#${s.id}">
        <span class="ic" aria-hidden="true">${s.icon}</span><div><small>${pad(i)}</small><h2>${esc(s.title)}</h2></div></a>`).join("")}</div>
      </main>`;
  }

  function section(i) {
    const s = D.sections[i], nx = D.sections[i + 1];
    return `${topbar()}<main class="wrap"><header class="sec-head"><a class="back" href="#">← Все разделы</a>
      <div class="sec-title"><span class="num">${pad(i)}</span><h1>${esc(s.title)}</h1></div>
      ${s.intro ? `<p class="intro">${esc(s.intro)}</p>` : ""}</header>
      <div class="blocks">${(s.blocks || []).map(block).join("")}</div>
      ${nx ? `<a class="next" href="#${nx.id}"><span>Дальше: ${esc(nx.title)}</span><span>→</span></a>` : `<a class="next" href="#"><span>К списку разделов</span><span>☰</span></a>`}
    </main>`;
  }

  function render() {
    const id = location.hash.slice(1);
    const i = D.sections.findIndex((s) => s.id === id);
    app.innerHTML = i < 0 ? home() : section(i);
    document.title = i < 0 ? D.title : `${D.sections[i].title} — ${D.title}`;
    window.scrollTo(0, 0);
  }

  // Меню закрывается при нажатии мимо него
  document.addEventListener("click", (e) => {
    const m = document.querySelector(".menu[open]");
    if (m && !m.contains(e.target)) m.removeAttribute("open");
  });
  addEventListener("hashchange", render);
  render();
})();
