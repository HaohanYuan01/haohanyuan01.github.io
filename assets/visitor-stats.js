(() => {
  const dataUrl = "https://raw.githubusercontent.com/HaohanYuan01/haohanyuan01.github.io/visitor-stats/visitor-stats.json";
  const byId = id => document.getElementById(id);
  const number = new Intl.NumberFormat("en");
  const countryName = new Intl.DisplayNames(["en"], { type: "region" });
  const svgNamespace = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNamespace, "svg");
  svg.setAttribute("viewBox", window.WORLD_MAP_VIEWBOX);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "World map showing recorded visits by country");
  byId("map").append(svg);
  const paths = new Map();
  const titles = new Map();
  for (const [code, geometry] of Object.entries(window.WORLD_MAP_PATHS)) {
    const path = document.createElementNS(svgNamespace, "path");
    const title = document.createElementNS(svgNamespace, "title");
    path.setAttribute("d", geometry);
    path.append(title);
    svg.append(path);
    paths.set(code, path);
    titles.set(code, title);
  }
  let data;
  let range = "30";
  function name(code) {
    try { return countryName.of(code) || code; } catch { return code; }
  }
  function render() {
    const period = data?.periods?.[range];
    const countries = period?.countries || [];
    const known = countries.filter(row => /^[A-Z]{2}$/.test(row.code) && row.code !== "ZZ" && row.count > 0);
    const maximum = Math.max(0, ...known.map(row => row.count));
    const values = new Map(known.map(row => [row.code, row.count]));
    for (const [code, path] of paths) {
      const count = values.get(code) || 0;
      const intensity = maximum ? Math.sqrt(count / maximum) : 0;
      path.style.fill = count ? `hsl(199 62% ${82 - 50 * intensity}%)` : "";
      titles.get(code).textContent = `${name(code)}: ${period ? number.format(count) + " recorded visits" : "awaiting data"}`;
      path.setAttribute("aria-label", titles.get(code).textContent);
      if (count) path.setAttribute("tabindex", "0");
      else path.removeAttribute("tabindex");
    }
    byId("visits").textContent = period ? number.format(period.total) : "—";
    byId("countries").textContent = period ? number.format(known.length) : "—";
    byId("top-country").textContent = known.length ? name(known[0].code) : "—";
    byId("legend-high").textContent = maximum ? number.format(maximum) : "More visits";
    byId("dates").textContent = period ? `${period.start} – ${period.end}` : "";
    byId("status").textContent = !period ? "Visitor statistics will appear after the first data sync." :
      !known.length ? "No country-level visits have been recorded for this date range yet." :
      "Hover or focus a country to see its recorded visits. Darker blue indicates more visits.";
    byId("country-list").replaceChildren();
    for (const row of known) {
      const li = document.createElement("li");
      const country = document.createElement("span");
      country.textContent = name(row.code);
      const bar = document.createElement("span");
      bar.className = "bar";
      const fill = document.createElement("i");
      fill.style.width = `${100 * row.count / maximum}%`;
      bar.append(fill);
      const count = document.createElement("span");
      count.className = "count";
      count.textContent = number.format(row.count);
      li.append(country, bar, count);
      byId("country-list").append(li);
    }
    if (!known.length) {
      const li = document.createElement("li");
      li.textContent = "No country-level data to display yet.";
      byId("country-list").append(li);
    }
    if (data?.updated) byId("updated").textContent = `GoatCounter · Updated ${new Date(data.updated).toLocaleString("en", { timeZoneName: "short" })}`;
  }
  document.querySelectorAll("[data-range]").forEach(button => {
    button.addEventListener("click", () => {
      range = button.dataset.range;
      document.querySelectorAll("[data-range]").forEach(b => b.setAttribute("aria-pressed", String(b === button)));
      render();
    });
  });
  render();
  fetch(dataUrl, { cache: "no-store" })
    .then(response => {
      if (!response.ok) throw new Error("Statistics are not published yet");
      return response.json();
    })
    .then(result => { data = result; render(); })
    .catch(() => { byId("status").textContent = "Statistics are awaiting their first sync. Open GoatCounter for the latest available data."; });
})();
