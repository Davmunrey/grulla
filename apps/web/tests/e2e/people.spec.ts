import { expect, test } from "@playwright/test";

// People at work on the public site (landing-legal amendment A13, issue 890).
const PAGES = ["/product", "/ens", "/security", "/consultancies", "/auditors", "/audit-rehearsal", "/frameworks", "/frameworks/iso-27001", "/help"];

for (const [width, height] of [[320, 640], [375, 700], [1024, 700], [1280, 650], [1280, 800], [1920, 950]] as const) {
  test(`the team arrives beside its tasks, and nothing crosses the copy at ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const team = page.locator(".team");
    const { top, distance } = await team.evaluate((el) => { const r = el.getBoundingClientRect(); return { top: r.top + scrollY, distance: r.height - innerHeight }; });
    for (let step = 0; step <= 12; step++) {
      await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), top + Math.max(0, distance) * step / 12);
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      const crossed = await team.evaluate((el) => {
        const hit = (a: DOMRect, b: DOMRect) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3;
        const seen = (e: Element) => Number(getComputedStyle(e).opacity) > 0.1;
        const copy = el.querySelector(".team-copy")!;
        const range = document.createRange();
        const lines = seen(copy) ? [...copy.children].flatMap((c) => { range.selectNodeContents(c); return [...range.getClientRects()]; }) : [];
        const out = [...el.querySelectorAll(".team-parts li")].filter((li) => seen(li) && lines.some((line) => hit(line, li.getBoundingClientRect()))).map((li) => li.textContent);
        const boxes = [...el.querySelectorAll(".team-parts li")].filter(seen).map((li) => li.getBoundingClientRect());
        const deep = (a: DOMRect, b: DOMRect) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > a.height / 2;
        if (boxes.some((a, i) => boxes.slice(i + 1).some((b) => deep(a, b)))) out.push("a task covers another");
        if (document.documentElement.scrollWidth > innerWidth) out.push("the page scrolls sideways");
        return out;
      });
      expect(crossed, `step ${step}`).toEqual([]);
    }
    // The copy ends above the heads: in the photo they start at 37 % of its height.
    const gap = await team.evaluate((el) => {
      const img = el.querySelector("img")!, box = img.getBoundingClientRect(), drawn = Math.max(box.height, box.width * 1192 / 1800);
      const top = box.top + (box.height - drawn) * parseFloat(getComputedStyle(img).objectPosition.split(" ")[1]!) / 100;
      return top + drawn * 0.37 - el.querySelector(".team-copy")!.getBoundingClientRect().bottom;
    });
    expect(gap).toBeGreaterThanOrEqual(0);
    // At the end every task is whole on screen, flat and apart from the others.
    const tasks = await team.locator(".team-parts li").evaluateAll((all) => all.map((li) => { const r = li.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, opacity: getComputedStyle(li).opacity }; }));
    expect(tasks).toHaveLength(3);
    for (const [i, a] of tasks.entries()) {
      expect(a.opacity).toBe("1");
      expect(a.top).toBeGreaterThanOrEqual(0);
      expect(a.bottom).toBeLessThanOrEqual(height + 1);
      expect(a.left).toBeGreaterThanOrEqual(0);
      expect(a.right).toBeLessThanOrEqual(width + 1);
      for (const b of tasks.slice(i + 1)) expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(true);
    }
  });
}

test("each scene loads its photo, keeps the sentence off it and never widens the page", async ({ page }) => {
  test.setTimeout(120_000);
  for (const path of PAGES) for (const width of [375, 1024, 1280, 2560]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(path);
    const scene = page.locator(".people-scene");
    await expect(scene, path).toHaveCount(1);
    await scene.evaluate((el) => { const r = el.getBoundingClientRect(); scrollTo({ top: r.top + scrollY - (innerHeight - r.height) / 2, behavior: "instant" }); });
    await expect.poll(() => scene.locator("img").evaluate((img: HTMLImageElement) => img.naturalWidth), { message: path }).toBeGreaterThan(0);
    await expect(scene.locator(".people-line")).toHaveCSS("opacity", "1");
    const apart = await scene.evaluate((el) => {
      const photo = el.querySelector(".people-photo")!.getBoundingClientRect(), line = el.querySelector(".people-line")!.getBoundingClientRect();
      return line.top >= photo.bottom || line.left >= photo.right || line.right <= photo.left;
    });
    expect(apart, `${path} at ${width}`).toBe(true);
    // Room for a few words on each line, in the letter's own size: the column never shrinks as the window grows.
    expect(await scene.locator(".people-line").evaluate((el) => el.getBoundingClientRect().width / parseFloat(getComputedStyle(el).fontSize)), `${path} at ${width}`).toBeGreaterThan(8);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${path} at ${width}`).toBeLessThanOrEqual(0);
  }
});

test("with reduced motion the team and the scenes stand still in their final place", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of ["/", "/auditors"]) {
    await page.goto(path);
    const moving = await page.locator(":is(.team, .people-scene) *").evaluateAll((all) => all.filter((el) => getComputedStyle(el).animationName !== "none" || getComputedStyle(el).opacity !== "1").length);
    expect(moving, path).toBe(0);
  }
});
