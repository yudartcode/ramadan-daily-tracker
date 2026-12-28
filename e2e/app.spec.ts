import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const KEY = "ramadan-daily:v1";
const DAY_8 = "2027-02-15T10:00:00+07:00";

const base = {
  settings: { year: 2027, startDate: "2027-02-08", totalDays: 30 },
  habits: [
    { id: "a", name: "Sahur" },
    { id: "b", name: "Puasa" },
    { id: "c", name: "Tarawih" },
  ],
  checks: {} as Record<string, unknown>,
};

type Seed = Record<string, unknown> | string | null;

/** Seeds storage once (not on later navigations) and fixes the clock. */
async function open(page: Page, path: string, { seed = base as Seed, time = DAY_8 } = {}) {
  await page.clock.install({ time: new Date(time) });
  if (seed !== null) {
    const raw = typeof seed === "string" ? seed : JSON.stringify({ state: seed, version: 1 });
    await page.goto("icon.svg");
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, raw]);
  }
  await page.goto(path);
  await expect(page.locator("h1")).toBeVisible();
}

const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "null")?.state, KEY);
const box = (page: Page, name: string) => page.getByRole("checkbox", { name });

test("ticks survive a reload and reach the dashboard", async ({ page }) => {
  await open(page, "today/");
  await box(page, "Sahur").check();
  await page.reload();
  await expect(box(page, "Sahur")).toBeChecked();
  await page.goto("./");
  await expect(page.getByLabel("Sahur hari ke-8")).toBeChecked();
});

test("two tabs keep each other's ticks", async ({ page, context }) => {
  await open(page, "today/");
  const other = await context.newPage();
  await other.clock.install({ time: new Date(DAY_8) });
  await other.goto("today/");
  await box(page, "Sahur").check();
  await box(page, "Puasa").check();
  await expect(box(other, "Puasa")).toBeChecked();
  await box(other, "Tarawih").check();
  await expect(box(page, "Tarawih")).toBeChecked();
  expect(Object.keys((await stored(page)).checks).sort()).toEqual(["a", "b", "c"]);
});

test.describe("storage problems", () => {
  for (const [name, seed] of [
    ["invalid JSON", "{bad"],
    ["missing habits", { ...base, habits: null }],
  ] as const) {
    test(`${name}: app starts, keeps a copy and says so`, async ({ page }) => {
      await open(page, "today/", { seed });
      await expect(page.getByText("Data tersimpan rusak")).toBeVisible();
      await expect(page.getByRole("heading", { name: "Siapkan Ramadanmu" })).toBeVisible();
      expect(await page.evaluate(() => localStorage.getItem("ramadan-daily:damaged"))).toBeTruthy();
    });
  }

  test("quirks saved by the first release are repaired, not lost", async ({ page }) => {
    await open(page, "today/", {
      seed: {
        settings: { year: 22028, startDate: "kapan", totalDays: 30 },
        habits: [{ id: "a", name: "" }, { id: "b", name: "Puasa" }],
        checks: { a: 5, b: [true, null, false] },
      },
    });
    await box(page, "Puasa").check();
    expect((await stored(page)).checks.b).toEqual([true, false, false, false, false, false, false, true]);
  });

  test("blocked storage: app works and warns", async ({ page }) => {
    await page.addInitScript(() =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new DOMException("denied", "SecurityError");
        },
      }),
    );
    await open(page, "today/", { seed: null });
    await expect(page.getByText("memblokir penyimpanan")).toBeVisible();
    await page.getByRole("button", { name: "Mulai" }).click();
    await box(page, "Puasa").check();
    await expect(box(page, "Puasa")).toBeChecked();
  });

  test("full storage: warns until a save succeeds", async ({ page }) => {
    await open(page, "today/");
    await page.evaluate(() => {
      const w = window as unknown as { real: typeof Storage.prototype.setItem };
      w.real = Storage.prototype.setItem;
      Storage.prototype.setItem = () => {
        throw new DOMException("full", "QuotaExceededError");
      };
    });
    await box(page, "Sahur").check();
    await expect(page.getByText("gagal disimpan")).toBeVisible();
    await page.evaluate(() => {
      Storage.prototype.setItem = (window as unknown as { real: typeof Storage.prototype.setItem }).real;
    });
    await box(page, "Puasa").check();
    await expect(page.getByText("gagal disimpan")).toBeHidden();
    expect(Object.keys((await stored(page)).checks)).toEqual(["a", "b"]);
  });
});

