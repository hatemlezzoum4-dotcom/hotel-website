// End-to-end checks of the public site (no database needed).
// Usage: BASE_URL=http://127.0.0.1:3100 node tests/e2e/public.cjs  (requires Playwright + Chromium)
const { chromium, devices } = require("playwright");
const assert = require("node:assert/strict");

(async () => {

const BASE = process.env.BASE_URL || "http://127.0.0.1:3000";
const results = [];
const test = async (name, fn) => {
  try { await fn(); results.push(["PASS", name]); } catch (e) { results.push(["FAIL", name, e.message.split("\n")[0]]); }
};
const iso = (d) => d.toISOString().slice(0, 10);
const inDays = (n) => iso(new Date(Date.now() + n * 86400000));

const browser = await chromium.launch();
const ctx = await browser.newContext({ reducedMotion: "reduce" });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

await test("root redirects using Accept-Language (ar)", async () => {
  const c = await browser.newContext({ locale: "ar-DZ", extraHTTPHeaders: { "accept-language": "ar-DZ,ar;q=0.9" } });
  const p = await c.newPage();
  await p.goto(BASE + "/");
  assert.match(p.url(), /\/ar$/);
  assert.equal(await p.getAttribute("html", "dir"), "rtl");
  await c.close();
});

await test("every page renders in fr/ar/en without overflow", async () => {
  for (const l of ["fr", "ar", "en"]) {
    for (const path of ["", "/chambres", "/chambres/chambre-single", "/restaurant", "/galerie", "/a-propos", "/contact", "/reservation"]) {
      const r = await page.goto(`${BASE}/${l}${path}`);
      assert.equal(r.status(), 200, `${l}${path}`);
      const ov = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(ov <= 0, `overflow ${ov}px on ${l}${path}`);
      assert.equal(await page.locator("h1").count() >= 1, true, `h1 on ${l}${path}`);
    }
  }
});

await test("historical prices are labelled as indicative", async () => {
  await page.goto(`${BASE}/fr/chambres`);
  await page.getByText("4 500 DA").first().waitFor();
  assert.ok(await page.getByText("Tarif indicatif, à confirmer auprès de l’hôtel").count() >= 2);
});

await test("booking: empty submit shows translated client errors (fr)", async () => {
  await page.goto(`${BASE}/fr/reservation`);
  await page.getByRole("button", { name: "Envoyer la demande" }).click();
  await page.getByText("Ce champ est obligatoire.").first().waitFor();
  assert.ok(await page.locator("[aria-invalid='true']").count() >= 4);
});

await test("booking: check-out before check-in is rejected", async () => {
  await page.fill("#b-checkIn", inDays(10));
  await page.fill("#b-checkOut", inDays(8));
  await page.locator("#b-checkOut").blur();
  await page.getByText("La date de départ doit être après la date d’arrivée.").waitFor();
});

await test("booking: capacity check (3 guests in 1 single room)", async () => {
  await page.selectOption("#b-roomId", { index: 0 });
  await page.fill("#b-guests", "3");
  await page.locator("#b-guests").blur();
  await page.getByText(/Trop de personnes/).waitFor();
});

await test("booking: valid request is stored (reference shown) or reports missing configuration", async () => {
  await page.fill("#b-checkIn", inDays(10));
  await page.fill("#b-checkOut", inDays(13));
  await page.fill("#b-guests", "1");
  await page.fill("#b-fullName", "Test Client");
  await page.fill("#b-phone", "+213 555 12 34 56");
  await page.fill("#b-email", "client@example.com");
  await page.getByText("3 nuit(s)").waitFor();
  await page.getByText("13 500 DA").waitFor(); // indicative estimate 3 × 4 500
  await page.getByRole("button", { name: "Envoyer la demande" }).click();
  // Without Supabase the form explains it is not configured; with Supabase a reference is returned.
  await page.getByText(/Le service en ligne n’est pas encore configuré|ES-\d{6}-[A-Z0-9]{5}/).first().waitFor({ timeout: 10000 });
});

await test("booking: ?chambre= preselects the room", async () => {
  await page.goto(`${BASE}/en/reservation?chambre=chambre-double`);
  const label = await page.locator("#b-roomId option:checked").textContent();
  assert.match(label, /Double/);
});

await test("booking: Arabic validation messages", async () => {
  await page.goto(`${BASE}/ar/reservation`);
  await page.getByRole("button", { name: "إرسال الطلب" }).click();
  await page.getByText("هذا الحقل إلزامي.").first().waitFor();
});

await test("contact: invalid email + short message are flagged", async () => {
  await page.goto(`${BASE}/en/contact`);
  await page.fill("#c-fullName", "Jo");
  await page.fill("#c-email", "nope");
  await page.fill("#c-message", "short");
  await page.getByRole("button", { name: "Send message" }).click();
  await page.getByText("Invalid email address.").waitFor();
  await page.getByText("Text too short.").waitFor();
});

await test("map loads only after consent", async () => {
  await page.goto(`${BASE}/fr/contact`);
  assert.equal(await page.locator("iframe").count(), 0);
  await page.getByRole("button", { name: "Afficher la carte interactive" }).click();
  await page.locator("iframe[src*='maps.google.com']").waitFor({ state: "attached" });
});

await test("mobile menu + language switcher keep the current page", async () => {
  const m = await browser.newContext({ ...devices["iPhone 13"], reducedMotion: "reduce" });
  const p = await m.newPage();
  await p.goto(`${BASE}/fr/restaurant`);
  await p.getByRole("button", { name: "Menu" }).click();
  await p.locator("#mobile-menu").getByRole("link", { name: "English" }).click();
  await p.waitForURL(`${BASE}/en/restaurant`);
  const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(ov <= 0);
  await m.close();
});

await test("admin routes redirect to login when signed out", async () => {
  await page.goto(`${BASE}/fr/admin/reservations`);
  assert.match(page.url(), /\/fr\/admin\/login/);
});

await test("SEO: metadata, hreflang and JSON-LD", async () => {
  await page.goto(`${BASE}/en`);
  assert.ok((await page.title()).includes("El Sahel"));
  assert.equal(await page.locator("link[rel='alternate'][hreflang='ar']").count(), 1);
  const ld = JSON.parse(await page.locator("script[type='application/ld+json']").textContent());
  assert.equal(ld["@type"], "Hotel");
  assert.equal(ld.telephone, undefined, "unverified phone must not be published as structured data");
});

await test("no uncaught page errors", async () => { assert.deepEqual(errors, []); });

await browser.close();
for (const r of results) console.log(r.join("  "));
const failed = results.filter((r) => r[0] === "FAIL").length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
})();
