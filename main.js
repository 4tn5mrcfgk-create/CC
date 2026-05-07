const { app, BrowserWindow, Tray, Menu, Notification, ipcMain, nativeImage } = require('electron');
const path = require('path');

let win = null;
let tray = null;
let isQuitting = false;

function createTrayIcon() {
  // Generate a simple 16x16 tomato-colored square icon
  const size = 16;
  const buf = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const cx = 8, cy = 8, r = 7;
      const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
      if (dist <= r) {
        buf[idx] = 255;     // R
        buf[idx + 1] = 69;  // G
        buf[idx + 2] = 58;  // B
        buf[idx + 3] = 255; // A
      } else if (dist <= r + 0.5) {
        buf[idx] = 200;
        buf[idx + 1] = 50;
        buf[idx + 2] = 40;
        buf[idx + 3] = 255;
      } else {
        buf[idx + 3] = 0;
      }
    }
  }
  return nativeImage.createFromBuffer(buf, { width: size, height: size });
}

function buildTrayMenu() {
  return Menu.buildFromTemplate([
    {
      label: '显示窗口',
      click: () => {
        if (win) {
          win.show();
          win.focus();
        }
      }
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]);
}

function createWindow() {
  win = new BrowserWindow({
    width: 320,
    height: 440,
    resizable: false,
    frame: false,
    alwaysOnTop: true,
    transparent: true,
    skipTaskbar: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.setAlwaysOnTop(true, 'floating');
  win.center();
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  win.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      win.hide();
    }
  });
}

function createTray() {
  tray = new Tray(createTrayIcon());
  tray.setToolTip('番茄钟');
  tray.setTitle(' 25:00');
  tray.setContextMenu(buildTrayMenu());
  tray.on('double-click', () => {
    if (win) {
      win.isVisible() ? win.hide() : win.show();
    }
  });
}

// IPC handlers
ipcMain.on('update-tray', (_event, timeText) => {
  if (tray) tray.setTitle(` ${timeText}`);
});

ipcMain.on('timer-complete', (_event, mode) => {
  const labels = { work: '工作完成！休息一下吧 ☕', 'short-break': '休息结束，继续工作！', 'long-break': '长休息结束，开始新的一轮！' };
  const title = labels[mode] || '时间到！';

  if (Notification.isSupported()) {
    new Notification({ title: '番茄钟', body: title }).show();
  }
  if (tray) tray.displayBalloon({ title: '番茄钟', content: title });
});

app.whenReady().then(() => {
  createWindow();
  createTray();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  isQuitting = true;
});
