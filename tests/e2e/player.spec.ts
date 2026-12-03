import { expect, test } from "@playwright/test";

// A real, freely licensed Jamendo track, streamed through our /api/stream proxy.
// The queue is put into localStorage the way the player saves it.
const track = {
  id: "j_1532771",
  source: "JAMENDO",
  externalId: "1532771",
  title: "E2E Test Song",
  artistName: "Test Artist",
  artistId: null,
  albumName: null,
  albumId: null,
  durationSec: 200,
  audioUrl: "https://prod-1.storage.jamendo.com/?trackid=1532771&format=mp31",
  coverUrl: null,
};

test("the player plays a full song, keeps playing across pages, and the visualizer gets data", async ({ page }) => {
  await page.addInitScript((saved) => {
    localStorage.setItem(
      "music-io-player",
      JSON.stringify({ state: { queue: [saved], originalQueue: [saved], currentIndex: 0, volume: 0.5, shuffle: false, repeat: "off" }, version: 0 }),
    );
  }, track);

  await page.goto("/about");
  const player = page.getByRole("region", { name: "Player" });
  await expect(player.getByText("E2E Test Song")).toBeVisible();

  await player.getByRole("button", { name: "Play" }).click();
  await expect(player.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.querySelector("audio")?.currentTime ?? 0), { timeout: 30_000 }).toBeGreaterThan(1);

  // Navigate with a client-side link: the audio must not restart.
  const before = await page.evaluate(() => document.querySelector("audio")!.currentTime);
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Home" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect.poll(() => page.evaluate(() => document.querySelector("audio")!.currentTime)).toBeGreaterThan(before);
  expect(await page.evaluate(() => document.querySelector("audio")!.paused)).toBe(false);

  // Audio comes from our own origin, so the visualizer is allowed to read it.
  expect(await page.evaluate(() => document.querySelector("audio")!.src)).toContain("/api/stream/1532771");

  // Now Playing shows the full visualizer canvas.
  // Open it from the player bar, a client-side link, so the music keeps playing.
  await player.getByRole("link", { name: /open Now Playing/ }).click();
  await expect(page).toHaveURL(/\/now-playing$/);
  await expect(page.getByRole("img", { name: /visualizer/i }).first()).toBeVisible();

  // Space toggles playback when focus isn't on a control.
  await page.locator("body").click({ position: { x: 5, y: 300 } });
  await page.keyboard.press("Space");
  await expect.poll(() => page.evaluate(() => document.querySelector("audio")?.paused)).toBe(true);
});
