// Tsukumogami demo video builder.
// Pipeline: TTS narration (macOS `say`) → measure durations → record each
// segment with Playwright (1920×1080 webm) → mux audio/video per segment with
// ffmpeg → concat → tsukumogami-demo.mp4.
//
// Usage: node build.mjs [segments...]   (default: all)
//   e.g. node build.mjs s1-title s2-problem     — re-record only these

import { chromium } from "playwright";
import { execFile as execFileCb, spawn } from "node:child_process";
import { promisify } from "node:util";
import {
  mkdir, readdir, writeFile, readFile, rm, stat,
} from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { SEGMENTS } from "./narration.mjs";

const execFile = promisify(execFileCb);
const here = dirname(fileURLToPath(import.meta.url));
const OUT = join(here, "out");
const ASSETS = join(here, "assets");
// The web segment is recorded against a local static server serving the
// freshly built out/ (with regenerated demo data incl. dependency yokai).
// Browser chrome is not captured, so the footage is identical to the
// deployed site once out/ is redeployed.
const SITE = process.env.VIDEO_SITE ?? "http://localhost:4599";
const REPO_ROOT = dirname(dirname(here));
const DEMO_REPO = "/tmp/tsuku-video-repo";
const W = 1920;
const H = 1080;

const log = (msg) => console.log(`[build] ${msg}`);

// ---------------------------------------------------------------- TTS ----

async function makeTts(seg) {
  const aiff = join(OUT, `${seg.id}.aiff`);
  await execFile("say", ["-v", "Samantha", "-r", "172", "-o", aiff, seg.tts]);
  const { stdout } = await execFile("ffprobe", [
    "-v", "error", "-show_entries", "format=duration",
    "-of", "csv=p=0", aiff,
  ]);
  return { aiff, duration: parseFloat(stdout.trim()) + seg.padAfter };
}

// ------------------------------------------------------------- record ----

async function recordSegment(id, durationMs, actions) {
  const dir = join(OUT, `raw-${id}`);
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: W, height: H },
    recordVideo: { dir, size: { width: W, height: H } },
    deviceScaleFactor: 1,
  });
  const page = await ctx.newPage();
  const start = Date.now();
  try {
    await actions(page);
  } catch (err) {
    log(`WARNING: ${id} action error: ${err.message} — padding to length`);
  }
  const elapsed = Date.now() - start;
  if (elapsed < durationMs) {
    await page.waitForTimeout(durationMs - elapsed);
  }
  await ctx.close();
  await browser.close();
  const files = (await readdir(dir)).filter((f) => f.endsWith(".webm"));
  if (files.length === 0) throw new Error(`${id}: no webm produced`);
  return join(dir, files[0]);
}

const settle = (page, ms) => page.waitForTimeout(ms);

// ------------------------------------------------------ segment actors ----

async function actTitle(page) {
  await page.goto(`file://${join(ASSETS, "title.html")}`);
  await settle(page, 6000);
}

async function actProblem(page) {
  await page.goto(`file://${join(ASSETS, "terminal.html")}`);
  await settle(page, 7000);
}

async function actWeb(page) {
  // Landing → mocha card
  await page.goto(SITE + "/", { waitUntil: "networkidle" });
  await settle(page, 2800);
  await page.click("text=mochajs/mocha");
  await page.waitForLoadState("networkidle");
  await settle(page, 3800); // candles + banner petals

  // scroll mansion into view
  await page.evaluate(() => window.scrollTo({ top: 320, behavior: "smooth" }));
  await settle(page, 2000);

  // zoom into the test floor
  const testRoom = page.locator("button", { hasText: "test" }).first();
  if (await testRoom.count()) {
    await testRoom.click();
    await settle(page, 2600);
    // back to root via breadcrumb
    const crumb = page.locator("button", { hasText: /^Mansion$/ }).first();
    if (await crumb.count()) await crumb.click();
    await settle(page, 2200);
  }

  // open a dependency tatarigami scroll deterministically via the deep link
  await page.goto(`${SITE}/r/mochajs/mocha/?yokai=e245cd03f6d3`, {
    waitUntil: "networkidle",
  });
  await settle(page, 3600); // reading the scroll

  // copy the ofuda → vermilion seal
  const copyBtn = page.locator("button", { hasText: /copy/i }).first();
  if (await copyBtn.count()) {
    await copyBtn.click();
    await settle(page, 2600);
  }

  // close scroll, toggle calm mode
  await page.keyboard.press("Escape");
  await settle(page, 1000);
  const calm = page.locator("button", { hasText: /calm/i }).first();
  if (await calm.count()) {
    await calm.click();
    await settle(page, 2400);
  }
}

