const assert = require("node:assert/strict");
const {spawn} = require("node:child_process");
const {once} = require("node:events");
const fs = require("node:fs/promises");
const {tmpdir} = require("node:os");
const path = require("node:path");
const test = require("node:test");
const {setTimeout: sleep} = require("node:timers/promises");
const {pathToFileURL} = require("node:url");

async function poll(check, message) {
  const deadline = Date.now() + 12000;
  do {
    if (await check()) return;
    await sleep(60);
  } while (Date.now() < deadline);
  assert.fail(message);
}

test("pages and interactive evidence work in the assembled site", {timeout: 50000}, async (t) => {
  const site = path.resolve(process.env.PORTFOLIO_SITE_DIR || path.join(__dirname, ".."));
  const temp = path.resolve(tmpdir());
  const profile = await fs.mkdtemp(path.join(temp, "portfolio-smoke-"));
  const browser = process.env.PORTFOLIO_BROWSER || (
    process.platform === "win32"
      ? path.join(process.env.ProgramFiles, "Google", "Chrome", "Application", "chrome.exe")
      : "google-chrome"
  );
  const args = [
    "--headless=new", "--disable-gpu", "--no-first-run", "--remote-debugging-port=0",
    "--remote-debugging-address=127.0.0.1", "--user-data-dir=" + profile, "about:blank",
  ];
  if (process.platform === "linux") args.unshift("--no-sandbox", "--disable-dev-shm-usage");
  const chrome = spawn(browser, args, {stdio: ["ignore", "ignore", "pipe"], windowsHide: true});
  let browserErrors = "";
  chrome.stderr.on("data", (chunk) => { browserErrors = (browserErrors + chunk).slice(-3500); });
  let socket;
  t.after(async () => {
    socket?.close();
    if (chrome.exitCode === null && chrome.pid) {
      const exit = once(chrome, "exit");
      chrome.kill();
      await exit;
    }
    assert.equal(path.dirname(profile), temp);
    await fs.rm(profile, {recursive: true, force: true, maxRetries: 5, retryDelay: 60});
  });
  await once(chrome, "spawn");

  let port;
  await poll(async () => {
    if (chrome.exitCode !== null || chrome.signalCode) {
      assert.fail("Chrome stopped before opening its debugging port. " + browserErrors);
    }
    try {
      [port] = (await fs.readFile(path.join(profile, "DevToolsActivePort"), "utf8")).split(/\r?\n/);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
    return port;
  }, "Chrome did not open its local debugging port.").catch((error) => {
    error.message += " " + browserErrors;
    throw error;
  });
  const reply = await fetch("http://127.0.0.1:" + port + "/json/list");
  const page = (await reply.json()).find((target) => target.type === "page");
  assert.ok(page, "Chrome started without a page.");
  socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, {once: true});
    socket.addEventListener("error", reject, {once: true});
  });

  let nextId = 0;
  async function send(method, params) {
    const id = ++nextId;
    return new Promise((resolve, reject) => {
      function receive(event) {
        const body = JSON.parse(event.data);
        if (body.id !== id) return;
        socket.removeEventListener("message", receive);
        clearTimeout(timer);
        if (body.error) reject(new Error(body.error.message));
        else resolve(body.result);
      }
      const timer = setTimeout(() => {
        socket.removeEventListener("message", receive);
        reject(new Error("No reply to " + method));
      }, 5000);
      socket.addEventListener("message", receive);
      socket.send(JSON.stringify({id, method, params}));
    });
  }

  async function evaluate(expression) {
    const result = await send("Runtime.evaluate", {expression, returnByValue: true});
    assert.ok(!result.exceptionDetails, JSON.stringify(result.exceptionDetails));
    return result.result.value;
  }

  async function open(file, condition) {
    const url = pathToFileURL(path.join(site, file)).href;
    await send("Page.navigate", {url});
    await poll(
      () => evaluate("location.href === " + JSON.stringify(url) + " && (" + condition + ")"),
      "Interactive content did not initialize in " + file,
    );
  }

  await send("Emulation.setDeviceMetricsOverride", {width:390, height:850, deviceScaleFactor:1, mobile:true});
  await open("index.html", 'document.querySelector("[data-filter=analysis]")?.offsetWidth > 0');
  const projects = await evaluate('(() => {document.querySelector("[data-filter=analysis]").click();return [...document.querySelectorAll("[data-project-kind]:not([hidden])")].map(card=>card.dataset.projectKind);})()');
  assert.deepEqual(projects, ["analysis", "analysis", "analysis"]);

  await open("job-radar.html", 'document.querySelectorAll("[data-radar-results] tr").length === 10');
  const radar = await evaluate('(() => {const keyword=document.getElementById("radar-sample-keyword");keyword.value="SAMPLE-010";keyword.dispatchEvent(new Event("input",{bubbles:true}));return [document.querySelectorAll("[data-radar-results] tr").length,document.querySelectorAll("[data-radar-reviews] a").length];})()');
  assert.deepEqual(radar, [1, 2]);

  await open("auto-lifeos.html", 'document.querySelector("#inventory-replay")?.hidden === false');
  const replay = await evaluate('(() => {for(let i=0;i<3;i++)document.querySelector("[data-next]").click();return [document.querySelector("[data-stock]").textContent,document.querySelector("[data-transactions]").textContent];})()');
  assert.deepEqual(replay, ["1,320 g", "1"]);
});
