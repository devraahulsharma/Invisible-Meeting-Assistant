import { app, BrowserWindow, Tray, Menu, globalShortcut, ipcMain, nativeImage, clipboard, shell, screen } from 'electron'
import path from 'path'
import fs from 'fs'
import os from 'os'
import Store from 'electron-store'
import 'dotenv/config';
import { fileURLToPath } from 'url';

const preloadPath = fileURLToPath(new URL('./preload.js', import.meta.url));
console.log("🟢 Preload path:", preloadPath);  // <-- debug log


if (!fs.existsSync(preloadPath)) {
  console.error("❌ Preload file not found at:", preloadPath);
}

app.commandLine.appendSwitch("disable-gpu-shader-disk-cache");


// --- Simple .env loader ---
function loadEnv() {
  console.log('[LOG] loadEnv called');
  const envPath = path.join(process.cwd(), '.env');
  if (fs.existsSync(envPath)) {
    console.log('[LOG] .env file found at', envPath);
    const content = fs.readFileSync(envPath, 'utf-8');
    for (const line of content.split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m) {
        process.env[m[1]] = m[2];
        // console.log(`[LOG] Set env ${m[1]}=${m[2]}`);
      }
    }
  } else {
    console.log('[LOG] No .env file found');
  }
}
console.log('[LOG] Loading environment variables...');
loadEnv();


console.log('[LOG] Initializing electron-store...');
const store = new Store({
  defaults: {
    hotkey: 'CommandOrControl+F12',
    compact: true,
    keepOnTop: true,
    startOnLogin: true,
    windowBounds: { width: 420, height: 540 },
    meetingMode: true
  }
});
console.log('[LOG] Store initialized with defaults:', store.store);


let win, tray


function createWindow() {
  console.log('[LOG] createWindow called');
  win = new BrowserWindow({
    width: store.get('windowBounds.width'),
    height: store.get('windowBounds.height'),
    show: false,
    frame: false,
    resizable: true,
    transparent: true,
    alwaysOnTop: store.get('keepOnTop'),
    skipTaskbar: true,
    webPreferences: {
      preload: preloadPath,
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  console.log('[LOG] BrowserWindow created');

  // Protect from screen capture/recording. This is key for staying invisible in screen shares.
  win.setContentProtection(true);
  console.log('[LOG] Content protection enabled');

  // Keep on all virtual desktops/spaces so you can summon it anywhere.
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  console.log('[LOG] Window set visible on all workspaces');

  // Meeting mode = a tiny, discreet panel.
  if (store.get('meetingMode')) {
    win.setAlwaysOnTop(true, 'pop-up-menu');
    console.log('[LOG] Meeting mode enabled: always on top as pop-up-menu');
  }

  win.loadFile('renderer.html');
  console.log('[LOG] renderer.html loaded');

  ipcMain.handle('open-link', (e, url) => {
    console.log('[LOG] open-link IPC called with url:', url);
    shell.openExternal(url);
  });
}

// ✅ Ensure everything runs only after the app is ready
app.whenReady().then(() => {
  console.log('[LOG] app.whenReady called');
  createWindow();

  // Register your global shortcut here
  const hotkey = store.get('hotkey');
  console.log('[LOG] Registering global shortcut:', hotkey);
  const success = globalShortcut.register(hotkey, () => {
    console.log(`[LOG] Hotkey pressed: ${hotkey}`);
    toggleWindow();
  });

  if (!success) {
    console.error(`[LOG] Failed to register hotkey: ${hotkey}`);
  } else {
    console.log('[LOG] Hotkey registered successfully');
  }
  app.on('activate', () => {
    console.log('[LOG] app activate event');
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

// ✅ Cleanup global shortcuts when quitting
app.on('will-quit', () => {
  console.log('[LOG] app will-quit event');
  globalShortcut.unregisterAll();
  console.log('[LOG] All global shortcuts unregistered');
});


function toggleWindow() {
  console.log('[LOG] toggleWindow called');
  if (!win) {
    console.log('[LOG] No window instance to toggle');
    return;
  }
  if (win.isVisible()) {
    console.log('[LOG] Window is visible, hiding...');
    win.hide();
  } else {
    console.log('[LOG] Window is hidden, showing near cursor...');
    positionNearCursor();
    win.showInactive();
    win.focus();
    win.webContents.send('focus-input');
    console.log('[LOG] Window shown and focused, input requested');
  }
}

function positionNearCursor() {
  if (!win) return;

  // Get current mouse position
  const cursor = screen.getCursorScreenPoint();
  const display = screen.getDisplayNearestPoint(cursor);

  // Try to get window bounds, otherwise fallback
  let windowBounds = win.getBounds();
  if (!windowBounds || !windowBounds.width || !windowBounds.height) {
    windowBounds = {
      width: store.get('windowBounds.width') || 420,
      height: store.get('windowBounds.height') || 540,
      x: 0,
      y: 0
    };
  }

  // Position window near cursor but keep inside screen bounds
  let x = cursor.x - windowBounds.width / 2;
  let y = cursor.y - windowBounds.height / 2;

  // Clamp inside display bounds
  if (x < display.workArea.x) x = display.workArea.x;
  if (y < display.workArea.y) y = display.workArea.y;
  if (x + windowBounds.width > display.workArea.x + display.workArea.width) {
    x = display.workArea.x + display.workArea.width - windowBounds.width;
  }
  if (y + windowBounds.height > display.workArea.y + display.workArea.height) {
    y = display.workArea.y + display.workArea.height - windowBounds.height;
  }

  // ✅ Explicit bounds object
  win.setBounds({
    x: Math.floor(x),
    y: Math.floor(y),
    width: Math.floor(windowBounds.width),
    height: Math.floor(windowBounds.height)
  });
}


import fetch from "node-fetch"; // install if missing: npm i node-fetch

ipcMain.handle('ask-ai', async (event, question) => {
  console.log("[LOG] Received question:", question);

  if (!process.env.OPENAI_API_KEY) {
    console.error("❌ No OPENAI_API_KEY found in environment variables.");
    return "⚠️ Missing API Key. Please check your .env file.";
  }

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`, // put in .env
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: question }]
      })
    });
    
    // Log raw status
    console.log("[LOG] OpenAI API status:", response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error("❌ OpenAI API error response:", errorText);
      return `⚠️ API Error: ${response.status} ${errorText}`;
    }

    const data = await response.json();
    const answer = data.choices?.[0]?.message?.content || "No response";

    console.log("[LOG] AI Reply:", answer);
    return answer;
  } catch (err) {
    console.error("[LOG] AI Error:", err);
    return "⚠️ Error connecting to AI service.";
  }
});