test.describe("backup", () => {
  const importFile = (page: Page, data: unknown) =>
    page.locator("input[type=file]").setInputFiles({
      name: "a.json",
      mimeType: "application/json",
      buffer: Buffer.from(typeof data === "string" ? data : JSON.stringify(data)),
    });

  for (const [name, data] of [
    ["not JSON", "zzz"],
    ["bad date", { ...base, settings: { ...base.settings, startDate: "kapan" } }],
    ["bad ticks", { ...base, checks: { a: 5 } }],
    ["duplicate IDs", { ...base, habits: [base.habits[0], base.habits[0]] }],
  ] as const) {
    test(`import rejects ${name} and keeps current data`, async ({ page }) => {
      await open(page, "settings/", { seed: { ...base, checks: { a: [true] } } });
      await importFile(page, data);
      await expect(page.getByText("Gagal mengimpor")).toBeVisible();
      expect((await stored(page)).checks).toEqual({ a: [true] });
    });
  }

  test("export, reset and import round trip; undo reverts", async ({ page }) => {
    page.on("dialog", (d) => d.accept());
    await open(page, "settings/", { seed: { ...base, checks: { a: [true] } } });
    const [file] = await Promise.all([page.waitForEvent("download"), page.getByText("Ekspor JSON").click()]);
    const text = readFileSync(await file.path(), "utf8");
    await expect(page.getByText("Backup terakhir: 15 Februari 2027")).toBeVisible();

    await page.getByRole("button", { name: "Reset data" }).click();
    expect((await stored(page)).checks).toEqual({});
    await page.getByRole("button", { name: "Urungkan" }).click();
    expect((await stored(page)).checks).toEqual({ a: [true] });

    await page.getByRole("button", { name: "Reset data" }).click();
    await importFile(page, text);
    await expect(page.getByText("berhasil diimpor")).toBeVisible();
    const s = await stored(page);
    expect(s.settings).toEqual(base.settings);
    expect(s.habits).toMatchObject(base.habits);
    expect(s.checks).toEqual({ a: [true] });
  });

  test("reminder appears after three active days and can be snoozed", async ({ page }) => {
    await open(page, "./", { seed: { ...base, checks: { a: [true, true, true] } } });
    await page.getByRole("button", { name: "Nanti" }).click();
    await expect(page.getByText("Belum pernah di-backup")).toBeHidden();
    await page.reload();
    await expect(page.locator("table")).toBeVisible();
    await expect(page.getByText("Belum pernah di-backup")).toBeHidden();
  });
});

test("undo offer is dropped once newer changes exist", async ({ page }) => {
  page.on("dialog", (d) => d.accept());
  await open(page, "settings/");
  await page.getByRole("button", { name: "Hapus Puasa" }).click();
  await expect(page.getByRole("button", { name: "Urungkan" })).toBeVisible();
  await page.getByRole("button", { name: "Turunkan Sahur" }).click();
  await expect(page.getByRole("button", { name: "Urungkan" })).toBeHidden();
});

test("the day advances at midnight", async ({ page }) => {
  await open(page, "today/", { time: "2027-02-15T23:58:00+07:00" });
  await expect(page.locator("h1")).toHaveText("Hari ke-8");
  await page.clock.runFor(5 * 60_000);
  await expect(page.locator("h1")).toHaveText("Hari ke-9");
});

test("future days are locked", async ({ page }) => {
  await open(page, "./");
  await expect(page.getByLabel("Sahur hari ke-8")).toBeEnabled();
  await expect(page.getByLabel("Sahur hari ke-9")).toBeDisabled();
});

