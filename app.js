// Показывает содержимое data.js как приложение: главный экран с разделами
// и отдельный экран у каждого раздела (адрес вида …/#light). Текст здесь не правим.
(function () {
  const app = document.getElementById("app");
  const D = window.DATA;

  // data.js не загрузился или сломан (лишняя/пропущенная запятая, кавычка) — говорим об этом, а не показываем пустоту
  if (!D || !Array.isArray(D.sections)) {
    app.innerHTML = '<div class="err"><b>Ошибка в data.js.</b><br>Проверьте последнюю правку: кавычки и запятые. Откатить можно в истории файла на GitHub (History).</div>';
    return;
  }

  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const money = (n) => n.toLocaleString("ru-RU") + " " + D.currency;
  const pad = (i) => String(i + 1).padStart(2, "0");

  // Позиции основного списка: есть цена-число, а блок и позиция не помечены budget: false
  function budgetRows(section) {
    const rows = [];
    for (const s of section ? [section] : D.sections)
      for (const b of s.blocks || [])
        if (b.items && b.budget !== false)
          for (const it of b.items)
            if (typeof it.price === "number" && it.budget !== false)
              rows.push({ s, it, qty: it.qty || 1, sum: it.price * (it.qty || 1) });
    return rows;
  }
  const total = (rows) => rows.reduce((a, r) => a + r.sum, 0);

  // ["zoommer", "что искать"] → ссылка на поиск магазина; ["Название", "https://…"] → как есть
  function link([key, q]) {
    const st = D.stores[key];
    const [name, href, hint] = st ? [st.name, st.search + encodeURIComponent(q), q] : [key, q, ""];
    return `<a href="${esc(href)}" target="_blank" rel="noopener"><b>${esc(name)}</b><span>${esc(hint)} ↗</span></a>`;
  }

  function card(it, compact) {
    const pill = it.qtyText || (it.qty ? it.qty + " шт." : "");
    let price = "";
    if (typeof it.price === "number") {
      price = `≈ ${money(it.price)}` + (it.priceNote ? ` <small>${esc(it.priceNote)}</small>` : "");
      if (it.qty > 1) price += ` <small>× ${it.qty} =</small> ${money(it.price * it.qty)}`;
    } else if (it.priceText) price = esc(it.priceText);
    const ph = it.img
      ? `<div class="ph${it.full ? " full" : ""}"><img src="${esc(it.img)}" alt="${esc(it.name)}" loading="lazy"></div>`
      : it.emoji ? `<div class="ph emoji" aria-hidden="true">${it.emoji}</div>` : "";
    return `<article class="card${compact ? " compact" : ""}">${compact ? "" : ph}<div class="in">
      <h3>${esc(it.name)}</h3>${pill ? `<span class="pill">${esc(pill)}</span>` : ""}
      ${it.desc ? `<p class="desc">${esc(it.desc)}</p>` : ""}
      ${it.parts ? `<ul class="parts">${it.parts.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
      ${it.list ? `<ul class="list">${it.list.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
      ${price ? `<div class="price">${price}</div>` : ""}
      ${it.links ? `<div class="links"><span>Где купить</span>${it.links.map(link).join("")}</div>` : ""}
    </div></article>`;
  }

  function appCard(it) {
    return `<div class="appcard"><img src="${esc(it.img)}" alt="Значок ${esc(it.name)}"><div>
      <h3>${esc(it.name)}</h3>${it.qtyText ? `<span class="pill">${esc(it.qtyText)}</span>` : ""}
      <p class="desc">${esc(it.desc)}</p><div class="links">${it.links.map(link).join("")}</div></div></div>`;
  }

  function budgetTable() {
    const rows = budgetRows();
    return `<table class="budget">${rows.map((r) => `<tr><td>${esc(r.it.name)}<br><small>${esc(r.s.title)}</small></td>
      <td><small>${r.qty} × ${money(r.it.price)}</small></td><td>${money(r.sum)}</td></tr>`).join("")}
      <tr class="sum"><td>Итого</td><td></td><td>≈ ${money(total(rows))}</td></tr></table>
      <p class="foot">${esc(D.priceNote)}</p>`;
  }

  function block(b) {
    const head = (b.title && !b.note ? `<h2>${esc(b.title)}</h2>` : "") + (b.sub ? `<p class="sub">${esc(b.sub)}</p>` : "");
    if (b.note) return `<div class="note"><b>${esc(b.title)}</b>${esc(b.text)}</div>`;
    if (b.budgetTable) return `<section class="block">${head}${budgetTable()}</section>`;
    let body = "";
    if (b.diagram) body += `<div class="diagram"><span class="node">${esc(b.diagram[0])}</span><span class="wifi">${esc(b.diagram[1])}</span><span class="node">${esc(b.diagram[2])}</span></div>`;
    if (b.steps) body += `<ol class="steps">${b.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>`;
    if (b.items) body += b.app ? b.items.map(appCard).join("") : `<div class="grid">${b.items.map((it) => card(it, b.compact)).join("")}</div>`;
    return `<section class="block">${head}${body}</section>`;
  }

  function chips(cur) {
    return `<nav class="chips" aria-label="Разделы"><a class="home" href="#">☰ Меню</a>${D.sections
      .map((s, i) => `<a href="#${s.id}"${i === cur ? ' class="on" aria-current="page"' : ""}>${s.icon} ${esc(s.title)}</a>`).join("")}</nav>`;
  }

  function home() {
    const rows = budgetRows();
    return `<header class="hero"><div><div class="eyebrow">Home video studio · гид</div>
      <h1>${esc(D.title)}</h1><p>${esc(D.subtitle)}</p></div></header>
      <main class="wrap">
        <div class="total"><div>Бюджет основного списка<br><b>≈ ${money(total(rows))}</b></div><a href="#extra">Подробнее →</a></div>
        <div class="tiles">${D.sections.map((s, i) => {
          const r = budgetRows(s);
          const n = (s.blocks || []).reduce((a, b) => a + (b.items && b.budget !== false ? b.items.length : 0), 0);
          const meta = r.length ? `≈ ${money(total(r))}` : n ? `${n} поз.` : "";
          return `<a class="tile" href="#${s.id}"><span class="ic" aria-hidden="true">${s.icon}</span><div>
            <small>${pad(i)}</small><h2>${esc(s.title)}</h2>${meta ? `<span>${meta}</span>` : ""}</div></a>`;
        }).join("")}</div>
        <p class="foot">${esc(D.priceNote)}</p>
      </main>`;
  }

  function section(i) {
    const s = D.sections[i], nx = D.sections[i + 1];
    return `${chips(i)}<main class="wrap"><header class="sec-head"><a class="back" href="#">← Все разделы</a>
      <div class="sec-title"><span class="num">${pad(i)}</span><h1>${esc(s.title)}</h1></div>
      ${s.intro ? `<p class="intro">${esc(s.intro)}</p>` : ""}</header>
      ${(s.blocks || []).map(block).join("")}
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

  addEventListener("hashchange", render);
  render();
})();
