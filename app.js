'use strict';
function website() {
  "use strict";
  const {winter, species, photos, protection} = monitoringData;
  const years = Object.keys(winter);
  const latest = years.at(-1);
  const names = Object.keys(species).sort((a,b) => a.localeCompare(b, "zh-CN"));
  const zones = {m:"梅山水库", x:"响洪甸水库", all:"两库合计"};
  const regionText = {
    x:"响洪甸水库位于西淠河流域。调查覆盖库区开阔水面及岸带，2026 年度延伸至相连河段。",
    m:"梅山水库位于史河流域。调查覆盖库区开阔水面及岸带，2026 年度延伸至相连河段。"
  };
  const months = ["11 月","12 月","1 月","2 月"];
  const integer = new Intl.NumberFormat("zh-CN");
  const fmt = value => integer.format(value);
  const sum = values => values.reduce((total,value) => total + value,0);
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => (
    {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]
  ));
  const getCounts = (year, zone, name) => {
    const {counts} = winter[year];
    const blank = [0,0,0,0];
    const m = counts.m[name] ?? blank;
    const x = counts.x[name] ?? blank;
    return zone === "all" ? m.map((count,i) => count + x[i]) : (zone === "m" ? m : x);
  };
  function summary(year, zone) {
    const lists = names.map(name => getCounts(year, zone, name));
    const totals = months.map((_,i) => sum(lists.map(list => list[i])));
    const richness = months.map((_,i) => lists.filter(list => list[i] > 0).length);
    return {totals, richness, count:sum(totals), species:lists.filter(list => sum(list) > 0).length};
  }
  function reportName(name,year) {
    return species[name].names[year] ?? Object.values(species[name].names).at(-1);
  }
  function match(name,query) {
    const entry = species[name];
    return [name,entry.order,entry.family,...Object.values(entry.names)].join(" ").toLowerCase().includes(query);
  }
  function tableHead(headers) {
    return `<tr>${headers.map(([label,numeric]) => `<th scope="col"${numeric ? ' class="num"' : ""}>${esc(label)}</th>`).join("")}</tr>`;
  }
  function press(attribute, selected) {
    document.querySelectorAll(`[data-${attribute}]`).forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset[attribute] === selected));
    });
  }
  function renderAnnual(metric) {
    press("metric",metric);
    const isCount = metric === "count";
    const rows = years.map(year => {
      const both = summary(year,"all");
      const m = summary(year,"m").count;
      const x = summary(year,"x").count;
      return {year, value:isCount ? both.count : both.species, m, x};
    });
    const max = Math.max(...rows.map(row => row.value),1);
    const unit = isCount ? "只" : "种";
    $("annual-chart").innerHTML = rows.map(row => {
      const label = isCount ? `梅山水库 ${fmt(row.m)} 只，响洪甸水库 ${fmt(row.x)} 只` : `两库去重 ${row.value} 种`;
      const parts = isCount ? [[row.m,"m"],[row.x,"x"]] : [[row.value,"combined"]];
      return `<div class="annual-row">
        <span>${esc(winter[row.year].title.replace(" 越冬季",""))}</span>
        <div class="track" role="img" aria-label="${esc(label)}" title="${esc(label)}">${parts.map(([v,key]) =>
          `<span class="bar bar-${key}" style="width:${100*v/max}%"></span>`).join("")}</div>
        <strong>${fmt(row.value)} ${unit}</strong>
      </div>`;
    }).join("") + (isCount ? `<div class="legend"><span style="--swatch:#307558">梅山水库</span><span style="--swatch:#7ca5a2">响洪甸水库</span></div>` : "");
    $("annual-caption").textContent = isCount
      ? "各季合计四轮观测数量。2025–2026 越冬季含库区上下游新增河流样点。"
      : "各季按两库调查名录去重。2025–2026 越冬季含库区上下游新增河流样点。";
  }
  let selectedZone = "x";
  function renderZone(zone) {
    selectedZone = zone;
    press("zone",zone);
    $("zone-detail").innerHTML = `<h3>${zones[zone]}</h3><p>${regionText[zone]}</p><ul>${years.map(year => {
      const {count,species:richness} = summary(year,zone);
      const stations = `${winter[year].sites} 点${winter[year].riverSites ? "（含河流）" : ""}`;
      return `<li><span>${esc(winter[year].title)} · ${stations}</span><span>${fmt(count)} 只 / ${richness} 种</span></li>`;
    }).join("")}</ul>`;
  }
  const season = $("season");
  const reservoir = $("reservoir");
  const round = $("round");
  const query = $("bird-query");
  let currentExport = [];
  season.innerHTML = [...years].reverse().map(year => `<option value="${esc(year)}">${esc(winter[year].title)}</option>`).join("");
  round.innerHTML = `<option value="all">整季</option>${months.map((month,i) =>
    `<option value="${i}">${i+1} · ${month}批次</option>`).join("")}`;
  function renderData() {
    const year = season.value;
    const zone = reservoir.value;
    const record = winter[year];
    const selectedRound = round.value;
    const selections = selectedRound === "all" ? [0,1,2,3] : [Number(selectedRound)];
    const text = query.value.trim().toLowerCase();
    const context = summary(year,zone);
    const zoneCount = zone === "all" ? 2 * record.sites : record.sites;
    const total = selectedRound === "all" ? context.count : context.totals[selections[0]];
    const richness = selectedRound === "all" ? context.species : context.richness[selections[0]];
    const scope = zone === "all" ? record.scope : `${zones[zone]}${record.riverSites ? "及其上下游主要河流" : "库区"}`;
    const period = selectedRound === "all" ? `${zoneCount} 个样点 · 四轮调查` : record.dates[selections[0]];
    $("data-scope").textContent = `${scope} · ${period} · ${fmt(total)} 只 · ${richness} 种`;
    $("monthly-chart").innerHTML = months.map((month,i) =>
      `<button type="button" class="month-stat" data-round="${i}" aria-pressed="${String(selectedRound === String(i))}" title="${esc(record.dates[i])}"><span>${month}批次</span><strong>${fmt(context.totals[i])} 只</strong><small>${context.richness[i]} 种</small></button>`
    ).join("");
    const filtered = names.filter(name => match(name,text)).map(name => {
      const counts = getCounts(year,zone,name);
      const subset = selections.map(i => counts[i]);
      return {name, latin:reportName(name,year), subset, total:sum(subset)};
    }).filter(row => row.total > 0).sort((a,b) => b.total - a.total || a.name.localeCompare(b.name,"zh-CN"));
    const headers = [["鸟种",false],["报告学名",false],...selections.map(i => [`${months[i]}批次`,true])];
    if (selectedRound === "all") headers.push(["整季合计",true]);
    $("data-thead").innerHTML = tableHead(headers);
    $("data-tbody").innerHTML = filtered.map(row => `<tr>
        <th scope="row">${esc(row.name)}</th><td class="latin">${esc(row.latin)}</td>
        ${row.subset.map(count => `<td class="num">${fmt(count)}</td>`).join("")}
        ${selectedRound === "all" ? `<td class="num"><b>${fmt(row.total)}</b></td>` : ""}
      </tr>`).join("") || `<tr><td class="empty" colspan="${headers.length}">当前条件下没有鸟种记录。</td></tr>`;
    $("rows-title").textContent = `逐种观测记录（${filtered.length} 种）`;
    $("csv").disabled = filtered.length === 0;
    currentExport = [
      ["报告年度","越冬季","区域","调查覆盖",...headers.map(header => header[0])],
      ...filtered.map(row => [year,record.title,zones[zone],scope,row.name,row.latin,...row.subset,
        ...(selectedRound === "all" ? [row.total] : [])])
    ];
    const indexZones = zone === "all" ? ["m","x"] : [zone];
    $("index-content").innerHTML = `<div class="table-scroll"><table><thead>${tableHead(
      [["水库",false],["Shannon–Wiener",true],["Simpson",true],["Pielou",true]]
    )}</thead><tbody>${indexZones.map(key => `<tr><th scope="row">${zones[key]}</th>${record.indices[key].map(value =>
      `<td class="num">${value.toFixed(2)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
      <p class="small muted table-note">按水库列示整季报告值。2026 年度包含各水库上下游河流样点。</p>`;
  }
  for (const control of [season,reservoir,round]) control.addEventListener("change",renderData);
  query.addEventListener("input",renderData);
  $("data-filter").addEventListener("submit",event => event.preventDefault());
  $("monthly-chart").addEventListener("click",event => {
    const button = event.target.closest("[data-round]");
    if (!button) return;
    const choice = button.dataset.round;
    round.value = round.value === choice ? "all" : choice;
    renderData();
    $("monthly-chart").querySelector(`[data-round="${choice}"]`).focus();
  });
  $("csv").addEventListener("click",() => {
    const quote = value => `"${String(value).replace(/"/g,'""')}"`;
    const documentText = "\uFEFF" + currentExport.map(row => row.map(quote).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([documentText],{type:"text/csv;charset=utf-8"}));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `金寨水鸟_${season.value}_${zones[reservoir.value]}_${round.value === "all" ? "整季" : months[round.value].replace(" ","") + "批次"}.csv`;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url),2000);
  });

  function renderCatalog() {
    const text = $("species-query").value.trim().toLowerCase();
    const level = $("protection").value;
    const selected = names.filter(name => match(name,text) && (!level || protection[name] === level));
    $("catalog-status").textContent = `${selected.length} 种${level ? " · 保护级别依据调查报告" : ""}`;
    $("catalog").innerHTML = selected.map(name => {
      const cover = photos[name]?.[0];
      return `<button class="catalog-item" type="button" data-bird="${esc(name)}">
        ${cover ? `<img class="catalog-thumb" src="./${esc(cover.src)}" alt="" loading="lazy" decoding="async">` : ""}
        <span class="catalog-copy">
          <strong>${esc(name)}</strong><i lang="la">${esc(reportName(name,latest))}</i>
          <small>${esc([species[name].family,protection[name]].filter(Boolean).join(" · "))}</small>
        </span>
      </button>`;
    }).join("") || `<p class="muted">没有匹配的鸟种。</p>`;
  }
  const viewer = $("viewer");
  function openViewer(title,body) {
    $("viewer-title").textContent = title;
    $("viewer-body").innerHTML = body;
    viewer.showModal();
  }
  function birdPhoto(name, {src, credit, label}) {
    const alt = [name, label].filter(Boolean).join("，");
    const caption = [label, credit].filter(Boolean).join("，");
    return `<figure class="bird-photo">
      <img src="./${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async">
      <figcaption>${esc(caption)}</figcaption>
    </figure>`;
  }
  function showBird(name) {
    const {order,family} = species[name];
    const [cover, ...morePhotos] = photos[name] ?? [];
    const yearRows = years.map(year => {
      const counts = ["m","x"].map(zone => sum(getCounts(year,zone,name)));
      const total = sum(counts);
      const latin = species[name].names[year];
      return `<tr><th scope="row">${esc(winter[year].title)}</th><td class="latin">${latin ? esc(latin) : "—"}</td>
        ${[...counts, total].map(count => `<td class="num">${count ? fmt(count) : "未记录"}</td>`).join("")}</tr>`;
    }).join("");
    const headers = [["越冬季",false],["报告学名",false],["梅山（只）",true],["响洪甸（只）",true],["合计（只）",true]];
    openViewer(name,`<p class="muted">${esc([order,family,protection[name]].filter(Boolean).join(" · "))}</p>
      <div class="bird-detail">
        ${cover ? birdPhoto(name, cover) : '<p class="muted">报告中暂无该物种的照片。</p>'}
        <div class="bird-records">
          <h3>历年观测记录</h3>
          <div class="table-scroll"><table><thead>${tableHead(headers)}</thead><tbody>${yearRows}</tbody></table></div>
          <p class="small muted">2025–2026 越冬季数量包括各水库的上下游主要河流样点。</p>
        </div>
      </div>
      ${morePhotos.length ? `<div class="bird-photo-grid">${morePhotos.map(photo => birdPhoto(name, photo)).join("")}</div>` : ""}`);
  }
  $("catalog").addEventListener("click",event => {
    const button = event.target.closest("[data-bird]");
    if (button) showBird(button.dataset.bird);
  });
  $("species-query").addEventListener("input",renderCatalog);
  $("protection").addEventListener("change",renderCatalog);
  $("open-map").addEventListener("click",() => openViewer("2026 年度水鸟监测样点分布",
    '<img src="./map.webp" alt="梅山水库、响洪甸水库以及上下游主要河流的水鸟监测样点"><p class="small muted">来源为 2026 年度监测报告图 4-1。</p>'));
  $("close-viewer").addEventListener("click",() => viewer.close());
  document.querySelectorAll("[data-metric]").forEach(button => button.addEventListener("click",() => renderAnnual(button.dataset.metric)));
  document.querySelectorAll("[data-zone]").forEach(button => button.addEventListener("click",() => renderZone(button.dataset.zone)));
  $("zone-data").addEventListener("click",() => {
    reservoir.value = selectedZone;
    renderData();
  });
  $("season-total").firstChild.nodeValue = years.length;
  $("survey-total").firstChild.nodeValue = sum(years.map(year => winter[year].dates.length));
  $("species-total").firstChild.nodeValue = names.length;
  $("overview-period").textContent = `${Number(years[0])-1} 年 11 月至 ${latest} 年 2 月调查批次`;
  renderAnnual("count");
  renderZone(selectedZone);
  renderData();
  renderCatalog();
}
website();