test("streak stays visible before today is ticked", async ({ page }) => {
  await open(page, "today/", { seed: { ...base, checks: { a: Array(7).fill(true) } } });
  await expect(page.getByText("🔥 7 hari")).toBeVisible();
  await box(page, "Sahur").check();
  await expect(page.getByText("🔥 8 hari")).toBeVisible();
});

test("29-day month ends on day 29", async ({ page }) => {
  await open(page, "./", { seed: { ...base, settings: { ...base.settings, totalDays: 29 } } });
  await expect(page.getByText("Hari 21–29")).toBeVisible();
  await expect(page.getByLabel("Sahur hari ke-30")).toHaveCount(0);
});

test("a finished season is archived and the next one starts empty", async ({ page }) => {
  await open(page, "today/", { seed: { ...base, checks: { a: [true] } }, time: "2027-03-20T10:00:00+07:00" });
  await page.getByRole("button", { name: "Siapkan Ramadan 2028" }).click();
  await expect(page.getByText(/Ramadan dimulai \d+ hari lagi/)).toBeVisible();
  const s = await stored(page);
  expect(s.settings.startDate).toBe("2028-01-28");
  expect(s.checks).toEqual({});
  expect(s.habits).toHaveLength(3);
  expect(s.archives[0].checks).toEqual({ a: [true] });
  await page.goto("settings/");
  await expect(page.getByText("Ramadan 2027: 1.1%")).toBeVisible();
});

test("first run: choose habits and start", async ({ page }) => {
  await open(page, "today/", { seed: null });
  await box(page, "Sahur").check();
  await page.getByRole("button", { name: "Mulai" }).click();
  await expect(page.locator("h1")).toHaveText("Hari ke-8");
  expect((await stored(page)).habits).toHaveLength(9);
});

test("settings: pick a year, validate habit names", async ({ page }) => {
  await open(page, "settings/");
  const year = page.getByLabel("Tahun (label)");
  await expect(year).toHaveValue("2027");
  await year.selectOption("1448");
  expect((await stored(page)).settings.year).toBe(1448);

  const name = page.getByLabel("Nama habit 1", { exact: true });
  for (const bad of ["  ", "puasa"]) {
    await name.fill(bad);
    await name.blur();
    await expect(name).toHaveValue("Sahur");
  }
  await name.fill(" Sahur bersama ");
  await name.press("Enter");
  expect((await stored(page)).habits[0].name).toBe("Sahur bersama");
});

test("theme: arrow keys and browser bar colour", async ({ page }) => {
  await open(page, "settings/");
  await page.getByRole("radio", { name: "Sistem" }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("radio", { name: "Gelap" })).toBeFocused();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect
    .poll(() => page.locator("meta[name=theme-color]").evaluateAll((els) => els.map((e) => (e as HTMLMetaElement).content)))
    .toEqual(["#0d1714", "#0d1714"]);
});

const JAKARTA = { label: "Jakarta", lat: -6.18, lng: 106.83, timeZone: "Asia/Jakarta" };

test("target habit: done when the amount is reached", async ({ page }) => {
  await open(page, "settings/");
  await page.getByLabel("Jenis Puasa").selectOption("target");
  await page.getByLabel("Target Puasa").fill("3");
  await page.getByLabel("Satuan Puasa").fill("halaman");
  await page.getByLabel("Satuan Puasa").blur();
  await page.goto("today/");
  await expect(page.getByText("dari 3 halaman")).toBeVisible();
  await page.getByLabel("Jumlah Puasa").fill("2");
  await expect(box(page, "Puasa")).not.toBeChecked();
  await page.getByRole("button", { name: "Tambah Puasa" }).click();
  await expect(box(page, "Puasa")).toBeChecked();
  await page.getByRole("button", { name: "Kurangi Puasa" }).click();
  await expect(box(page, "Puasa")).not.toBeChecked();
  await box(page, "Puasa").check();
  await expect(page.getByLabel("Jumlah Puasa")).toHaveValue("3");
  await page.reload();
  await expect(page.getByLabel("Jumlah Puasa")).toHaveValue("3");
});