async function setupDemoRepo() {
  await rm(DEMO_REPO, { recursive: true, force: true });
  await mkdir(DEMO_REPO, { recursive: true });
  const run = (cmd, args, extra = {}) =>
    execFile(cmd, args, { cwd: DEMO_REPO, ...extra });
  await writeFile(
    join(DEMO_REPO, "index.js"),
    "// TODO: refactor this before launch\nmodule.exports = 42;\n",
  );
  await writeFile(
    join(DEMO_REPO, "package.json"),
    JSON.stringify({ name: "video-demo", version: "1.0.0" }, null, 2),
  );
  await run("git", ["init", "-q"]);
  await run("git", ["add", "."]);
  // backdate so the marker is a full-blown tatarigami (~740 days)
  await run(
    "git",
    ["-c", "user.email=video@demo", "-c", "user.name=Video Demo", "commit", "-qm", "init"],
    {
      env: {
        ...process.env,
        GIT_AUTHOR_DATE: "2024-11-20T10:00:00",
        GIT_COMMITTER_DATE: "2024-11-20T10:00:00",
      },
    },
  );
}

async function fixDemoRepo() {
  await writeFile(join(DEMO_REPO, "index.js"), "module.exports = 42;\n");
  const run = (cmd, args) => execFile(cmd, args, { cwd: DEMO_REPO });
  await run("git", ["add", "."]);
  await run("git", ["-c", "user.email=video@demo", "-c", "user.name=Video Demo", "commit", "-qm", "exorcised"]);
}

async function startInspector() {
  const cli = join(REPO_ROOT, "packages/cli/dist/index.js");
  const proc = spawn(
    "npx",
    ["-y", "@modelcontextprotocol/inspector", "node", cli, "mcp"],
    {
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, MCP_AUTO_OPEN_ENABLED: "false" },
    },
  );
  const url = await new Promise((resolve, reject) => {
    let buf = "";
    const onData = (d) => {
      buf += d.toString();
      const m = buf.match(/http:\/\/[^\s]+?\?MCP_INSPECTOR_API_TOKEN=[^\s]+/);
      if (m) resolve(m[0]);
    };
    proc.stdout.on("data", onData);
    proc.stderr.on("data", onData);
    setTimeout(() => reject(new Error("inspector URL timeout")), 90000);
  });
  return { proc, url };
}

// ---- MCP inspector v2 UI helpers (Mantine widgets — evaluate-click based) ----

// click a leaf element whose exact visible text matches
async function evalClickText(page, text) {
  return page.evaluate((t) => {
    const els = [...document.querySelectorAll("button, span, p, div, a, label")].filter(
      (e) => e.offsetParent && e.textContent.trim() === t,
    );
    // prefer the deepest (fewest descendants) element
    const el = els.sort((a, b) => a.querySelectorAll("*").length - b.querySelectorAll("*").length)[0];
    if (el) {
      el.click();
      return true;
    }
    return false;
  }, text);
}

async function evalClickSelector(page, sel) {
  return page.evaluate((s) => {
    const el = document.querySelector(s);
    if (el) {
      el.click();
      return true;
    }
    return false;
  }, sel);
}

// fill the input associated with a label whose text starts with `label`
async function fillField(page, label, value) {
  return page.evaluate(
    ([lt, v]) => {
      const lab = [...document.querySelectorAll("label")].find(
        (l) => l.offsetParent && l.textContent.trim().toLowerCase().startsWith(lt.toLowerCase()),
      );
      let input = lab?.control ?? lab?.querySelector?.("input,textarea") ?? null;
      if (!input && lab) {
        // sibling search within the same wrapper
        const wrap = lab.closest("div");
        input = wrap?.querySelector("input[type='text'], textarea") ?? null;
      }
      if (!input) return false;
      const proto = input.tagName === "TEXTAREA" ? HTMLTextAreaElement : HTMLInputElement;
      const setter = Object.getOwnPropertyDescriptor(proto.prototype, "value").set;
      setter.call(input, v);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    },
    [label, value],
  );
}

