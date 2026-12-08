// Prueba de la interfaz de documentos con una API de Electron simulada.
const { JSDOM } = require("jsdom"); const fs = require("fs"), path = require("path");
const html = fs.readFileSync(path.join(__dirname, "..", "src", "index.html"), "utf8").replace("let COLLAPSE=true", "let COLLAPSE=false");
const calls = [];
const d = new JSDOM(html, { runScripts: "dangerously", pretendToBeVisual: true, url: "http://localhost/", beforeParse(w) {
  let n = 0, store = null;
  w.api = { load: () => store, save: (j) => { store = j; }, attention() {}, notify() {}, onUpdate() {}, backups: async () => [], restore: async () => true, openBackups() {},
    pickDocs: async (t) => ({ docs: [{ id: "d" + ++n, name: "apuntes.pdf", size: 2048, file: "d" + n + "-apuntes.pdf", added: 1 }], errors: [] }),
    addDocs: async (t, files) => ({ docs: [{ id: "x" + ++n, name: "foto.png", size: 3 * 1048576, file: "x" + n + "-foto.png", added: 1 }], errors: ["«grande.bin» pesa más de 100 MB"] }),
    openDoc: async (t, f) => { calls.push(["open", t, f]); return f.endsWith(".exe") ? "carpeta" : ""; },
    removeDoc: async (t, f) => { calls.push(["remove", t, f]); return true; },
    cloneDocs: async (a, b, files) => { calls.push(["clone", a, b, files.length]); return files.map((f, i) => ({ id: "c" + i, name: f.replace(/^[a-z0-9]+-/, ""), size: 2048, file: "c" + i + "-" + f.replace(/^[a-z0-9]+-/, ""), added: 1 })); },
    purgeDocs: async (ids) => { calls.push(["purge", ids.length]); return true; } };
} });
const w = d.window, D = w.document, errs = [];
w.addEventListener("error", (e) => errs.push(e.message));
const q = (s) => D.querySelector(s), qa = (s) => [...D.querySelectorAll(s)], W = (ms) => new Promise((r) => setTimeout(r, ms)), E = (s) => w.eval(s);
(async () => {
  await W(900); q("#iNo") && q("#iNo").click();
  const tid = q("[data-pick]").dataset.pick;
  q(`[data-pick="${tid}"]`).click(); await W(50);
  console.log("tras adjuntar:", qa(`[data-tbox="${tid}"] [data-opendoc]`).length, "documento(s)");
  if (qa(`[data-tbox="${tid}"] [data-opendoc]`).length !== 1) errs.push("adjuntar");
  // arrastrar y soltar
  const box = q(`[data-tbox="${tid}"]`); const ev = new w.Event("drop", { bubbles: true, cancelable: true }); ev.dataTransfer = { files: [{}], types: ["Files"] }; box.dispatchEvent(ev); await W(80);
  console.log("tras soltar:", qa(`[data-tbox="${tid}"] [data-opendoc]`).length, "| aviso:", q("#toast").textContent);
  if (qa(`[data-tbox="${tid}"] [data-opendoc]`).length !== 2) errs.push("soltar");
  // abrir
  q(`[data-tbox="${tid}"] [data-opendoc]`).click(); await W(30); if (!calls.find((c) => c[0] === "open")) errs.push("abrir");
  // duplicar tema -> clona documentos
  q(`[data-dup="${tid}"]`).click(); await W(80);
  console.log("clonado:", JSON.stringify(calls.find((c) => c[0] === "clone")));
  if (!calls.find((c) => c[0] === "clone" && c[3] === 2)) errs.push("clonar");
  const nt = qa("[data-tn]").find((i) => /copia/.test(i.value)).dataset.tn;
  if (qa(`[data-tbox="${nt}"] [data-opendoc]`).length !== 2) errs.push("docs del duplicado");
  // quitar con confirmación
  q(`[data-tbox="${tid}"] [data-deldoc]`).click();
  if (q("#dlg").style.display !== "flex") errs.push("sin confirmación al quitar documento");
  q("#dlgNo").click(); if (calls.find((c) => c[0] === "remove")) errs.push("canceló y borró");
  q(`[data-tbox="${tid}"] [data-deldoc]`).click(); q("#dlgYes").click(); await W(50);
  console.log("tras quitar:", qa(`[data-tbox="${tid}"] [data-opendoc]`).length); if (qa(`[data-tbox="${tid}"] [data-opendoc]`).length !== 1) errs.push("quitar");
  // borrar tema -> purge y aviso de documentos
  q(`[data-deltopic="${nt}"]`).click(); console.log("aviso borrar:", q("#dlgS").textContent); if (!/documentos adjuntos/.test(q("#dlgS").textContent)) errs.push("aviso docs");
  q("#dlgYes").click(); await W(30); if (!calls.find((c) => c[0] === "purge")) errs.push("purge");
  console.log("errores:", errs); process.exit(errs.length ? 1 : 0);
})();