test("Kemenag schedule: opt in, used everywhere, kept offline, calculated as fallback", async ({ page }) => {
  const api = await mockQuran(page);
  const denpasar = { label: "Denpasar", lat: -8.65, lng: 115.22, timeZone: "Asia/Makassar" };
  await open(page, "settings/", { seed: { ...base, place: denpasar } });
  await expect(page.getByLabel("Provinsi")).toHaveValue("");
  expect(api.calls).toBe(0);
  await page.getByLabel("Provinsi").selectOption("Bali");
  await page.getByLabel("Kabupaten/kota").selectOption("Kota Denpasar");
  await expect(page.getByText("Data Kemenag melalui EQuran.id.")).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Unduh pengingat/ }).click()]);
  expect(readFileSync(await file.path(), "utf8").match(/SUMMARY:Buka puasa 18:44/g)).toHaveLength(30);

  api.down = true;
  await page.goto("today/");
  await expect(page.getByText("Data Kemenag melalui EQuran.id.")).toBeVisible();
  await expect(page.getByText("18:44")).toBeVisible();
  await page.getByRole("link", { name: "Jadwal sebulan" }).click();
  await expect(page.getByRole("row")).toHaveCount(31);
  await expect(page.locator("tr[aria-current=date]")).toContainText("8 Sen, 15 Feb");
  await expect(page.getByRole("cell", { name: "18:44" })).toHaveCount(30);

  await page.evaluate(() => caches.delete("jadwal-kemenag-v1"));
  await page.reload();
  await expect(page.getByText("Jadwal Kemenag belum bisa dimuat")).toBeVisible();
  await expect(page.getByRole("row")).toHaveCount(31);

  await page.goto("settings/");
  await page.getByLabel("Provinsi").selectOption("");
  expect((await stored(page)).place).toEqual(denpasar);
});

test("dua: opened on the daily page only when asked, searchable", async ({ page }) => {
  const api = await mockQuran(page);
  await open(page, "today/", { time: "2027-03-01T10:00:00+07:00" });
  await expect(page.getByText("Doa Berbuka Puasa")).toBeVisible();
  expect(api.calls).toBe(0);
  await page.getByText("Doa Malam Lailatul Qadar").click();
  await expect(page.getByText("arti 2")).toBeVisible();
  await page.getByRole("link", { name: "Semua doa" }).first().click();
  await expect(page.getByText("3 doa")).toBeVisible();
  await page.getByLabel("Cari doa").fill("kendaraan naik");
  await expect(page.getByText("1 doa")).toBeVisible();
  await page.getByText("Doa Naik Kendaraan").click();
  await expect(page.getByText("latin 3")).toBeVisible();
});

/** Stands in for EQuran.id. Counts requests, and can be switched to failing. */
async function mockQuran(page: Page) {
  const api = { calls: 0, down: false };
  await page.context().route("https://equran.id/**", (route) => {
    api.calls++;
    if (api.down) return route.abort();
    const url = new URL(route.request().url());
    const headers = { "Access-Control-Allow-Origin": "*" };
    if (url.pathname === "/api/doa") {
      const doa = (id: number, nama: string, grup: string) => ({ id, nama, grup, ar: "اَللَّهُمَّ", tr: `latin ${id}`, idn: `arti ${id}`, tentang: `sumber ${id}` });
      return route.fulfill({ headers, json: { data: [doa(1, "Doa Berbuka Puasa", "Puasa"), doa(2, "Doa Malam Lailatul Qadar", "Ramadhan"), doa(3, "Doa Naik Kendaraan", "Perjalanan")] } });
    }
    if (url.pathname.endsWith("/kabkota")) return route.fulfill({ headers, json: { data: ["Kab. Badung", "Kota Denpasar"] } });
    if (url.pathname.endsWith("/shalat")) {
      const [y, m] = [Number(url.searchParams.get("tahun")), Number(url.searchParams.get("bulan"))];
      const jadwal = Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => ({
        tanggal_lengkap: `${y}-${String(m).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`,
        imsak: "04:51", subuh: "05:01", terbit: "06:17", dzuhur: "12:37", ashar: "15:51", maghrib: "18:44", isya: "20:01",
      }));
      return route.fulfill({ headers, json: { data: { jadwal } } });
    }
    const surah = Number(url.pathname.split("/").pop());
    if (url.pathname.includes("/tafsir/")) {
      return route.fulfill({ headers, json: { data: { tafsir: [1, 2, 3].map((ayat) => ({ ayat, teks: `tafsir ${surah}:${ayat}` })) } } });
    }
    const count = { 1: 7, 2: 286, 108: 3 }[surah] ?? 0;
    const ayat = Array.from({ length: count }, (_, i) => ({
      nomorAyat: i + 1, teksArab: "الۤمّۤ", teksLatin: `latin ${surah}:${i + 1}`, teksIndonesia: `arti ${surah}:${i + 1}`,
    }));
    return route.fulfill({ json: { data: { ayat } }, headers: { "Access-Control-Allow-Origin": "*" } });
  });
  return api;
}

