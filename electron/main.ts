import { app, BrowserWindow, ipcMain } from "electron";
import { exec } from "child_process";
import { promisify } from "util";
import path from "path";
import simpleGit, { SimpleGit } from "simple-git";
import Docker from "dockerode";
import fs from "fs";
import { watch } from "chokidar";
import dotenv from "dotenv";

// Load environment variables from .env file
dotenv.config();

const execAsync = promisify(exec);
const isDev = process.env.NODE_ENV === "development";

let mainWindow: BrowserWindow | null = null;

// Suppress noisy DevTools Protocol Autofill console messages that some
// Chromium versions don't implement. We listen for any created webContents
// and filter console messages that match the Autofill protocol noise. This
// keeps DevTools usable while avoiding the noisy errors in the main logs.
app.on("web-contents-created", (_event, contents) => {
  contents.on("console-message", (event, _level, message) => {
    if (
      message.includes("Autofill.enable") ||
      message.includes("Autofill.setAddresses") ||
      message.includes("'Autofill.enable' wasn't found")
    ) {
      // prevent default logging if supported
      try {
        // some Electron versions provide preventDefault on the event
        // when available, call it; otherwise just return silently.
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore
        event.preventDefault && event.preventDefault();
      } catch (err) {
        // swallow any issues — suppression is best-effort
      }
    }
  });
});

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    titleBarStyle: "hiddenInset", // macOS style
    trafficLightPosition: { x: 15, y: 15 },
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.js"),
    },
  });

  // Filter out noisy DevTools protocol messages for Autofill that aren't
  // implemented in the embedded Chromium. This prevents those errors from
  // appearing in the main/Electron logs while keeping other console messages.
  mainWindow.webContents.on(
    "console-message",
    (
      event: any,
      level: number,
      message: string,
      line: number,
      sourceId: string
    ) => {
      if (
        message.includes("Autofill.enable") ||
        message.includes("Autofill.setAddresses") ||
        message.includes("'Autofill.enable' wasn't found")
      ) {
        // Prevent the default logging of this noisy message
        try {
          event.preventDefault?.();
        } catch (_) {
          // ignore if preventDefault isn't available
        }
        return;
      }
    }
  );

  if (isDev) {
    mainWindow.loadURL("http://localhost:5173");
    mainWindow.webContents.openDevTools();
  } else {
    // When compiled, __dirname is `dist-electron/electron`.
    // The Vite build output lives at `<projectRoot>/dist/index.html`, so go two
    // levels up from `dist-electron/electron` to reach the project root.
    mainWindow.loadFile(path.join(__dirname, "../../dist/index.html"));
  }

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

// IPC Handlers
// Get API key from environment variable
ipcMain.handle("get-env-api-key", async () => {
  return process.env.CLAUDE_API_KEY || "";
});

ipcMain.handle("execute-command", async (_event, command: string) => {
  try {
    const { stdout, stderr } = await execAsync(command, {
      maxBuffer: 1024 * 1024 * 10, // 10MB buffer
    });
    return { success: true, output: stdout, error: stderr };
  } catch (error: any) {
    return { success: false, error: error.message, output: error.stdout };
  }
});

