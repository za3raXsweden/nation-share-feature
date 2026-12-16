const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const original = "https://nation.dev/community/7NnsDJqE16-TbsgruhxOf";
let browser;
before(async () => {
  browser = await chromium.launch({ executablePath: process.env.CHROME });
});
after(() => browser?.close());
async function open(t, width = 1200) {
  const page = await browser.newPage({ viewport: { width, height: 760 } });
  t.after(() => page.close());
  await page.route("**/*", (route) => {
    const file =
      new URL(route.request().url()).pathname.split("/").pop() || "index.html";
    return ["index.html", "styles.css", "share.js", "summit.svg"].includes(
      file,
    )
      ? route.fulfill({ path: file })
      : route.abort();
  });
  await page.goto("https://demo.github.io/nation/?token=secret#private");
  await page.click("#shareBtn");
  return page;
}
for (const width of [320, 390, 1200])
  test("dialog and keyboard at " + width, async (t) => {
    const p = await open(t, width);
    assert.ok(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          shareDialog.scrollWidth <= shareDialog.clientWidth &&
          shareBtn.offsetHeight >= 44 &&
          document.images[0].naturalWidth > 0,
      ),
    );
    await p.keyboard.press("Escape");
    assert.equal(await p.evaluate(() => document.activeElement.id), "shareBtn");
  });
test("read-only post link and invalid destinations", async (t) => {
  const p = await open(t);
  assert.equal(await p.inputValue("#postUrl"), original);
  assert.equal(await p.locator("#postUrl").isEditable(), false);
  assert.doesNotMatch(await p.innerText("dialog"), /paste/i);
  for (const value of [
    "",
    "https://demo.github.io/nation/",
    "javascript:alert(1)",
    "https://user@example.com",
    "http://127.1",
    "http://192.168.1.1",
    "http://[::1]",
    "https://localhost.",
    "bad",
  ]) {
    await selectPost(p, value);
    assert.equal(await p.inputValue("#postUrl"), "");
    assert.equal(await p.locator(".platform[href]").count(), 0, value);
    assert.ok(await p.isDisabled("#copyBtn"));
  }
});
async function selectPost(p, url) {
  await p.click("#closeBtn");
  await p
    .locator(".post")
    .evaluate((post, url) => (post.dataset.postUrl = url), url);
  await p.click("#shareBtn");
}
test("platforms preserve URL parameters and isolate external tabs", async (t) => {
  const p = await open(t);
  await checkPlatforms(p, original);
  const url = original + "?a=1&b=2#section";
  await selectPost(p, url);
  await checkPlatforms(p, url);
});
async function checkPlatforms(p, url) {
  for (const [id, target, key] of [
    ["linkedin", "https://www.linkedin.com/sharing/share-offsite/", "url"],
    ["facebook", "https://www.facebook.com/sharer/sharer.php", "u"],
    ["whatsapp", "https://api.whatsapp.com/send", "text"],
    ["twitter", "https://twitter.com/intent/tweet", "url"],
  ]) {
    const a = p.locator("#" + id);
    const u = new URL(await a.getAttribute("href"));
    assert.equal(u.origin + u.pathname, target);
    assert.equal(
      u.searchParams.get(key),
      id === "whatsapp" ? (await p.innerText("h1")) + " " + url : url,
    );
    if (id === "twitter")
      assert.equal(u.searchParams.get("text"), await p.innerText("h1"));
    assert.equal(await a.getAttribute("rel"), "noopener noreferrer");
    assert.equal(await a.getAttribute("target"), "_blank");
  }
}
test("copy and manual fallback", async (t) => {
  const p = await open(t);
  await p.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: (text) => (window.copied = text) },
    }),
  );
  await p.click("#copyBtn");
  assert.equal(await p.evaluate(() => window.copied), original);
  await p.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject();
    document.execCommand = () => false;
  });
  await p.click("#copyBtn");
  await p.waitForSelector("#status.error");
  assert.ok(
    await p.evaluate(
      () =>
        postUrl.selectionEnd - postUrl.selectionStart === postUrl.value.length,
    ),
  );
});
test("local preview shares the original link and title", async (t) => {
  const p = await open(t, 375);
  await p.addInitScript(() =>
    Object.defineProperty(navigator, "share", {
      value: async (data) => (window.shared = data),
    }),
  );
  await p.goto("http://localhost:3000/");
  await p.click("#shareBtn");
  assert.equal(await p.inputValue("#postUrl"), original);
  await p.click("#nativeBtn");
  assert.deepEqual(await p.evaluate(() => window.shared), {
    url: original,
    title: await p.innerText("h1"),
  });
  await p.click("#closeBtn");
  assert.equal(await p.locator("dialog").isVisible(), false);
});
