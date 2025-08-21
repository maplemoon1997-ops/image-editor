// main.js：Electron 應用程式的主要進入點

const { app, BrowserWindow } = require('electron');
const path = require('path');

const createWindow = () => {
  // 建立瀏覽器視窗
  const win = new BrowserWindow({
    width: 1200, // 視窗寬度
    height: 900, // 視窗高度
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      // 注意：為了簡化，我們暫時不使用 preload，但這是 Electron 的標準做法
    }
  });

  // 載入您專案的 index.html 檔案
  win.loadFile('index.html');

  // (可選) 打開開發者工具，方便除錯
  // win.webContents.openDevTools();
};

// 當 Electron App 準備好時，就建立視窗
app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// 當所有視窗都關閉時，退出應用程式 (在 macOS 上除外)
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});