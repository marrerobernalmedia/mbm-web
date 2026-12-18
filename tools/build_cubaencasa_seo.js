#!/usr/bin/env node
// Genera las páginas indexables de www.cubaencasa.com:
//   /humor/ /deportes/ /musica/ /infantiles/   una por categoría
//   /humorista/<nombre>/                        una por cómico (índice de El Home: elhome/data.js)
//   /show/<nombre>/                             shows de humor, temporadas de La Risa, compilatorios y shows de Recta
//   /canal/<nombre>/                            una por canal de la red
// y reescribe cubaencasa/sitemap.xml. Cada página es el mismo sitio (index.html) con su título, descripción,
// imagen y datos estructurados propios; catalogo.js abre la vista que corresponde a la dirección.
// Las reglas (qué listas tienen página y con qué nombre) son las mismas de cubaencasa/catalogo.js: si cambian allá, cambian aquí.
// Correr desde la raíz del repo después de cargar un estreno o cambiar elhome/data.js:
//   node tools/build_cubaencasa_seo.js [catalogo.json]
// Sin argumento baja el catálogo vigente de https://www.cubaencasa.com/api/catalog.php
const fs = require("fs"), path = require("path"), cp = require("child_process");
const root = path.resolve(__dirname, ".."), out = path.join(root, "cubaencasa");
const SITE = "https://www.cubaencasa.com", HOME = "https://www.elhomedelarisa.com/";
const cat = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2], "utf8"))
  : JSON.parse(cp.execFileSync("curl", ["-s", "-m", "60", SITE + "/api/catalog.php"], { maxBuffer: 1 << 28 }).toString());
if (!cat.channels || cat.channels.length < 5) throw new Error("catálogo incompleto: no se generan páginas");
global.window = {}; require(path.join(root, "elhome", "data.js"));
const D = window.APPDATA, today = new Date().toISOString().slice(0, 10);

const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const slug = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const corto = t => t.split("|")[0].split("—")[0].trim();
const titulo = t => t !== t.toUpperCase() ? t : t.toLowerCase().replace(/(^|\s)([a-záéíóúñü])/g, (m, a, b) => a + b.toUpperCase()).replace(/\s(De|Del|La|Las|El|Los|Y|En|Que)(?=\s)/g, m => m.toLowerCase());
const n = x => x.v.n || 0, porVistas = (a, b) => n(b) - n(a), porFecha = (a, b) => a.v.d < b.v.d ? 1 : a.v.d > b.v.d ? -1 : 0;
const enVivo = x => x.c.cat === "deportes" && !!x.v.e && (/juego completo|en vivo|🔴|\bpartido/i.test(x.v.t) || x.v.s > 12000);
const TRAILER_EXTRA = new Set(["qjE3k0aGVBE"]); // tráiler de Si de Cuero: sí va en su canal (Eliam, 9-dic-2026)
const CORTO_SI = new Set(["lwhgKeKBjvo"]); // videoclip de Si de Cuero
// Los Shorts nunca cuentan como largos en ningún canal (Eliam, 18-dic-2026)
const largo = x => !x.v.vt && !/#shorts?\b/i.test(x.v.t || "") && (TRAILER_EXTRA.has(x.id) || CORTO_SI.has(x.id) || !x.v.s || x.v.s > (x.c.cat === "chamaquitos" || x.c.cat === "musica" ? 60 : 180));
const thumb = id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

// Catálogo, igual que prepara() en catalogo.js
const canales = cat.channels, porK = {}, porVideo = {};
for (const c of canales) {
  porK[c.k] = c;
  Object.keys(c.videos).forEach(id => { if (c.videos[id].p) delete c.videos[id]; }); // un estreno que aún no sale no entra en las páginas
  c.todos = Object.keys(c.videos).map(id => ({ c, id, v: c.videos[id] }));
  c.todos.forEach(x => { if (!porVideo[x.id]) porVideo[x.id] = x; });
  c.largos = c.todos.filter(largo).filter(x => !enVivo(x)).sort(porVistas);
  c.largos.sort((a, b) => (TRAILER_EXTRA.has(b.id) ? 1 : 0) - (TRAILER_EXTRA.has(a.id) ? 1 : 0)); // tráiler de Si de Cuero primero
  const visto = {};
  c.cols = c.lists.map(l => ({ c, id: l.id, t: l.t, i: l.i || "", xs: l.v.filter(id => c.videos[id]).map(id => ({ c, id, v: c.videos[id] })).sort(porVistas) }))
    .filter(l => { const k = l.t + "|" + l.xs.length; if (!l.xs.length || visto[k]) return false; visto[k] = 1; return true; });
  if (c.cat === "musica" || c.cat === "deportes") c.cols.forEach(l => l.xs.sort(porFecha)); // música y pelota por fecha de publicación (Eliam, 9-dic-2026)
}
const ve = ids => (ids || []).map(id => porVideo[id]).filter(Boolean);

