import type { ProfileData, YearlyActivity } from "../types.js";
import { escapeXml, metric, textMiddleY } from "./format.js";
import { centeredIconLabel, iconSvg, type IconName } from "./icons.js";
import { renderLanguagesSection } from "./languages-section.js";
import { computeCardLayout } from "./layout.js";
import { renderSectionHeader } from "./section-header.js";
import { theme as t } from "./theme.js";

interface RenderOptions {
  showReviews?: boolean;
  avatarDataUri?: string;
}

interface MetricProps {
  title: string;
  value: string;
  icon: IconName;
  subtitle?: string;
}

const TABLE_COL_ICONS: Record<string, IconName> = {
  year: "calendar",
  commits: "commit",
  pullRequests: "pr",
  issues: "issue",
  reviews: "review",
  contributions: "activity",
};

function streakValue(data: ProfileData, key: string): number {
  if (key === "total") return data.streak.totalContributions;
  if (key === "current") return data.streak.currentStreak.length;
  return data.streak.longestStreak.length;
}

function defs(): string {
  return `
    <defs>
      <linearGradient id="gold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${t.goldLight}"/>
        <stop offset="45%" stop-color="${t.gold}"/>
        <stop offset="100%" stop-color="${t.goldDark}"/>
      </linearGradient>
      <linearGradient id="foil" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${t.goldLight}"/>
        <stop offset="35%" stop-color="${t.gold}"/>
        <stop offset="70%" stop-color="${t.goldMid}"/>
        <stop offset="100%" stop-color="${t.goldDeep}"/>
      </linearGradient>
      <radialGradient id="ambient-purple" cx="0%" cy="0%" r="75%">
        <stop offset="0%" stop-color="#7c5cbf" stop-opacity="0.22"/>
        <stop offset="55%" stop-color="#4a3d78" stop-opacity="0.08"/>
        <stop offset="100%" stop-color="${t.bgDeep}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="ambient-gold" cx="100%" cy="100%" r="70%">
        <stop offset="0%" stop-color="#c9a227" stop-opacity="0.16"/>
        <stop offset="60%" stop-color="#8b6914" stop-opacity="0.06"/>
        <stop offset="100%" stop-color="${t.bgDeep}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="ambient-blue" cx="80%" cy="15%" r="55%">
        <stop offset="0%" stop-color="#5b8def" stop-opacity="0.1"/>
        <stop offset="100%" stop-color="${t.bgDeep}" stop-opacity="0"/>
      </radialGradient>
    </defs>
  `;
}

function background(W: number, H: number): string {
  return `
    <rect width="${W}" height="${H}" rx="${t.radius}" fill="${t.bg}"/>
    <rect width="${W}" height="${H}" rx="${t.radius}" fill="url(#ambient-purple)"/>
    <rect width="${W}" height="${H}" rx="${t.radius}" fill="url(#ambient-gold)"/>
    <rect width="${W}" height="${H}" rx="${t.radius}" fill="url(#ambient-blue)"/>
    <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="${t.radius}" fill="none" stroke="url(#gold)" stroke-width="1.2" opacity="0.55"/>
  `;
}

/** Elastic UI Metric-style card: title top-left, icon top-right, value bottom-left, accent bar left */
function renderMetric(
  x: number,
  y: number,
  w: number,
  h: number,
  { title, value, icon, subtitle }: MetricProps,
): string {
  const pad = t.metricPad;
  const iconSize = t.iconMetric;
  const iconCx = x + w - pad - 10;
  const iconCy = y + pad + 14;

  return `
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${t.panel}" stroke="${t.panelBorder}" stroke-width="1"/>
    <rect x="${x + 6}" y="${y + 10}" width="4" height="${h - 20}" rx="2" fill="url(#foil)"/>
    <circle cx="${iconCx}" cy="${iconCy}" r="18" fill="${t.gold}" opacity="0.14"/>
    ${iconSvg(icon, iconCx - iconSize / 2, iconCy - iconSize / 2, iconSize, t.goldLight)}
    <text x="${x + pad + 8}" y="${y + pad + 20}" fill="${t.text}" font-family="${t.font}" font-size="${t.fsMetricTitle}" font-weight="600">${title}</text>
    ${
      subtitle
        ? `<text x="${x + pad + 8}" y="${y + pad + 40}" fill="${t.sub}" font-family="${t.font}" font-size="${t.fsMetricSub}">${subtitle}</text>`
        : ""
    }
    <text x="${x + pad + 8}" y="${y + h - pad}" fill="${t.text}" font-family="${t.mono}" font-size="${t.fsMetricValue}" font-weight="700">${value}</text>
  `;
}

