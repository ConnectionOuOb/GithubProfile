import assert from "node:assert/strict";
import test from "node:test";
import { isAllowedAvatarUrl } from "../src/github/avatar.js";
import { sanitizeColor } from "../src/render/format.js";
import { renderLanguageIcon } from "../src/render/language-icon.js";
import { computeStreak } from "../src/streak/compute.js";
import { renderLanguagesSection } from "../src/render/languages-section.js";

test("sanitizeColor accepts #RRGGBB and rejects attribute breakouts", () => {
  assert.equal(sanitizeColor("#3178c6"), "#3178c6");
  assert.equal(sanitizeColor('#fff" onload="alert(1)'), "#858585");
  assert.equal(sanitizeColor("red"), "#858585");
  assert.equal(sanitizeColor(null), "#858585");
});

test("avatar URLs must be https GitHub hosts", () => {
  assert.equal(isAllowedAvatarUrl("https://avatars.githubusercontent.com/u/1?v=4"), true);
  assert.equal(isAllowedAvatarUrl("https://evil.example/avatar.png"), false);
  assert.equal(isAllowedAvatarUrl("http://avatars.githubusercontent.com/u/1"), false);
  assert.equal(isAllowedAvatarUrl("https://avatars.githubusercontent.com.evil.example/x"), false);
});

test("language rendering sanitizes fallback colors", () => {
  const svg = renderLanguageIcon("Made Up Lang", 0, 0, 36, '#ff00ff" /><script>');
  assert.match(svg, /fill="#858585"/);
  assert.doesNotMatch(svg, /script/);
});

test("language bars sanitize colors", () => {
  const svg = renderLanguagesSection(
    [{ name: "X", color: 'red" onclick="alert(1)', size: 30, count: 1 }],
    0,
  );
  assert.match(svg, /fill="#858585"/);
  assert.doesNotMatch(svg, /onclick/);
});

test("empty contribution maps return a zero streak", () => {
  const stats = computeStreak(new Map());
  assert.equal(stats.totalContributions, 0);
  assert.equal(stats.currentStreak.length, 0);
  assert.equal(stats.longestStreak.length, 0);
});

test("a missed day resets the current streak but keeps the longest streak", () => {
  const stats = computeStreak(
    new Map([
      ["2026-01-01", 2],
      ["2026-01-02", 1],
      ["2026-01-03", 0],
      ["2026-01-04", 4],
    ]),
  );
  assert.equal(stats.totalContributions, 7);
  assert.equal(stats.longestStreak.length, 2);
  assert.equal(stats.currentStreak.length, 1);
  assert.equal(stats.currentStreak.start, "2026-01-04");
});
