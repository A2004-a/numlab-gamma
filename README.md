# NumLab Gamma

A Scilab-style numerical computing app for macOS, Windows, Linux, Android and the browser. It has an editor, console, variable browser, 2D and 3D plots, a debugger and Xcos-style block diagrams, and works offline. AI agents (Claude Code, Codex, OpenCode) can control it through MCP.

![NumLab Gamma with a script, the console and a 3D plot](docs/screenshot.png)

- About 2,600 functions: linear algebra, statistics, signal processing, control systems, optimization, differential equations, polynomials, sparse matrices, dates, files and more
- Most functions have a help page with an example that you can run
- Scripts use the Scilab language: `.sce` and `.sci` files, `function … endfunction`, `%pi`, `//` comments
- Plots export to PNG, SVG, PDF, EPS and EMF
- Everything runs on your own device. There is no account and no tracking

NumLab Gamma is an independent project and is not connected with Scilab or its makers. [What matches Scilab and what does not](docs/SCILAB-COMPARISON.md).

## Install

Download a file from [Releases](https://github.com/A2004-a/numlab-gamma/releases):

| System | File |
| --- | --- |
| Mac with Apple chip | `NumLab-Gamma-mac-arm64.dmg` |
| Mac with Intel chip | `NumLab-Gamma-mac-x64.dmg` |
| Windows 10 and 11 | `NumLab-Gamma-windows-setup.exe`, or `NumLab-Gamma-windows-portable.exe` without installing |
| Debian, Ubuntu | `NumLab-Gamma-linux.deb` |
| Other Linux (x64) | `NumLab-Gamma-linux.AppImage` (make it executable first) |
| Android 8 or newer | `NumLab-Gamma-android.apk` |
| Any browser | `NumLab-Gamma-single-file.html`: open it, no server needed |

The apps are not signed with a paid developer certificate, so the system warns you once:

- **macOS:** open the app, close the message, then choose **Open Anyway** in **System Settings > Privacy & Security**.
- **Windows:** choose **More info > Run anyway**.
- **Android:** allow your browser or file app to install apps when Android asks.

There is no iPhone app. On an iPhone or iPad, host the files of `NumLab-Gamma-web.zip` on an `https` site and use **Add to Home Screen** in Safari.

## First steps

Type in the console:

```
A = [2 1; 1 3];
A \ [3; 5]
x = linspace(0, 10, 200);
plot(x, sin(x))
```

Or press **Run** on one of the demo scripts in the File Browser. `help plot` opens the help, and **Applications > Xcos block diagrams** opens the diagram editor with four examples.

## Let AI agents control it

**With the desktop app:** choose **? > Connect AI agents…**, copy the command for your agent and run it in a terminal. Node.js is not needed. Use the installed app for this, not the AppImage or the portable version.

**From this folder:** Claude Code (`.mcp.json`), Codex (`.codex/config.toml`) and OpenCode 2 (`opencode.json`) are set up already. Claude Code and Codex ask you to trust the folder first. To use it from every folder, print the setup commands and run the ones you want:

```bash
node tools/agent-setup.mjs
```

How it works:

- With the app open, agents work in that window. You see their code in the console after `agent -->`.
- Without a window, calculations run in a private engine with no display. Its variables end with the agent's session.
- The 27 tools run and check code, read and set variables, read, write and edit files, look at figures, search help, control panels, tabs and menu commands, and run the tests. They are listed in [server/tools.mjs](server/tools.mjs).
- Questions in code (`input`, `x_dialog`, `messagebox`, …) do not stop an agent. It passes the replies in `answers`; without one the run ends with a clear message.
- When you cancel a run in the agent, it stops in the window as well. Click **Agents ready** in the status bar to pause all agents.
- Several agents can share one window. Their calls run one after the other on the same variables.

Safety: the server listens on 127.0.0.1 only, checks the Host and Origin headers, and agents need a key that only your user account can read (`~/.numlab-gamma/bridge.json`). Import, export and saved figures stay inside the folder the agent was started in. Edits you have not saved are not overwritten unless the agent asks for that explicitly.

## Run from source

You need Node.js 22 or newer. The app itself has no npm dependencies.

```bash
npm start
```

This builds the app, serves it at http://127.0.0.1:4190/ and opens it. Some browsers, such as Firefox and Safari, block port 4190. Use Chrome, Edge or Brave, or set `NUMLAB_PORT=4820` for the app and the agents. Files are kept per address, so export them before you change the port.

| Command | What it does |
| --- | --- |
| `npm run build` | Builds `dist/` |
| `npm test` | Runs all tests, every help example and every demo. Needs Chrome, Brave, Edge or Chromium |
| `npm run test:agents` | Checks the installed agents with a small script in place of the model. No account needed |

### Desktop app

```bash
npm run build && cd desktop && npm ci && npm start
```

`npm run dist` makes the packages for the system you are on, in `desktop/out/`. `npm test` drives the real app.

### Android app

With the Android SDK and Gradle: run `npm run build`, then `gradle -p android assembleDebug`. `node android/test.mjs` drives the app on a connected device.

### Releases

GitHub Actions builds and tests all packages on every push ([build.yml](.github/workflows/build.yml)). To release a version:

1. Change the version in `package.json` and `desktop/package.json`, and push to `main`.
2. When the run is done, take the APK from the `unsigned-apk` branch, sign it with `node android/sign.mjs unsigned.apk NumLab-Gamma-android.apk` and push it to a branch named `signed-apk`. The key stays on your computer.
3. Push a tag such as `v0.0.2`.

## Folders

| Folder | Content |
| --- | --- |
| `src/js/` | The app in about 300 files, by topic: `engine`, `language`, `math`, `control`, `signal`, `graphics`, `graphics3d`, `xcos`, `editor`, `ui`, `agent`, … |
| `src/macros/` | Library functions written in the Scilab language, with their help and tests |
| `src/order.json` | The order in which the files are joined. Later files extend earlier ones, so it matters |
| `server/` | MCP server, local bridge, engine without a window |
| `desktop/` | Desktop app (Electron) |
| `android/` | Android app |
| `tests/` | Engine, MCP, device and browser tests |
| `tools/` | Build and agent setup |
| `legacy/` | The original single file, unchanged |

To add a function, put it in a file in `src/macros/`. The first line is its help, the second a test:

```
//@ twice|twice(x)|Doubles x.|twice(4)
//! disp(twice(4)) => 8.
function y=twice(x)
  y=2*x;
endfunction
```
