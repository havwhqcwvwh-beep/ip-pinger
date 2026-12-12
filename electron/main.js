const { app, BrowserWindow, ipcMain, dialog } = require("electron");
const path = require("path");
const { spawn } = require("child_process");
const { autoUpdater } = require("electron-updater");

let win;

autoUpdater.autoDownload = true;
autoUpdater.autoInstallOnAppQuit = true;

function setupAutoUpdater() {
  autoUpdater.on("update-available", (info) => {
    if (win && !win.isDestroyed()) {
      win.webContents.send("update-status", { type: "available", version: info.version });
    }
  });

  autoUpdater.on("update-downloaded", (info) => {
    if (win && !win.isDestroyed()) {
      dialog.showMessageBox(win, {
        type: "info",
        title: "Actualización lista",
        message: `IP Pinger v${info.version} descargada. Se instalará al cerrar la app.`,
        buttons: ["Reiniciar ahora", "Después"],
      }).then((result) => {
        if (result.response === 0) {
          autoUpdater.quitAndInstall();
        }
      });
    }
  });

  autoUpdater.on("error", () => {});

  autoUpdater.checkForUpdatesAndNotify();
}

function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    backgroundColor: "#000000",
    autoHideMenuBar: true,
    title: "IP Pinger",
    icon: path.join(__dirname, "mimikyu.ico"),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.js"),
    },
  });

  win.loadFile(path.join(__dirname, "..", "out", "index.html"));

  win.on("closed", () => {
    win = null;
  });
}

const activePings = new Map();

ipcMain.handle("ping-start", (event, { ip, count }) => {
  const id = Date.now().toString();
  const args = ["-n", String(count || 4), ip];
  const proc = spawn("ping", args, { windowsHide: true });

  activePings.set(id, proc);

  proc.stdout.on("data", (data) => {
    if (win && !win.isDestroyed()) {
      win.webContents.send("ping-data", { id, line: data.toString("utf8") });
    }
  });

  proc.stderr.on("data", (data) => {
    if (win && !win.isDestroyed()) {
      win.webContents.send("ping-data", { id, line: data.toString("utf8") });
    }
  });

  proc.on("close", (code) => {
    activePings.delete(id);
    if (win && !win.isDestroyed()) {
      win.webContents.send("ping-done", { id, code });
    }
  });

  return id;
});

ipcMain.handle("ping-stop", (event, { id }) => {
  const proc = activePings.get(id);
  if (proc) {
    proc.kill();
    activePings.delete(id);
  }
});

ipcMain.handle("ping-stop-all", () => {
  for (const [id, proc] of activePings) {
    proc.kill();
  }
  activePings.clear();
});

app.whenReady().then(() => {
  createWindow();
  setupAutoUpdater();
});

app.on("window-all-closed", () => {
  for (const [, proc] of activePings) {
    proc.kill();
  }
  app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