const TILAWAH = { ...base, habits: [...base.habits, { id: "t", name: "Tilawah Al-Qur'an" }] };

test("khatam: plan, read, undo, resume, and the habit follows", async ({ page }) => {
  await mockQuran(page);
  await open(page, "quran/", { seed: TILAWAH });
  // Day 8 of 30: 604 pages over the 23 days left.
  await expect(page.getByText("Sekitar 27 halaman per hari")).toBeVisible();
  await page.getByRole("button", { name: "Buat target" }).click();
  await expect(page.getByText("Hari ini 0 dari 27 halaman")).toBeVisible();
  expect((await stored(page)).habits[3]).toEqual({ id: "t", name: "Tilawah Al-Qur'an", kind: "target", target: 27, unit: "halaman" });

  await page.getByLabel(/Selesai sampai halaman/).fill("1");
  await page.getByRole("button", { name: "Simpan" }).click();
  await page.getByRole("link", { name: /Lanjutkan membaca/ }).click();
  await expect(page.locator("h1")).toHaveText("Al-Baqarah");
  await page.getByRole("button", { name: "Baca sampai sini Al-Baqarah: 7", exact: true }).click();
  await expect(page.getByText("terakhir dibaca")).toBeVisible();
  expect((await stored(page)).amounts.t[7]).toBe(2);
  await page.getByRole("button", { name: "Baca sampai sini Al-Baqarah: 255", exact: true }).click();
  expect((await stored(page)).checks.t[7]).toBe(true);
  await page.getByRole("button", { name: "Urungkan" }).click();
  expect((await stored(page)).amounts.t[7]).toBe(2);
  expect((await stored(page)).checks.t?.[7] ?? false).toBe(false);

  await page.goto("today/");
  await expect(page.getByLabel("Jumlah Tilawah Al-Qur'an")).toHaveValue("2");
  await page.getByRole("button", { name: "Tambah Tilawah Al-Qur'an" }).click();
  await expect(page.getByText("Halaman 3 dari 604 selesai")).toBeVisible();
  await page.getByRole("link", { name: /Lanjut khatam/ }).click();
  await expect(page).toHaveURL(/surat=2&ayat=17$/);
  await expect(page.locator("#ayat-17")).toBeInViewport();
});

test("khatam: deleting its habit removes the plan, undo brings it back", async ({ page }) => {
  page.on("dialog", (d) => d.accept());
  const habits = [...base.habits, { id: "t", name: "Tilawah", kind: "target", target: 21, unit: "halaman" }];
  await open(page, "settings/", { seed: { ...base, habits, quran: { khatam: { habitId: "t", times: 1, start: 0 } } } });
  await page.getByRole("button", { name: "Hapus Tilawah" }).click();
  expect((await stored(page)).quran.khatam).toBeNull();
  await page.getByRole("button", { name: "Urungkan" }).click();
  expect((await stored(page)).quran.khatam.habitId).toBe("t");
});