function metricRow(
  metrics: MetricProps[],
  y: number,
  x: number,
  totalW: number,
): string {
  const gap = t.gap;
  const w = (totalW - gap * (metrics.length - 1)) / metrics.length;
  return metrics
    .map((m, i) => renderMetric(x + i * (w + gap), y, w, t.metricH, m))
    .join("");
}

function yearlyTable(
  data: ProfileData,
  startY: number,
  showReviews: boolean,
): string {
  const years = [...data.yearly].sort((a, b) => b.year - a.year);
  if (years.length === 0) return "";

  const x = t.pad;
  const w = t.width - t.pad * 2;
  const rowH = t.tableRowH;
  const headerH = t.tableHeaderH;

  const cols = showReviews
    ? [
        { key: "year", label: "Year", w: 0.12 },
        { key: "commits", label: "Commits", w: 0.16 },
        { key: "pullRequests", label: "PRs", w: 0.14 },
        { key: "issues", label: "Issues", w: 0.14 },
        { key: "reviews", label: "Reviews", w: 0.16 },
        { key: "contributions", label: "Activity", w: 0.28 },
      ]
    : [
        { key: "year", label: "Year", w: 0.14 },
        { key: "commits", label: "Commits", w: 0.18 },
        { key: "pullRequests", label: "PRs", w: 0.16 },
        { key: "issues", label: "Issues", w: 0.16 },
        { key: "contributions", label: "Activity", w: 0.36 },
      ];

  const colWidths = cols.map((c) => Math.floor(w * c.w));
  colWidths[colWidths.length - 1] = w - colWidths.slice(0, -1).reduce((a, b) => a + b, 0);
  const tableH = headerH + years.length * rowH;

  let colX = x;
  const headerCells = cols
    .map((col, i) => {
      const cw = colWidths[i];
      const cellCx = colX + cw / 2;
      const icon = TABLE_COL_ICONS[col.key];
      const cell = `
        <rect x="${colX}" y="${startY}" width="${cw}" height="${headerH}" fill="rgba(212,175,55,0.06)" stroke="${t.panelBorder}" stroke-width="1"/>
        ${centeredIconLabel(cellCx, startY + headerH / 2, icon, col.label, t.goldLight, t.iconTableHeader, t.fsTableHeader, t.gold)}
      `;
      colX += cw;
      return cell;
    })
    .join("");

  const rows = years
    .map((row, rowIndex) => {
      const y = startY + headerH + rowIndex * rowH;
      const bg = rowIndex % 2 === 0 ? "rgba(255,255,255,0.02)" : "transparent";
      colX = x;

      return cols
        .map((col, i) => {
          const cw = colWidths[i];
          const cellCx = colX + cw / 2;
          const cellCy = y + rowH / 2;
          const raw = row[col.key as keyof YearlyActivity];
          const text = col.key === "year" ? String(raw) : metric(Number(raw));
          const color = col.key === "year" ? t.gold : t.text;
          const cell = `
            <rect x="${colX}" y="${y}" width="${cw}" height="${rowH}" fill="${bg}" stroke="${t.panelBorder}" stroke-width="0.75"/>
            <text x="${cellCx}" y="${textMiddleY(cellCy, t.fsTableData)}" text-anchor="middle" fill="${color}" font-family="${col.key === "year" ? t.font : t.mono}" font-size="${t.fsTableData}" font-weight="${col.key === "year" ? "700" : "600"}">${text}</text>
          `;
          colX += cw;
          return cell;
        })
        .join("");
    })
    .join("");

  return `
    <rect x="${x}" y="${startY}" width="${w}" height="${tableH}" rx="12" fill="${t.panel}" stroke="${t.panelBorder}" stroke-width="1"/>
    ${headerCells}
    ${rows}
  `;
}

