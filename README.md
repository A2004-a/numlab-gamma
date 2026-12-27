<div align="center">

<img src="src/assets/icon-192.png" width="88" alt="">

# NumLab Gamma

**A Scilab-style app for calculations, plots and simulations, on your computer, your phone or in the browser.**

[Download](#download) · [First steps](#first-steps) · [AI agents](#let-ai-agents-control-it) · [Run from source](#run-from-source) · [Compared with Scilab](docs/SCILAB-COMPARISON.md)

[![Build](https://github.com/A2004-a/numlab-gamma/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/A2004-a/numlab-gamma/actions/workflows/build.yml)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshot-dark.png">
  <img src="docs/screenshot-light.png" alt="NumLab Gamma with a script, its results in the console, a 3D surface plot and the variable browser">
</picture>

</div>

## What it does

- **Calculate:** about 2,600 functions for linear algebra, statistics, signal processing, control systems, optimization, differential equations, polynomials, sparse matrices, dates and more
- **Write scripts:** an editor with a debugger, for the Scilab language (`.sce` and `.sci` files)
- **Plot:** 2D and 3D figures that you can turn, zoom and export to PNG, SVG, PDF, EPS and EMF
- **Simulate:** Xcos-style block diagrams
- **Learn:** help pages with examples that you can run
- **Work with AI agents:** Claude Code, Codex and OpenCode can control the app through MCP
- **Stay private:** it works offline and everything runs on your own device, with no account and no tracking

NumLab Gamma is an independent project and is not connected with Scilab or its makers. [What matches Scilab and what does not](docs/SCILAB-COMPARISON.md).

## Download

| Your system | Download | Size |
| --- | --- | ---: |
| Mac with Apple chip (M1 or newer) | [**Disk image (.dmg)**](https://github.com/A2004-a/numlab-gamma/releases/latest/download/NumLab-Gamma-mac-arm64.dmg) | 113 MB |
| Mac with Intel chip | [**Disk image (.dmg)**](https://github.com/A2004-a/numlab-gamma/releases/latest/download/NumLab-Gamma-mac-x64.dmg) | 120 MB |
| Windows 10 and 11 | [**Installer (.exe)**](https://github.com/A2004-a/numlab-gamma/releases/latest/download/NumLab-Gamma-windows-setup.exe) | 108 MB |
| Windows, without installing | [**Portable app (.exe)**](https://github.com/A2004-a/numlab-gamma/releases/latest/download/NumLab-Gamma-windows-portable.exe) | 99 MB |
| Debian and Ubuntu (x64) | [**Package (.deb)**](https://github.com/A2004-a/numlab-gamma/releases/latest/download/NumLab-Gamma-linux.deb) | 97 MB |
| Other Linux (x64) | [**AppImage**](https://github.com/A2004-a/numlab-gamma/releases/latest/download/NumLab-Gamma-linux.AppImage) | 119 MB |
| Android 8 or newer | [**App (.apk)**](https://github.com/A2004-a/numlab-gamma/releases/latest/download/NumLab-Gamma-android.apk) | 2.2 MB |
| Any browser | [**Single page (.html)**](https://github.com/A2004-a/numlab-gamma/releases/latest/download/NumLab-Gamma-single-file.html) | 3.5 MB |
| Your own web server | [**Web files (.zip)**](https://github.com/A2004-a/numlab-gamma/releases/latest/download/NumLab-Gamma-web.zip) | 1.2 MB |

The links always give the newest version. All files, with checksums (`SHA256SUMS.txt`), are on the [release page](https://github.com/A2004-a/numlab-gamma/releases/latest).

**Which Mac do I have?** Open **Apple menu > About This Mac**. "Chip" means Apple chip, "Processor" means Intel.

### The first start

The Mac and Windows apps have no paid developer certificate, so the system shows a warning the first time.

| System | What to do |
| --- | --- |
| Mac | Open the app and close the message. Then choose **Open Anyway** in **System Settings > Privacy & Security** |
| Windows | Choose **More info > Run anyway** |
| Linux AppImage | Make the file executable first: `chmod +x NumLab-Gamma-linux.AppImage` |
| Android | Allow your browser or file app to install apps when Android asks |
| Browser | Open the `.html` file. No server is needed |

**iPhone and iPad:** there is no app. Host the files of `NumLab-Gamma-web.zip` on an `https` site and use **Add to Home Screen** in Safari.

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

1. Change the version in `package.json`, `desktop/package.json` and the links of `docs/RELEASE-NOTES.md`, and push to `main`.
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

## License

[MIT](LICENSE)
