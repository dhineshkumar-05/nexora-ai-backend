const PLATFORMS = {
  flipkart: {
    name: "Flipkart",
    buildUrl: (query) =>
      `https://www.flipkart.com/search?q=${encodeURIComponent(query)}`,
    waitFor: "a[href*='/p/']",
  },
  amazon: {
    name: "Amazon",
    buildUrl: (query) =>
      `https://www.amazon.in/s?k=${encodeURIComponent(query)}`,
    waitFor: "[data-component-type='s-search-result']",
  },
  meesho: {
    name: "Meesho",
    buildUrl: (query) =>
      `https://www.meesho.com/search?q=${encodeURIComponent(query)}`,
    waitFor: "a[href*='/p/']",
  },
  myntra: {
    name: "Myntra",
    buildUrl: (query) => {
      const slug = query
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      return `https://www.myntra.com/${slug}?rawQuery=${encodeURIComponent(query)}`;
    },
    waitFor: "li.product-base",
  },
};

// This function runs inside the browser page
const extractInPage = ({ platform, platformName }) => {
  const PRICE_RE = /(?:₹|Rs\.?)\s?[\d,]+(?:\.\d+)?/;
  const clean = (s) => (s || "").replace(/\s+/g, " ").trim();

  const abs = (href) => {
    try {
      return new URL(href, window.location.origin).href;
    } catch {
      return null;
    }
  };

  // Picks the biggest image in the card and handles lazy-loaded images
  const pickImage = (root) => {
    const imgs = [...root.querySelectorAll("img")].sort(
      (a, b) => b.width * b.height - a.width * a.height
    );
    const img = imgs[0];
    if (!img) return null;

    const srcset = img.getAttribute("srcset");
    const fromSet = srcset
      ? srcset.split(",").pop().trim().split(/\s+/)[0]
      : null;

    return (
      [
        img.currentSrc,
        img.getAttribute("src"),
        img.getAttribute("data-src"),
        fromSet,
      ].find((s) => s && !s.startsWith("data:")) || null
    );
  };

  // Climb from the link up to the card that holds price + image
  const findCard = (anchor) => {
    let el = anchor;
    for (let i = 0; i < 6 && el.parentElement; i++) {
      const parent = el.parentElement;
      const links = new Set(
        [...parent.querySelectorAll("a[href*='/p/']")].map((a) =>
          a.getAttribute("href").split("?")[0]
        )
      );
      if (links.size > 1) break;
      el = parent;
      if (PRICE_RE.test(el.innerText || "") && el.querySelector("img")) break;
    }
    return el;
  };

  // Flipkart and Meesho
  const genericCards = () => {
    const seen = new Set();
    const items = [];

    document.querySelectorAll("a[href*='/p/']").forEach((anchor) => {
      const href = anchor.getAttribute("href");
      const key = href.split("?")[0];
      if (seen.has(key)) return;

      const card = findCard(anchor);
      const lines = (card.innerText || "")
        .split("\n")
        .map(clean)
        .filter(Boolean);

      const imgAlt = card.querySelector("img")?.getAttribute("alt");
      const title =
        anchor.getAttribute("title") ||
        imgAlt ||
        lines.find(
          (l) =>
            l.length > 3 &&
            !PRICE_RE.test(l) &&
            !/^[\d.]+$/.test(l) &&
            !/off$/i.test(l)
        ) ||
        "";

      if (!title) return;

      seen.add(key);
      items.push({
        title: clean(title),
        price: (card.innerText.match(PRICE_RE) || [""])[0],
        rating: lines.find((l) => /^[0-5](\.\d)?$/.test(l)) || "",
        image: pickImage(card),
        productUrl: abs(href),
        isSponsored: false,
      });
    });

    return items;
  };

  // Amazon (with sponsored detection)
  const amazonCards = () =>
    [...document.querySelectorAll("[data-component-type='s-search-result']")]
      .map((el) => {
        const asin = el.getAttribute("data-asin");
        if (!asin) return null;

        const title = clean(el.querySelector("h2")?.innerText);
        if (!title) return null;

        const isSponsored =
          !!el.querySelector(
            ".puis-sponsored-label-text, [aria-label*='Sponsored' i]"
          ) ||
          (el.querySelector("h2 a")?.getAttribute("href") || "").includes(
            "/sspa/"
          );

        const price = clean(
          el.querySelector(".a-price:not(.a-text-price) .a-offscreen")
            ?.textContent
        );
        const mrp = clean(
          el.querySelector(".a-price.a-text-price .a-offscreen")?.textContent
        );

        return {
          title,
          price,
          mrp,
          rating: clean(
            el.querySelector(".a-icon-alt")?.textContent ||
              el.querySelector("[aria-label*='out of 5']")?.getAttribute("aria-label")
          ),
          image: el.querySelector("img.s-image")?.getAttribute("src") || null,
          productUrl: `${window.location.origin}/dp/${asin}`,
          isSponsored,
        };
      })
      .filter(Boolean);

  // Myntra
  const myntraCards = () =>
    [...document.querySelectorAll("li.product-base")]
      .map((el) => {
        const anchor = el.querySelector("a");
        const brand = clean(el.querySelector(".product-brand")?.textContent);
        const name = clean(el.querySelector(".product-product")?.textContent);
        const title = clean(`${brand} ${name}`);
        if (!title || !anchor) return null;

        const price =
          clean(el.querySelector(".product-discountedPrice")?.textContent) ||
          clean(el.querySelector(".product-price")?.textContent);

        return {
          title,
          price: (price.match(PRICE_RE) || [price])[0] || "",
          rating: clean(
            el.querySelector(".product-ratingsContainer span")?.textContent
          ),
          image: pickImage(el),
          productUrl: abs(anchor.getAttribute("href")),
          isSponsored: false,
        };
      })
      .filter(Boolean);

  let items = [];
  if (platform === "amazon") items = amazonCards();
  else if (platform === "myntra") items = myntraCards();
  else items = genericCards();

  // Keep only the number from every rating ("4.2 out of 5 stars" -> "4.2")
  const ratingNumber = (text) => {
    const match = (text || "").match(/\d+(\.\d+)?/);
    const value = match ? Number(match[0]) : 0;
    return value > 0 && value <= 5 ? String(value) : "";
  };

  return items.map((item) => ({
    ...item,
    rating: ratingNumber(item.rating),
    source: platformName,
  }));
};