async function tickBox(page, label) {
  return page.evaluate((lt) => {
    const lab = [...document.querySelectorAll("label")].find(
      (l) => l.offsetParent && l.textContent.trim().toLowerCase().startsWith(lt.toLowerCase()),
    );
    const input = lab?.control ?? lab?.querySelector?.("input[type=checkbox]");
    if (input) {
      input.click();
      return true;
    }
    return false;
  }, label);
}

async function scrollCenterPanel(page, amount = 500) {
  await page.evaluate((amt) => {
    // scroll the scrollable center column, not the whole window
    const cands = [...document.querySelectorAll("main *, body > div *")].filter(
      (e) => e.scrollHeight > e.clientHeight + 100 && e.clientHeight > 400,
    );
    const el = cands.sort((a, b) => b.scrollHeight - a.scrollHeight)[0];
    if (el) el.scrollBy({ top: amt, behavior: "smooth" });
    else window.scrollBy({ top: amt, behavior: "smooth" });
  }, amount);
}

const DEMO_YOKAI_ID = "968ac1f1608d"; // deterministic for the fixture marker

// cleanups run after ALL recording finishes — killing the inspector mid-pad
// shows a "connection lost" screen in the final frames otherwise
const postRecordCleanups = [];

async function actMcp(page) {
  await setupDemoRepo();
  const { proc, url } = await startInspector();
  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
    await settle(page, 2200);

    // dark theme to match the rest of the video
    await page.evaluate(() => {
      const b = [...document.querySelectorAll("button")].find((x) =>
        /color scheme/i.test((x.textContent || "") + (x.getAttribute("aria-label") || "")),
      );
      b?.click();
    });
    await settle(page, 700);

    // connect the server (mantine switch input)
    await evalClickSelector(page, '[role="switch"]');
    await settle(page, 3200); // connected + protocol sidebar fills

    // Tools tab — mantine segmented control radios have ids ending in -Tools
    const navOk = await evalClickSelector(page, 'input[id$="-Tools"]');
    if (!navOk) await evalClickText(page, "Tools");
    await settle(page, 1400);
    const onTools = await page.evaluate(() => document.body.innerText.includes("tsukumogami_scan"));
    log(`mcp: tools view reached = ${onTools}`);
    await evalClickText(page, "tsukumogami_scan");
    await settle(page, 900);
    await fillField(page, "path", DEMO_REPO);
    await settle(page, 500);
    await evalClickText(page, "Execute Tool");
    await settle(page, 4200); // result renders — curse summary + structured output

    // extract a yokai id from the response (fallback: fixture id)
    const bodyText = await page.evaluate(() => document.body.innerText);
    const id = (bodyText.match(/`([0-9a-f]{8,16})`/) ??
      bodyText.match(/"id"\s*:\s*"([0-9a-f]{8,16})"/) ?? [])[1] ?? DEMO_YOKAI_ID;
    log(`mcp: yokai id = ${id}`);

    // list
    await evalClickText(page, "tsukumogami_list");
    await settle(page, 700);
    await fillField(page, "path", DEMO_REPO);
    await evalClickText(page, "Execute Tool");
    await settle(page, 2400);

    // inspect
    await evalClickText(page, "tsukumogami_inspect");
    await settle(page, 700);
    await fillField(page, "path", DEMO_REPO);
    await fillField(page, "id", id);
    await evalClickText(page, "Execute Tool");
    await settle(page, 2400);

    // exorcise → ofuda
    await evalClickText(page, "tsukumogami_exorcise");
    await settle(page, 700);
    await fillField(page, "path", DEMO_REPO);
    await fillField(page, "id", id);
    await evalClickText(page, "Execute Tool");
    await settle(page, 3600); // ofuda markdown in results panel

    // agent fixes the code off-screen, commits, rescans with refresh
    await fixDemoRepo();
    await evalClickText(page, "tsukumogami_scan");
    await settle(page, 700);
    await fillField(page, "path", DEMO_REPO);
    await tickBox(page, "refresh");
    await settle(page, 300);
    await evalClickText(page, "Execute Tool");
    await settle(page, 5200); // purified diff visible — the payoff, linger
  } finally {
    postRecordCleanups.push(() => {
      proc.kill("SIGTERM");
      // inspector spawns children that survive SIGTERM of the npx wrapper
      execFileCb("pkill", ["-f", "mcp-inspector"], () => {});
    });
  }
}

