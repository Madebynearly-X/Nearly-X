import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";

const themeScript = await readFile(new URL("../theme.js", import.meta.url), "utf8");
const themeStyles = await readFile(new URL("../theme.css", import.meta.url), "utf8");
const siteStyles = await readFile(new URL("../styles.css", import.meta.url), "utf8");

function createBrowser({ prefersDark = false, storage = new Map() } = {}) {
  const documentEvents = new Map();
  const mediaEvents = new Map();
  let matchMediaCalls = 0;
  const buttonEvents = new Map();
  const buttonAttributes = new Map();
  const root = {
    dataset: {},
    classes: new Set(),
    classList: {
      toggle(name, enabled) {
        if (enabled) root.classes.add(name);
        else root.classes.delete(name);
      },
      remove(name) {
        root.classes.delete(name);
      },
    },
  };
  const meta = { content: "#f5f5f7" };
  const button = {
    setAttribute(name, value) {
      buttonAttributes.set(name, value);
    },
    replaceChildren(icon) {
      this.icon = icon;
    },
    addEventListener(name, handler) {
      buttonEvents.set(name, handler);
    },
  };
  const contactLink = {};
  const nav = {
    insertedBefore: null,
    querySelector(selector) {
      return selector === ".button" ? contactLink : null;
    },
    insertBefore(element, reference) {
      this.insertedBefore = { element, reference };
    },
  };
  const document = {
    documentElement: root,
    querySelector(selector) {
      if (selector === 'meta[name="theme-color"]') return meta;
      return selector === "[data-nav]" ? nav : null;
    },
    addEventListener(name, handler) {
      documentEvents.set(name, handler);
    },
    createElement() {
      return button;
    },
    createElementNS(namespace, name) {
      return {
        name,
        attributes: new Map(),
        setAttribute(attribute, value) {
          this.attributes.set(attribute, value);
        },
        append() {},
      };
    },
  };
  const media = {
    matches: prefersDark,
    addEventListener(name, handler) {
      mediaEvents.set(name, handler);
    },
  };
  const warnings = [];
  const window = {
    localStorage: {
      getItem(key) {
        return storage.get(key) ?? null;
      },
      setItem(key, value) {
        storage.set(key, value);
      },
    },
    matchMedia() {
      matchMediaCalls += 1;
      return media;
    },
    dispatchEvent() {},
    setTimeout() {},
  };
  runInNewContext(themeScript, {
    window,
    document,
    CustomEvent: class {
      constructor(name, options) {
        this.type = name;
        this.detail = options.detail;
      }
    },
    console: { warn: (...args) => warnings.push(args) },
  });
  const initialTheme = root.dataset.theme;
  documentEvents.get("DOMContentLoaded")();

  return {
    button,
    buttonAttributes,
    buttonEvents,
    initialTheme,
    matchMediaCalls,
    mediaEvents,
    meta,
    nav,
    root,
    storage,
    warnings,
  };
}

test("first-time visitors get light mode regardless of the system preference", () => {
  const browser = createBrowser({ prefersDark: true });

  assert.equal(browser.initialTheme, "light");
  assert.equal(browser.root.dataset.theme, "light");
  assert.equal(browser.meta.content, "#f5f5f7");
  assert.equal(browser.buttonAttributes.get("aria-label"), "Switch to dark mode");
  assert.equal(browser.matchMediaCalls, 0);
});

test("a manual theme choice persists and is restored on the next page load", () => {
  const storage = new Map();
  const firstVisit = createBrowser({ prefersDark: true, storage });

  assert.equal(firstVisit.initialTheme, "light");
  firstVisit.buttonEvents.get("click")();

  assert.equal(firstVisit.root.dataset.theme, "dark");
  assert.equal(storage.get("nearly-theme"), "dark");
  assert.equal(firstVisit.buttonAttributes.get("aria-label"), "Switch to light mode");

  const nextVisit = createBrowser({ prefersDark: false, storage });
  assert.equal(nextVisit.initialTheme, "dark");
  assert.equal(nextVisit.buttonAttributes.get("aria-pressed"), "true");
  nextVisit.buttonEvents.get("click")();

  assert.equal(nextVisit.root.dataset.theme, "light");
  assert.equal(storage.get("nearly-theme"), "light");
});

test("the initial theme is applied before the page finishes loading", () => {
  const browser = createBrowser({ prefersDark: true });

  assert.equal(browser.initialTheme, "light");
  assert.equal(browser.root.dataset.theme, "light");
});