ipcMain.handle("git-status", async (_event, repoPath: string) => {
  try {
    const git: SimpleGit = simpleGit(repoPath);
    const status = await git.status();
    return {
      success: true,
      data: {
        current: status.current,
        files: status.files,
        staged: status.staged,
        modified: status.modified,
        not_added: status.not_added,
      },
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle("git-diff", async (_event, repoPath: string) => {
  try {
    const git: SimpleGit = simpleGit(repoPath);
    // Get diff for both staged and unstaged changes
    const stagedDiff = await git.diff(["--cached"]);
    const unstagedDiff = await git.diff();
    const combinedDiff = stagedDiff + "\n" + unstagedDiff;
    return { success: true, data: combinedDiff };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle(
  "git-commit",
  async (_event, repoPath: string, message: string) => {
    try {
      const git: SimpleGit = simpleGit(repoPath);
      await git.commit(message);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
);

ipcMain.handle(
  "git-log",
  async (_event, repoPath: string, maxCount: number = 10) => {
    try {
      const git: SimpleGit = simpleGit(repoPath);
      const log = await git.log({ maxCount });
      return { success: true, data: log };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
);

ipcMain.handle("select-directory", async (_event) => {
  const { dialog } = require("electron");
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ["openDirectory"],
  });
  return result.filePaths[0];
});

const docker = new Docker();
let logWatcher: any = null;

// Docker Handlers
ipcMain.handle(
  "docker-list-containers",
  async (_event, all: boolean = false) => {
    try {
      const containers = await docker.listContainers({ all });
      return { success: true, data: containers };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
);

ipcMain.handle("docker-list-images", async () => {
  try {
    const images = await docker.listImages();
    return { success: true, data: images };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle(
  "docker-start-container",
  async (_event, containerId: string) => {
    try {
      const container = docker.getContainer(containerId);
      await container.start();
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
);

ipcMain.handle("docker-stop-container", async (_event, containerId: string) => {
  try {
    const container = docker.getContainer(containerId);
    await container.stop();
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle(
  "docker-remove-container",
  async (_event, containerId: string) => {
    try {
      const container = docker.getContainer(containerId);
      await container.remove({ force: true });
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
);

ipcMain.handle("docker-container-logs", async (_event, containerId: string) => {
  try {
    const container = docker.getContainer(containerId);
    const logs = await container.logs({
      stdout: true,
      stderr: true,
      tail: 100,
    });
    return { success: true, data: logs.toString() };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle(
  "docker-container-stats",
  async (_event, containerId: string) => {
    try {
      const container = docker.getContainer(containerId);
      const stats = await container.stats({ stream: false });
      return { success: true, data: stats };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
);

ipcMain.handle(
  "docker-inspect-container",
  async (_event, containerId: string) => {
    try {
      const container = docker.getContainer(containerId);
      const info = await container.inspect();
      return { success: true, data: info };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
);

// File System Handlers
ipcMain.handle("read-file", async (_event, filePath: string) => {
  try {
    const content = fs.readFileSync(filePath, "utf-8");
    return { success: true, data: content };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle(
  "read-file-tail",
  async (_event, filePath: string, lines: number = 100) => {
    try {
      const content = fs.readFileSync(filePath, "utf-8");
      const allLines = content.split("\n");
      const tailLines = allLines.slice(-lines);
      return { success: true, data: tailLines.join("\n") };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
);

ipcMain.handle("watch-file", async (_event, filePath: string) => {
  try {
    if (logWatcher) {
      logWatcher.close();
    }

    logWatcher = watch(filePath, {
      persistent: true,
      ignoreInitial: true,
    });

    logWatcher.on("change", (path: string) => {
      const content = fs.readFileSync(path, "utf-8");
      const lines = content.split("\n");
      const lastLine = lines[lines.length - 2] || lines[lines.length - 1];

      if (mainWindow) {
        mainWindow.webContents.send("file-changed", lastLine);
      }
    });

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle("stop-watching-file", async () => {
  if (logWatcher) {
    logWatcher.close();
    logWatcher = null;
  }
  return { success: true };
});

ipcMain.handle("select-file", async (_event) => {
  const { dialog } = require("electron");
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ["openFile"],
  });
  return result.filePaths[0];
});

// Code Analysis Handlers
ipcMain.handle(
  "list-files",
  async (_event, dirPath: string, extension?: string) => {
    try {
      const files: string[] = [];

      const walkDir = (dir: string) => {
        const items = fs.readdirSync(dir);

        for (const item of items) {
          const fullPath = path.join(dir, item);
          const stat = fs.statSync(fullPath);

          if (stat.isDirectory()) {
            if (!item.startsWith(".") && item !== "node_modules") {
              walkDir(fullPath);
            }
          } else {
            if (!extension || fullPath.endsWith(extension)) {
              files.push(fullPath);
            }
          }
        }
      };

      walkDir(dirPath);
      return { success: true, data: files };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
);
