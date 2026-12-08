// Prueba del proceso principal de Electron (copias de seguridad y documentos) con un "electron" simulado.
const Module = require("module"), fs = require("fs"), os = require("os"), path = require("path");
const ud = fs.mkdtempSync(path.join(os.tmpdir(), "estudio-"));
const h = {}, on = {};
const fake = {
  app: { getPath: () => ud, whenReady: () => ({ then() {} }), on() {}, isPackaged: false },
  BrowserWindow: function () {}, Notification: function () {},
  shell: { openPath: async (p) => { fake.opened = p; return ""; }, showItemInFolder: (p) => { fake.shown = p; } },
  dialog: { showOpenDialog: async () => ({ canceled: false, filePaths: fake.pick || [] }) },
  ipcMain: { on: (c, f) => (on[c] = f), handle: (c, f) => (h[c] = f) },
};
const orig = Module._load;
Module._load = function (r, ...a) { if (r === "electron") return fake; if (r === "electron-updater") return { autoUpdater: { on() {} } }; return orig.call(this, r, ...a); };
require(path.join(__dirname, "..", "src", "main.js"));
const load = () => { const e = {}; on.load(e); return e.returnValue; };
const save = (o) => on.save({}, typeof o === "string" ? o : JSON.stringify(o));
let fails = 0;
const ok = (c, m) => { console.log(c ? "OK  " : "FAIL", m); if (!c) fails++; };
(async () => {
  // --- copias de seguridad ---
  ok(load() === null, "load vacío");
  const sl = (ms) => new Promise((r) => setTimeout(r, ms));
  save({ subjects: [], v: 1 }); await sl(15); save({ subjects: [], v: 2 }); await sl(15); save({ subjects: [], v: 2 }); await sl(15); save({ subjects: [], v: 3 });
  const l = await h["backups-list"]();
  ok(l.filter((x) => x.kind === "cambio").length === 2, "copias sin duplicar iguales");
  save("basura"); ok(JSON.parse(load()).v === 3, "datos raros no sobrescriben");
  fs.writeFileSync(path.join(ud, "datos.json"), "{roto"); ok(JSON.parse(load()).v >= 1, "recupera de copia si el archivo está roto");
  fs.writeFileSync(path.join(ud, "datos.json"), JSON.stringify({ subjects: [], v: 3 }));
  const c = (await h["backups-list"]()).find((x) => x.kind === "cambio");
  ok((await h["backups-restore"]({}, c.name)) === true, "restaurar copia");
  ok((await h["backups-restore"]({}, "../../etc/passwd")) === false, "rechaza rutas raras");
  for (let i = 0; i < 130; i++) { await new Promise((r) => setTimeout(r, 2)); save({ subjects: [], v: 1000 + i }); }
  ok(fs.readdirSync(path.join(ud, "backups")).filter((x) => x.startsWith("datos-")).length === 100, "rotación a 100");
  // --- documentos ---
  const src = fs.mkdtempSync(path.join(os.tmpdir(), "orig-"));
  const pdf = path.join(src, "apuntes tema 3.pdf"); fs.writeFileSync(pdf, "hola");
  const exe = path.join(src, "juego.exe"); fs.writeFileSync(exe, "MZ");
  fake.pick = [pdf, exe, path.join(src, "no-existe.txt")];
  let r = await h["docs-pick"]({}, "abc123");
  ok(r.docs.length === 2 && r.errors.length === 1, "adjuntar con selector (2 bien, 1 error)");
  const d = r.docs.find((x) => x.name.endsWith(".pdf"));
  ok(fs.existsSync(path.join(ud, "docs", "abc123", d.file)), "archivo copiado a la carpeta de datos");
  ok((await h["docs-open"]({}, "abc123", d.file)) === "" && fake.opened.endsWith(d.file), "abrir documento");
  const dx = r.docs.find((x) => x.name.endsWith(".exe"));
  ok((await h["docs-open"]({}, "abc123", dx.file)) === "carpeta" && fake.shown && !fake.opened.endsWith(dx.file), "programas no se ejecutan");
  ok((await h["docs-open"]({}, "abc123", "../../../etc/passwd")) !== "", "rechaza rutas fuera de la carpeta");
  ok((await h["docs-open"]({}, "../x", d.file)) !== "", "rechaza id de tema raro");
  r = await h["docs-add-paths"]({}, "abc123", [pdf]); ok(r.docs.length === 1 && r.docs[0].file !== d.file, "arrastrar y soltar: mismo nombre no pisa el anterior");
  const big = path.join(src, "grande.bin"); fs.writeFileSync(big, ""); fs.truncateSync(big, 101 * 1024 * 1024);
  r = await h["docs-add-paths"]({}, "abc123", [big]); ok(r.docs.length === 0 && /100 MB/.test(r.errors[0]), "rechaza más de 100 MB");
  const cl = await h["docs-clone"]({}, "abc123", "zzz999", [d.file]);
  ok(cl.length === 1 && cl[0].name === "apuntes tema 3.pdf" && fs.existsSync(path.join(ud, "docs", "zzz999", cl[0].file)), "duplicar documentos de un tema");
  ok((await h["docs-remove"]({}, "abc123", d.file)) === true && !fs.existsSync(path.join(ud, "docs", "abc123", d.file)), "quitar documento");
  await h["docs-purge"]({}, ["abc123", "zzz999", "../x"]);
  ok(!fs.existsSync(path.join(ud, "docs", "abc123")) && !fs.existsSync(path.join(ud, "docs", "zzz999")), "borrar tema borra sus documentos");
  process.exit(fails ? 1 : 0);
})();