// Scrolls the page so lazy-loaded images and prices appear
const autoScroll = async (page) => {
  for (let i = 0; i < 6; i++) {
    await page.evaluate(() => window.scrollBy(0, window.innerHeight));
    await page.waitForTimeout(600);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
};

const scrapeProductsFromPlatform = async (
  platform,
  query,
  browser,
  { includeSponsored = true } = {}
) => {
  const config = PLATFORMS[platform];
  if (!config) throw new Error(`Unsupported platform: ${platform}`);

  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
    locale: "en-IN",
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  });
  const page = await context.newPage();

  try {
    await page.goto(config.buildUrl(query), {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });

    await page
      .waitForSelector(config.waitFor, { timeout: 15000 })
      .catch(() => {});

    await autoScroll(page);

    let products = await page.evaluate(extractInPage, {
      platform,
      platformName: config.name,
    });

    if (!includeSponsored) {
      products = products.filter((p) => !p.isSponsored);
    }

    if (!products.length) {
      // Screenshot helps you see if the site blocked you
      await page.screenshot({ path: `debug-${platform}.png` });
      console.warn(`${config.name}: 0 products, saved debug-${platform}.png`);
    }

    return products.slice(0, 20).map((p) => ({
      ...p,
      price: p.price || "Price not available",
      rating: p.rating || "",
    }));
  } catch (error) {
    console.error(`${config.name} scraping error:`, error.message);
    return [];
  } finally {
    await context.close();
  }
};

module.exports = { PLATFORMS, scrapeProductsFromPlatform };