test("public site pages load the current early theme script and shared stylesheets", async () => {
  const pages = [
    "index.html",
    "landing-pages.html",
    "business-websites.html",
    "digital-presence.html",
    "website-care.html",
    "pricing.html",
    "process.html",
    "concept-demos.html",
    "contact.html",
    "thanks.html",
    "privacy.html",
    "client-login.html",
    "client-portal.html",
    "404.html",
    "insights/index.html",
    "insights/website-cost-south-africa.html",
    "insights/landing-page-vs-business-website.html",
    "insights/monthly-vs-upfront-payments.html",
  ];

  for (const page of pages) {
    const markup = await readFile(new URL(`../${page}`, import.meta.url), "utf8");
    assert.match(markup, /<script src="\/theme\.js\?v=2"><\/script>/, page);
    assert.match(markup, /<link rel="stylesheet" href="\/theme\.css\?v=1">/, page);
    assert.ok(
      markup.indexOf('<meta name="theme-color"') < markup.indexOf('<script src="/theme.js?v=2">')
        && markup.indexOf('<script src="/theme.js?v=2">') < markup.indexOf('<link rel="stylesheet"'),
      `${page}: theme bootstrap must run after theme metadata and before stylesheets`,
    );
  }

  for (const page of ["index.html", "landing-pages.html", "website-care.html", "pricing.html"]) {
    const markup = await readFile(new URL(`../${page}`, import.meta.url), "utf8");
    assert.match(markup, /<details[\s>]/, page);
    assert.match(markup, /<summary>/, page);
    assert.match(markup, /href="\/theme\.css\?v=1"/, page);
  }

  const operationsDashboard = await readFile(new URL("../dashboard.html", import.meta.url), "utf8");
  assert.doesNotMatch(operationsDashboard, /theme\.(?:js|css)/);
});

test("Pulse card text uses a card-sized flow layout without overlapping absolute positions", () => {
  const pulseStyles = {
    visual: siteStyles.match(/\.selected-demo__visual--pulse\s*\{([^}]*)\}/)?.[1],
    wordmark: siteStyles.match(/\.selected-demo__wordmark\s*\{([^}]*)\}/)?.[1],
    tagline: siteStyles.match(/\.selected-demo__tagline\s*\{([^}]*)\}/)?.[1],
    wave: siteStyles.match(/\.selected-demo__wave\s*\{([^}]*)\}/)?.[1],
    event: siteStyles.match(/\.selected-demo__event\s*\{([^}]*)\}/)?.[1],
  };

  assert.match(pulseStyles.visual, /display:\s*flex/);
  assert.match(pulseStyles.visual, /container-type:\s*inline-size/);
  assert.match(pulseStyles.wordmark, /12cqw/);
  assert.match(pulseStyles.tagline, /position:\s*relative/);
  assert.match(pulseStyles.wave, /position:\s*relative/);
  assert.match(pulseStyles.event, /position:\s*relative/);
  assert.doesNotMatch(pulseStyles.tagline, /top:/);
  assert.doesNotMatch(pulseStyles.wave, /bottom:/);
  assert.doesNotMatch(pulseStyles.event, /bottom:/);
});

test("light mockup surfaces retain readable ink when the site theme is dark", async () => {
  const homepage = await readFile(new URL("../index.html", import.meta.url), "utf8");

  assert.match(siteStyles, /\.browser,\.mini-window\s*\{[^}]*color:#1d1d1f/);
  assert.match(siteStyles, /\.selected-demo__browser\s*\{[^}]*color:#6e6e73/);
  assert.match(homepage, /background:var\(--bg\)/);
});

test("a manual theme choice overrides later operating-system changes", () => {
  const browser = createBrowser();
  browser.buttonEvents.get("click")();

  assert.equal(browser.root.dataset.theme, "dark");
  assert.equal(browser.storage.get("nearly-theme"), "dark");
  assert.equal(browser.matchMediaCalls, 0);
});

test("shared FAQ indicators use native details state and reduced-motion-safe CSS", () => {
  assert.match(themeStyles, /\.faq details > summary::after/);
  assert.match(themeStyles, /\.faq details\[open\] > summary::after/);
  assert.match(themeStyles, /\.faq details\[open\] > summary::after\s*\{[^}]*content:\s*""/);
  assert.match(themeStyles, /@media \(max-width: 760px\)/);
  assert.match(themeStyles, /@media \(prefers-reduced-motion: reduce\)/);
});