async function actEngineering(page) {
  await page.goto("https://github.com/mori-tt/tsukumogami/tree/main/.kiro", {
    waitUntil: "networkidle",
  });
  await settle(page, 2600);
  await page.evaluate(() => window.scrollTo({ top: 420, behavior: "smooth" }));
  await settle(page, 2400);
  await page.goto("https://github.com/mori-tt/tsukumogami/tree/main/.kiro/hooks", {
    waitUntil: "networkidle",
  });
  await settle(page, 2600);
  await page.evaluate(() => window.scrollTo({ top: 200, behavior: "smooth" }));
  await settle(page, 1800);
  await page.goto(`file://${join(ASSETS, "tests.html")}`);
  await settle(page, 6000);
}

async function actClose(page) {
  await page.goto(`file://${join(ASSETS, "close.html")}`);
  await settle(page, 5000);
}

const ACTORS = {
  "s1-title": actTitle,
  "s2-problem": actProblem,
  "s3-web": actWeb,
  "s4-mcp": actMcp,
  "s5-engineering": actEngineering,
  "s6-close": actClose,
};

// ------------------------------------------------------------- ffmpeg ----

async function muxSegment(seg, videoPath, audioPath, duration) {
  const out = join(OUT, `${seg.id}.mp4`);
  await execFile("ffmpeg", [
    "-y",
    "-i", videoPath,
    "-i", audioPath,
    "-filter_complex",
    `[0:v]trim=duration=${duration},setpts=PTS-STARTPTS,fps=30,scale=${W}:${H},format=yuv420p[v];` +
    `[1:a]apad=whole_dur=${duration},asetpts=PTS-STARTPTS,aresample=44100[a]`,
    "-map", "[v]",
    "-map", "[a]",
    "-c:v", "libx264", "-preset", "medium", "-crf", "20",
    "-c:a", "aac", "-b:a", "160k",
    "-movflags", "+faststart",
    out,
  ]);
  return out;
}

async function concat(paths, finalPath) {
  const list = join(OUT, "concat.txt");
  await writeFile(
    list,
    paths.map((p) => `file '${p.replaceAll("'", "'\\''")}'`).join("\n"),
  );
  await execFile("ffmpeg", [
    "-y", "-f", "concat", "-safe", "0", "-i", list,
    "-c", "copy", "-movflags", "+faststart", finalPath,
  ]);
}

// ------------------------------------------------------------- main ----

async function main() {
  await mkdir(OUT, { recursive: true });
  const only = process.argv.slice(2);
  const segments = SEGMENTS.filter(
    (s) => only.length === 0 || only.includes(s.id),
  );

  const rebuilt = [];
  for (const seg of segments) {
    log(`${seg.id}: TTS`);
    const { aiff, duration } = await makeTts(seg);
    log(`${seg.id}: recording (${duration.toFixed(1)}s target)`);
    const webm = await recordSegment(seg.id, duration * 1000, ACTORS[seg.id]);
    rebuilt.push({ seg, aiff, duration, webm });
    log(`${seg.id}: recorded`);
  }

  for (const fn of postRecordCleanups.splice(0)) fn();

  // mux newly recorded segments
  for (const { seg, aiff, duration, webm } of rebuilt) {
    log(`${seg.id}: mux`);
    await muxSegment(seg, webm, aiff, duration);
  }

  // concat all segments (reusing existing mp4s for non-rebuilt ones)
  const parts = [];
  for (const seg of SEGMENTS) {
    const p = join(OUT, `${seg.id}.mp4`);
    if (!existsSync(p)) {
      log(`SKIP concat: ${seg.id}.mp4 missing (record it first)`);
      return;
    }
    parts.push(p);
  }
  const finalPath = join(OUT, "tsukumogami-demo.mp4");
  log("concat → final");
  await concat(parts, finalPath);
  const info = await stat(finalPath);
  const { stdout: dur } = await execFile("ffprobe", [
    "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", finalPath,
  ]);
  log(`DONE: ${finalPath} (${(info.size / 1e6).toFixed(1)} MB, ${parseFloat(dur).toFixed(1)}s)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
