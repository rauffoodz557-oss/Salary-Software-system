const { app, BrowserWindow } = require('electron');

// ہارڈویئر ایکسلریشن کو بند کرنا تاکہ سافٹ ویئر ہینگ یا ان پٹ فریز نہ ہو
app.disableHardwareAcceleration();

function createWindow () {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  win.loadFile('index.html');
  win.setMenu(null); // سافٹ ویئر کا اوپر والا ڈیفالٹ مینو چھپانے کے لیے
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