export function renderProfileCard(
  data: ProfileData,
  options: RenderOptions = {},
): string {
  const { showReviews = false, avatarDataUri } = options;
  const name = escapeXml(data.stats.name);
  const login = escapeXml(data.stats.login);
  const langCount = data.languages.length;
  const hasLangNote = Boolean(data.excludedLanguageNote);
  const layout = computeCardLayout(data.yearly.length, langCount, hasLangNote);
  const W = t.width;
  const H = layout.height;
  const ax = t.pad + 44;
  const ay = 58;
  const contentW = W - t.pad * 2;
  const streak = data.streak.currentStreak.length;

  const streakMetrics: MetricProps[] = [
    {
      title: "Total Contributions",
      subtitle: "All-time activity",
      value: metric(streakValue(data, "total")),
      icon: "activity",
    },
    {
      title: "Current Streak",
      subtitle: streak > 0 ? `${streak} days active` : "No active streak",
      value: metric(streakValue(data, "current")),
      icon: "fire",
    },
    {
      title: "Longest Streak",
      subtitle: "Personal best",
      value: metric(streakValue(data, "longest")),
      icon: "trophy",
    },
  ];

  const statMetrics: MetricProps[] = [
    { title: "Stars", value: metric(data.stats.totalStars), icon: "star" },
    { title: "Commits", value: metric(data.stats.totalCommits), icon: "commit" },
    { title: "Pull Requests", value: metric(data.stats.totalPRs), icon: "pr" },
    { title: "Repositories", value: metric(data.stats.totalRepos), icon: "repo" },
  ];
  if (showReviews) {
    statMetrics.push({
      title: "Reviews",
      value: metric(data.stats.totalReviews),
      icon: "review",
    });
  }

  const metricsY1 = layout.metricsY1;
  const metricsY2 = layout.metricsY2;
  const tableY = layout.tableY;

  const statsHeader = renderSectionHeader(layout.statsSectionY, "activity", "Statistics");
  const langHeader =
    langCount > 0
      ? renderSectionHeader(layout.langSectionY, "code", "Top Languages")
      : "";
  const yearlyHeader = renderSectionHeader(layout.yearlySectionY, "calendar", "Yearly Activity");

  const avatar = (dataUri?: string) =>
    dataUri
      ? `<image href="${dataUri}" x="${ax - 44}" y="${ay - 44}" width="88" height="88" clip-path="url(#av)" preserveAspectRatio="xMidYMid slice"/>`
      : `<circle cx="${ax}" cy="${ay}" r="42" fill="${t.panel}"/>
         <text x="${ax}" y="${ay + 13}" text-anchor="middle" fill="${t.text}" font-family="${t.font}" font-size="36" font-weight="700">${escapeXml((data.stats.name.charAt(0) || "?").toUpperCase())}</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="GitHub profile for ${login}">
  <title>${name} (@${login})</title>
  ${defs()}
  <defs><clipPath id="av"><circle cx="${ax}" cy="${ay}" r="42"/></clipPath></defs>
  ${background(W, H)}

  <circle cx="${ax}" cy="${ay}" r="46" fill="${t.gold}" opacity="0.18"/>
  ${avatar(avatarDataUri)}

  <text x="196" y="50" fill="${t.text}" font-family="${t.font}" font-size="${t.fsName}" font-weight="700">${name}</text>
  <text x="196" y="78" fill="${t.sub}" font-family="${t.font}" font-size="${t.fsLogin}">@${login}</text>
  ${
    streak > 0
      ? (() => {
          const label = `${streak} day streak`;
          const textW = label.length * t.fsBadge * 0.58;
          const totalW = t.iconBadge + 6 + textW;
          const badgeCx = W - t.pad - totalW / 2;
          return centeredIconLabel(badgeCx, 50, "fire", label, t.goldLight, t.iconBadge, t.fsBadge, t.gold);
        })()
      : ""
  }

  ${statsHeader}
  ${metricRow(streakMetrics, metricsY1, t.pad, contentW)}
  ${metricRow(statMetrics, metricsY2, t.pad, contentW)}

  ${langHeader}
  ${renderLanguagesSection(data.languages, layout.langContentY, data.excludedLanguageNote)}

  ${yearlyHeader}
  ${yearlyTable(data, tableY, showReviews)}
</svg>`;
}