const plantilla = fs.readFileSync(path.join(out, "index.html"), "utf8");
const urls = [{ loc: `${SITE}/`, pr: "1.0", cf: "daily" }], hechas = {};
for (const d of ["humor", "deportes", "musica", "infantiles", "humorista", "show", "canal"]) fs.rmSync(path.join(out, d), { recursive: true, force: true });

const videoLD = xs => xs.filter(x => x.v.d).slice(0, 30).map((x, i) => ({ "@type": "ListItem", position: i + 1, item: { "@type": "VideoObject", name: x.v.t, description: `${x.v.t} — ${x.c.title}. En Cuba en Casa, el portal del entretenimiento cubano.`, thumbnailUrl: thumb(x.id), uploadDate: x.v.d, embedUrl: `https://www.youtube.com/embed/${x.id}`, url: `https://www.youtube.com/watch?v=${x.id}` } }));

// Una página: la plantilla del sitio con su cabecera propia y, dentro de <main>, el título y un texto que el sitio reemplaza al cargar.
function pagina(rel, { title, desc, image, h1, migas, xs, tipo, enlaces }) {
  if (hechas[rel]) return false; hechas[rel] = 1;
  const url = `${SITE}/${rel}/`;
  const ld = { "@context": "https://schema.org", "@graph": [
    ...(tipo ? [tipo(url)] : []),
    ...(xs && xs.length ? [{ "@type": "ItemList", name: h1, itemListElement: videoLD(xs) }] : []),
    { "@type": "BreadcrumbList", itemListElement: [["Cuba en Casa", SITE + "/"], ...migas, [h1, url]].map((m, i) => ({ "@type": "ListItem", position: i + 1, name: m[0], item: m[1] })) }] };
  let h = plantilla;
  const cambia = (re, por) => { if (!re.test(h)) throw new Error("la plantilla cambió: " + re); h = h.replace(re, por); };
  cambia(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
  cambia(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(desc)}">`);
  cambia(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`);
  cambia(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(title)}">`);
  cambia(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(desc)}">`);
  cambia(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">`);
  if (image) cambia(/<meta property="og:image" content="[^"]*">\s*<meta property="og:image:width" content="[^"]*">\s*<meta property="og:image:height" content="[^"]*">/, `<meta property="og:image" content="${esc(image)}">`);
  cambia(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`);
  const lista = (xs || []).slice(0, 200).map(x => `<li><a href="https://www.youtube.com/watch?v=${x.id}">${esc(x.v.t)}</a></li>`).join("");
  const mas = (enlaces || []).map(e => `<li><a href="${e[1]}">${esc(e[0])}</a></li>`).join("");
  cambia(/<main id="app">[\s\S]*?<\/main>/, `<main id="app"><div class="cab g"><div><small><a href="/">Cuba en Casa</a></small><h1>${esc(h1)}</h1></div></div><p class="vacio g">${esc(desc)}</p><noscript><ul>${lista}${mas}</ul></noscript></main>`);
  const p = path.join(out, rel, "index.html"); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, h);
  urls.push({ loc: url, pr: rel.includes("/") ? "0.8" : "0.9", cf: "weekly" });
  return true;
}
const junta = l => l.length > 1 ? l.slice(0, -1).join(", ") + " y " + l[l.length - 1] : l[0] || "";

// Cómicos: los del índice de El Home que tienen portada y algún video en el catálogo, por popularidad.
const comicos = (D.comics || []).map(c => ({ k: slug(c.name), nombre: c.name, aka: c.aka || [], img: c.banner ? HOME + c.banner : "", todo: ve(c.all) }))
  .filter(c => c.img && c.todo.length);
comicos.forEach(c => { c.n = c.todo.reduce((t, x) => t + n(x), 0); c.todo.sort(porVistas); });
comicos.sort((a, b) => b.n - a.n);
const enlComicos = comicos.map(c => [c.nombre, `/humorista/${c.k}/`]);
for (const c of comicos) {
  const aka = c.aka.length ? ` (${c.aka.join(", ")})` : "", donde = [...new Set(c.todo.map(x => x.c.title))];
  pagina(`humorista/${c.k}`, { title: `${c.nombre}${aka} — todos sus videos de humor cubano | Cuba en Casa`, h1: c.nombre, image: c.img, xs: c.todo, migas: [["Humor", SITE + "/humor/"]],
    desc: `El humor cubano de ${c.nombre}${aka}: ${c.todo.length} ${c.todo.length === 1 ? "video" : "videos"} en ${junta(donde.slice(0, 4))}. Míralos completos en Cuba en Casa, el portal del entretenimiento cubano.`,
    tipo: url => ({ "@type": "Person", "@id": url + "#persona", name: c.nombre, ...(c.aka.length ? { alternateName: c.aka } : {}), jobTitle: "Humorista", nationality: "Cuba", url, image: c.img }),
    enlaces: enlComicos.filter(e => e[0] !== c.nombre).slice(0, 30) });
}

// Shows: mismos nombres y orden que SHOWS en catalogo.js
const SHOWS = [["home", "El Home de la Risa", "vistas"], ["interrogatorio", "El Interrogatorio"], ["hoy", "Apagonia Hoy", "fecha"], ["conozca", "Conozca Apagonia Primero… y Kilovatia Después"],
  ["bacallao", "Bacallao Sin Pan"], ["despingo", "El Despingmoment"], ["lady", "La Risa con Lady"], ["ayer", "Manual del Cubano"], ["inventor", "El Inventor de la Semana"]];
const porShow = {}; (D.shows || []).forEach(s => { porShow[s.id] = s; });
const showPag = (rel, nombre, xs, migas, extra) => pagina(rel, { title: `${nombre} — todos los episodios | Cuba en Casa`, h1: nombre, xs, migas, image: xs[0] && thumb(xs[0].id),
  desc: `${nombre}: ${xs.length} ${xs.length === 1 ? "episodio" : "episodios"}${extra ? " " + extra : ""}. Míralos completos en Cuba en Casa, el portal del entretenimiento cubano.`,
  tipo: url => ({ "@type": "TVSeries", "@id": url + "#serie", name: nombre, url, inLanguage: "es", productionCompany: { "@type": "Organization", name: "Marrero Bernal Media LLC", url: "https://marrerobernalmedia.com/" } }) });
const enlShows = [];
for (const p of SHOWS) {
  const s = porShow[p[0]] || {}, xs = ve(s.v);
  if (!xs.length) continue;
  if (p[2] === "vistas") xs.sort(porVistas); if (p[2] === "fecha") xs.sort(porFecha);
  const elenco = [...new Set(xs.flatMap(x => (D.vid[x.id] || {}).c || []))].slice(0, 5);
  if (showPag(`show/${slug(p[1])}`, p[1], xs, [["Humor", SITE + "/humor/"]], elenco.length ? "de humor cubano con " + junta(elenco) : "de humor cubano")) enlShows.push([p[1], `/show/${slug(p[1])}/`]);
}
// Temporadas de La Risa
const lrecs = porShow.lrecs;
for (const t of (lrecs && lrecs.subs) || []) {
  if (!/^Temporada\s+\d+/i.test(t.name)) continue;
  const num = parseInt(t.name.replace(/\D/g, ""), 10), xs = ve(t.v);
  if (xs.length && showPag(`show/la-risa-es-cosa-seria-temporada-${num}`, `La Risa es Cosa Seria: Temporada ${num}`, xs, [["Humor", SITE + "/humor/"]], "del show de stand-up cubano")) enlShows.push([`La Risa es Cosa Seria: Temporada ${num}`, `/show/la-risa-es-cosa-seria-temporada-${num}/`]);
}
// Compilatorios de La Risa
const comp = porK.larisa && porK.larisa.cols.filter(l => /^\s*lo mejor del humor/i.test(l.t))[0];
if (comp && showPag("show/lo-mejor-del-humor-hecho-en-cuba", "Lo Mejor del Humor Hecho en Cuba", comp.xs, [["Humor", SITE + "/humor/"]], "con los mejores momentos de los cómicos de La Risa es Cosa Seria, por temas")) enlShows.push(["Lo Mejor del Humor Hecho en Cuba", "/show/lo-mejor-del-humor-hecho-en-cuba/"]);
// Shows de Recta (deportes)
const enlRecta = [];
for (const c of canales.filter(c => c.cat === "deportes")) {
  const tot = l => l.xs.reduce((t, x) => t + n(x), 0);
  for (const l of c.cols.filter(l => !/^\s*recta al pecho\s*[—-]/i.test(l.t) && l.xs.length > 1).sort((a, b) => tot(b) - tot(a))) {
    const nombre = titulo(corto(l.t)), sub = (l.t.split("|")[1] || "").trim();
    if (showPag(`show/${slug(nombre)}`, nombre, l.xs, [["Deportes", SITE + "/deportes/"]], `de ${c.title}${sub ? ": " + sub.charAt(0).toLowerCase() + sub.slice(1) : ""}`)) enlRecta.push([nombre, `/show/${slug(nombre)}/`]);
  }
}

// Canales
const red = canales.filter(c => c.cat !== "trailers"), enlCanales = [];
for (const c of red) {
  let xs = c.largos.length ? c.largos : c.todos;
  if (c.k === "cuero") { // Si de Cuero: solo la lista con el capítulo 0 y el capítulo 1 (Eliam, 18-dic-2026)
    const l = (c.lists || []).find(l => l.id === "PLFwhAkUxv8HQ") || (c.lists || []).find(l => l.v.length > 1);
    if (l) xs = l.v.map(id => porVideo[id]).filter(Boolean).sort(porFecha); // el último estreno primero
  }
  if (pagina(`canal/${slug(c.title)}`, { title: `${c.title} — lo más visto y lo último | Cuba en Casa`, h1: c.title, xs, migas: [], image: xs[0] && thumb(xs[0].id),
    desc: `${c.title} en Cuba en Casa: lo más visto, lo último y todas sus colecciones, ${Object.keys(c.videos).length} videos para ver completos en el portal del entretenimiento cubano.`,
    enlaces: [] })) enlCanales.push([c.title, `/canal/${slug(c.title)}/`]);
}

// Categorías
const CATS = { humor: ["humor", "Humor Cubano", "Humor cubano: los cómicos, los shows y La Risa es Cosa Seria | Cuba en Casa", `Todo el humor cubano en un solo lugar: ${comicos.length} cómicos, las temporadas de La Risa es Cosa Seria, El Home de la Risa, Apagonia Hoy y los mejores compilatorios. Completo y gratis en Cuba en Casa.`],
  deportes: ["deportes", "Béisbol Cubano", "Béisbol cubano: entrevistas, fugas e historias de los peloteros | Cuba en Casa", "La pelota, la pasión de los cubanos: las entrevistas de Recta Al Pecho a los peloteros cubanos, las fugas, las glorias de la Serie Nacional y los que llegaron a Grandes Ligas. En Cuba en Casa."],
  musica: ["musica", "Música Cubana", "Música cubana en 4K: conciertos y documentales | Cuba en Casa", "Música cubana en 4K: conciertos, presentaciones en vivo y documentales de los grandes de la música de Cuba. En Cuba en Casa, el portal del entretenimiento cubano."],
  chamaquitos: ["infantiles", "Infantiles", "Canciones infantiles cubanas para los más pequeños | Cuba en Casa", "Las canciones infantiles cubanas de siempre, animadas para los más pequeños de la casa: los videoclips de Chamaquitos, en Cuba en Casa."] };
for (const k of Object.keys(CATS)) {
  const [rel, h1, title, desc] = CATS[k], cs = canales.filter(c => c.cat === k);
  if (!cs.length) continue;
  const xs = [].concat(...cs.map(c => c.largos)).sort(k === "musica" || k === "deportes" || k === "chamaquitos" ? porFecha : porVistas);
  pagina(rel, { title, desc, h1, xs, migas: [], image: xs[0] && thumb(xs[0].id),
    enlaces: k === "humor" ? [...enlComicos, ...enlShows] : k === "deportes" ? enlRecta : cs.map(c => [c.title, `/canal/${slug(c.title)}/`]) });
}

fs.writeFileSync(path.join(out, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${u.loc}</loc><lastmod>${today}</lastmod><changefreq>${u.cf}</changefreq><priority>${u.pr}</priority></url>`).join("\n")}\n</urlset>\n`);
console.log(`cómicos ${comicos.length}, shows ${enlShows.length}, shows de Recta ${enlRecta.length}, canales ${enlCanales.length}, sitemap ${urls.length} direcciones`);