test("khatam: pages read before Ramadan count, but not for any day", async ({ page }) => {
  await open(page, "quran/", { seed: TILAWAH, time: "2027-01-10T10:00:00+07:00" });
  await page.getByRole("button", { name: "Buat target" }).click();
  await page.getByLabel(/Selesai sampai halaman/).fill("40");
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByText("Ramadan dimulai 29 hari lagi. Perlu sekitar 19 halaman per hari.")).toBeVisible();
  const s = await stored(page);
  expect(s.quran.khatam.start).toBe(40);
  expect(s.amounts.t).toEqual([]);
});

test("reader: options, bookmarks, surah search, unknown surah", async ({ page }) => {
  await mockQuran(page);
  await open(page, "quran/");
  await page.getByLabel("Cari surah").fill("kausar");
  await page.getByRole("link", { name: /Al-Kau[sṡ]ar/ }).click();
  await expect(page.getByText("latin 108:1")).toBeVisible();
  await page.getByLabel("Latin").uncheck();
  await expect(page.getByText("latin 108:1")).toBeHidden();
  await page.getByRole("button", { name: /Bookmark .*: 3/ }).click();
  await page.getByRole("link", { name: "Daftar surah" }).click();
  await expect(page.getByRole("heading", { name: "Bookmark (1)" })).toBeVisible();
  await page.goto("quran/baca/?surat=200");
  await expect(page.locator("h1")).toHaveText("Surah tidak ditemukan");
});

test("reader: opened surahs work without a connection, others can be retried", async ({ page }) => {
  const api = await mockQuran(page);
  await open(page, "quran/baca/?surat=108");
  await expect(page.getByText("arti 108:3")).toBeVisible();
  expect(api.calls).toBe(1);
  api.down = true;
  await page.reload();
  await expect(page.getByText("arti 108:3")).toBeVisible();
  await page.goto("quran/baca/?surat=1");
  await expect(page.getByText("belum bisa dimuat")).toBeVisible();
  api.down = false;
  await page.getByRole("button", { name: "Coba lagi" }).click();
  await expect(page.getByText("arti 1:7")).toBeVisible();
});

