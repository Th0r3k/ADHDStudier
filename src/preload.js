const { contextBridge, ipcRenderer, webUtils } = require("electron");
contextBridge.exposeInMainWorld("api", {
  load: () => ipcRenderer.sendSync("load"),
  save: (json) => ipcRenderer.send("save", json),
  onUpdate: (cb) => ipcRenderer.on("update-state", (_e, s) => cb(s)),
  updateAccept: () => ipcRenderer.send("update-accept"),
  updateLater: () => ipcRenderer.send("update-later"),
  backups: () => ipcRenderer.invoke("backups-list"),
  restore: (n) => ipcRenderer.invoke("backups-restore", n),
  openBackups: () => ipcRenderer.invoke("backups-open"),
  notify: (t, b) => ipcRenderer.send("notify", t, b),
  pickDocs: (tid) => ipcRenderer.invoke("docs-pick", tid),
  addDocs: (tid, files) => ipcRenderer.invoke("docs-add-paths", tid, Array.from(files).map((f) => webUtils.getPathForFile(f))),
  openDoc: (tid, file) => ipcRenderer.invoke("docs-open", tid, file),
  removeDoc: (tid, file) => ipcRenderer.invoke("docs-remove", tid, file),
  cloneDocs: (from, to, files) => ipcRenderer.invoke("docs-clone", from, to, files),
  purgeDocs: (ids) => ipcRenderer.invoke("docs-purge", ids),
  attention: (t) => ipcRenderer.send("attention", t),
});
