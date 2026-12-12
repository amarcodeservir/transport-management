import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
    DEFAULT_BRANDING,
    getContrastColor,
    getThemeStyle,
    normalizeBranding,
} from "../src/utils/branding.js";
import {
    formatINR,
    formatLocalDate,
    getExpiryStatus,
} from "../src/utils/formatters.js";

test("DEFAULT_BRANDING uses Difmo Logistics palette", () => {
    assert.equal(DEFAULT_BRANDING.name, "Difmo Logistics");
    assert.equal(DEFAULT_BRANDING.primary_color, "#F7941D");
    assert.equal(DEFAULT_BRANDING.secondary_color, "#1B2A5B");
});

test("getContrastColor returns accessible dark text on Difmo amber and white on navy", () => {
    assert.equal(getContrastColor("#F7941D"), "#0F172A");
    assert.equal(getContrastColor("#1B2A5B"), "#FFFFFF");
});

test("getThemeStyle outputs CSS custom properties including sidebar tokens", () => {
    const style = getThemeStyle(normalizeBranding({ primary_color: "#F7941D", sidebar_color: "#0F172A" }));
    assert.equal(style["--brand-primary"], "#F7941D");
    assert.equal(style["--brand-on-primary"], "#0F172A");
    assert.equal(style["--brand-sidebar"], "#0F172A");
    assert.equal(style["--brand-sidebar-text"], "#FFFFFF");
});

test("formatLocalDate preserves local calendar date without UTC shift", () => {
    const d = new Date(2026, 3, 1); // April 1, 2026 local midnight
    assert.equal(formatLocalDate(d), "2026-04-01");
});

test("formatINR formats Indian Rupee currency cleanly", () => {
    const formatted = formatINR(12500);
    assert.match(formatted, /12,500/);
});

test("getExpiryStatus detects expired and valid dates", () => {
    const past = new Date(Date.now() - 86400000 * 5);
    const future = new Date(Date.now() + 86400000 * 60);
    assert.equal(getExpiryStatus(past), "EXPIRED");
    assert.equal(getExpiryStatus(future), "VALID");
});

test("Production dist build exists and index.html references Difmo Logistics", () => {
    const htmlPath = path.resolve("dist/index.html");
    assert.ok(fs.existsSync(htmlPath), "dist/index.html should exist after vite build");
    const html = fs.readFileSync(htmlPath, "utf8");
    assert.match(html, /Difmo Logistics/);
});