/** A quarter of a second of silence. */
function silence(): Buffer {
  const size = 2000;
  const wav = Buffer.alloc(44 + size, 128);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + size, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(8000, 28);
  wav.writeUInt16LE(1, 32);
  wav.writeUInt16LE(8, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(size, 40);
  return wav;
}

test("recitation: goes on to the last ayah, reciter is remembered, failure can be retried", async ({ page }) => {
  await mockQuran(page);
  const played: string[] = [];
  let down = false;
  await page.context().route("https://cdn.equran.id/**", (route) => {
    played.push(new URL(route.request().url()).pathname.split("/").slice(-2).join("/"));
    return down ? route.abort() : route.fulfill({ contentType: "audio/wav", body: silence() });
  });
  await open(page, "quran/baca/?surat=108");
  const bar = page.getByRole("region", { name: "Murottal" });
  await page.getByRole("button", { name: "Putar surah" }).click();
  await expect(bar).toBeVisible();
  await expect(bar).toBeHidden();
  expect([...new Set(played)]).toEqual([1, 2, 3].map((n) => `Misyari-Rasyid-Al-Afasi/10800${n}.mp3`));

  down = true;
  await page.getByRole("button", { name: /^Putar .*: 3$/ }).click();
  await expect(bar.getByRole("alert")).toBeVisible();
  await bar.getByLabel("Qari").selectOption("Yasser Al-Dosari");
  await expect(bar.getByRole("alert")).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect((await stored(page)).quran.qari).toBe("06");
  down = false;
  await bar.getByRole("button", { name: "Lanjutkan" }).click();
  await expect(bar).toBeHidden();
  expect(played.at(-1)).toBe("Yasser-Al-Dosari/108003.mp3");
});

test("tafsir: loaded once, when first opened", async ({ page }) => {
  const api = await mockQuran(page);
  await open(page, "quran/baca/?surat=108");
  await expect(page.getByText("arti 108:3")).toBeVisible();
  expect(api.calls).toBe(1);
  await page.locator("#ayat-2 summary").click();
  await expect(page.getByText("tafsir 108:2")).toBeVisible();
  await page.locator("#ayat-3 summary").click();
  await expect(page.getByText("tafsir 108:3")).toBeVisible();
  expect(api.calls).toBe(2);
});

test("daily ayah: follows the day without any request, and opens the reader", async ({ page }) => {
  const api = await mockQuran(page);
  await open(page, "today/");
  await expect(page.getByRole("heading", { name: "Ayat hari ke-8" })).toBeVisible();
  await page.getByRole("button", { name: "Sebelumnya" }).click();
  await expect(page.getByRole("heading", { name: "Ayat hari ke-7" })).toBeVisible();
  expect(api.calls).toBe(0);
  await page.getByRole("link", { name: /^QS\. / }).click();
  await expect(page).toHaveURL(/surat=3&ayat=133$/);
});

test("optional habit does not lower the score", async ({ page }) => {
  await open(page, "settings/");
  await page.getByLabel("Jenis Tarawih").selectOption("optional");
  await page.goto("today/");
  await box(page, "Sahur").check();
  await box(page, "Puasa").check();
  await expect(page.getByText("2/2 habit selesai")).toBeVisible();
});

test("excused day does not lower the score or break a streak", async ({ page }) => {
  const days = (n: number) => Array(n).fill(true);
  await open(page, "today/", { seed: { ...base, checks: { a: days(6), b: days(6), c: days(6) } } });
  await page.getByRole("button", { name: "Sebelumnya" }).click();
  await page.getByRole("checkbox", { name: /Hari uzur/ }).check();
  await expect(page.getByText("0 habit selesai, hari uzur")).toBeVisible();
  await page.getByRole("button", { name: "Ke hari ini" }).click();
  await expect(page.getByText("🔥 6 hari")).toHaveCount(3);
  for (const name of ["Sahur", "Puasa", "Tarawih"]) await box(page, name).check();
  await page.goto("./");
  await expect(page.getByText("100.0% sampai hari ini")).toBeVisible();
});

test("prayer times: pick a city, next time is shown, location is not exported", async ({ page }) => {
  await open(page, "today/", { time: "2027-02-15T17:30:00+07:00" });
  await page.getByRole("link", { name: "Pilih lokasi" }).click();
  await page.getByLabel("Kota terdekat").selectOption("Jakarta");
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByText("Ekspor JSON").click()]);
  expect(readFileSync(await file.path(), "utf8")).not.toContain("Jakarta");
  await page.goto("today/");
  await expect(page.getByText(/Buka puasa 4\d menit lagi/)).toBeVisible();
  await page.clock.runFor(60 * 60_000);
  await expect(page.getByText(/Isya .* lagi/)).toBeVisible();
});

test("prayer times: device location is rounded, refusal is explained", async ({ page, context }) => {
  await open(page, "settings/");
  await page.getByRole("button", { name: "Pakai lokasi saya" }).click();
  await expect(page.getByText(/Izin lokasi ditolak|Lokasi tidak ditemukan/)).toBeVisible();
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: -6.914744, longitude: 107.60981 });
  await page.getByRole("button", { name: "Pakai lokasi saya" }).click();
  await expect(page.getByText("Lokasi disimpan.")).toBeVisible();
  expect((await stored(page)).place).toEqual({ label: "Lokasi saya", lat: -6.91, lng: 107.61, timeZone: "Asia/Jakarta" });
});

test("reminder file has an alarm per day and reminder", async ({ page }) => {
  await open(page, "settings/", { seed: { ...base, place: JAKARTA } });
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Unduh pengingat/ }).click()]);
  expect(file.suggestedFilename()).toBe("pengingat-ramadan-2027.ics");
  expect(readFileSync(await file.path(), "utf8").match(/BEGIN:VALARM/g)).toHaveLength(90);
});

test("installable: manifest and its icons resolve under the base path", async ({ page, request, baseURL }) => {
  await open(page, "./");
  const url = new URL((await page.locator("link[rel=manifest]").getAttribute("href"))!, baseURL).href;
  const manifest = await (await request.get(url)).json();
  expect(new URL(manifest.start_url, url).href).toBe(`${baseURL}today/`);
  for (const path of [manifest.start_url, ...manifest.icons.map((i: { src: string }) => i.src)]) {
    expect((await request.get(new URL(path, url).href)).status(), path).toBe(200);
  }
});

test("navigation marks the current page, also without a trailing slash", async ({ page }) => {
  await open(page, "today");
  await expect(page).toHaveURL(/\/today\/$/);
  await expect(page.locator("header a[aria-current=page]")).toHaveText("Hari Ini");
});

test("offline: every page loads, ticks are saved, links work", async ({ page, context }) => {
  await open(page, "today/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  for (const path of ["./", "quran/", "quran/baca/?surat=2", "doa/", "jadwal/", "settings/", "today/"]) {
    await page.goto(path);
    await expect(page.locator("h1")).toBeVisible();
  }
  // Only the web font itself: its local() fallback may not exist on this computer. Includes a space, which is in another file.
  const fonts = page.evaluate(() => document.fonts.load("20px 'Scheherazade New'", "ا ب").then((f) => f.map((x) => x.status)));
  expect(await fonts).toEqual(["loaded", "loaded"]);
  await box(page, "Sahur").check();
  await page.getByRole("link", { name: "Dashboard" }).first().click();
  await expect(page.getByLabel("Sahur hari ke-8")).toBeChecked();
});

test("phone: today's column is in view and nothing overflows", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 780 });
  await open(page, "./", { seed: { ...base, habits: [...base.habits, { id: "w", name: "W".repeat(300) }] } });
  const x = (await page.getByLabel("Sahur hari ke-8").boundingBox())!.x;
  expect(x).toBeGreaterThan(137);
  expect(x).toBeLessThan(290);
  for (const path of ["./", "today/", "settings/", "quran/", "doa/", "jadwal/"]) {
    await page.goto(path);
    await expect(page.locator("h1")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  }
});

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`accessibility, ${colorScheme}`, () => {
    test.use({ colorScheme });
    for (const path of ["./", "today/", "settings/", "tidak-ada", "quran/", "quran/baca/?surat=108", "doa/", "jadwal/"]) {
      test(path, async ({ page }) => {
        await mockQuran(page);
        await open(page, path, { seed: { ...base, checks: { a: Array(8).fill(true) }, archives: [{ ...base, id: "x" }], place: JAKARTA, excused: [5],
          quran: { khatam: { habitId: "c", times: 2, start: 30 }, last: { surah: 108, ayah: 1 }, bookmarks: [{ surah: 2, ayah: 255 }] },
          habits: [base.habits[0], { ...base.habits[1], kind: "optional" }, { ...base.habits[2], kind: "target", target: 20, unit: "halaman" }] } });
        if (path === "doa/") await page.getByText("Doa Berbuka Puasa").click();
        if (path.includes("baca")) await expect(page.getByText("arti 108:3")).toBeVisible();
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      });
    }
    test("first run", async ({ page }) => {
      await open(page, "./", { seed: null });
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    });
  });
}

test("no console errors, titles and content security policy are set", async ({ page }) => {
  const errors: string[] = [];
  const titles = { "./": "Dashboard", "today/": "Hari Ini", "settings/": "Pengaturan", "quran/": "Al-Qur'an", "jadwal/": "Jadwal Imsakiyah" };
  await open(page, "./");
  // Only now: seeding opens a bare SVG, for which Chrome may ask for a favicon outside the base path.
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  for (const [path, title] of Object.entries(titles)) {
    const res = await page.goto(path);
    await expect(page).toHaveTitle(`${title} | Ramadan Daily`);
    expect(res!.status()).toBe(200);
    await expect(page.locator("meta[http-equiv=Content-Security-Policy]")).toHaveAttribute("content", /object-src 'none'/);
  }
  expect(errors).toEqual([]);
});
