import { graphql } from "./client.js";
import { assertPageBudget, MAX_REPO_PAGES } from "./paginate.js";
import { fetchLanguages } from "../stats/languages.js";
import type { ContributionDay, ProfileData, YearlyActivity } from "../types.js";
import { computeStreak } from "../streak/compute.js";
import { extractStats } from "../stats/extract.js";

interface YearCalendar {
  weeks: {
    contributionDays: { date: string; contributionCount: number }[];
  }[];
}

interface YearCollection {
  totalCommitContributions: number;
  totalPullRequestContributions: number;
  totalIssueContributions: number;
  totalPullRequestReviewContributions: number;
  contributionCalendar: YearCalendar;
}

interface UserQueryResult {
  user: {
    name: string | null;
    login: string;
    avatarUrl: string;
    createdAt: string;
    commits: { totalCommitContributions: number };
    reviews: { totalPullRequestReviewContributions: number };
    pullRequests: { totalCount: number };
    repositories: {
      totalCount: number;
    };
    contributionsCollection: {
      contributionYears: number[];
      contributionCalendar: YearCalendar;
    };
  } | null;
}

const USER_STATS_QUERY = `
  query UserStats($login: String!) {
    user(login: $login) {
      name
      login
      avatarUrl
      createdAt
      commits: contributionsCollection { totalCommitContributions }
      reviews: contributionsCollection { totalPullRequestReviewContributions }
      pullRequests { totalCount }
      repositories(ownerAffiliations: OWNER) {
        totalCount
      }
      contributionsCollection {
        contributionYears
        contributionCalendar {
          weeks {
            contributionDays { date contributionCount }
          }
        }
      }
    }
  }
`;

const STAR_PAGE_QUERY = `
  query RepoStars($login: String!, $cursor: String) {
    user(login: $login) {
      repositories(
        first: 100
        after: $cursor
        ownerAffiliations: OWNER
      ) {
        pageInfo { hasNextPage endCursor }
        nodes { stargazers { totalCount } }
      }
    }
  }
`;

const YEAR_DATA_QUERY = `
  query YearData($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        totalPullRequestReviewContributions
        contributionCalendar {
          weeks {
            contributionDays { date contributionCount }
          }
        }
      }
    }
  }
`;

function flattenCalendar(calendar: YearCalendar): ContributionDay[] {
  const days: ContributionDay[] = [];
  for (const week of calendar.weeks) {
    for (const day of week.contributionDays) {
      days.push({ date: day.date, count: day.contributionCount });
    }
  }
  return days;
}

function sumContributions(calendar: YearCalendar): number {
  let total = 0;
  for (const week of calendar.weeks) {
    for (const day of week.contributionDays) {
      total += day.contributionCount;
    }
  }
  return total;
}

function allYears(createdAt: string, contributionYears: number[]): number[] {
  const currentYear = new Date().getUTCFullYear();
  const createdYear = Number(createdAt.slice(0, 4));
  const minYear = Math.max(createdYear, 2005);
  const years = new Set<number>(contributionYears);

  years.add(currentYear);
  for (let y = minYear; y <= currentYear; y++) years.add(y);

  const earliest = contributionYears.at(-1);
  if (earliest !== undefined && earliest < 2005) years.add(earliest);

  return [...years].sort((a, b) => a - b);
}

async function fetchYearData(
  login: string,
  year: number,
  token: string,
): Promise<{ days: ContributionDay[]; activity: YearlyActivity }> {
  const data = await graphql<{
    user: { contributionsCollection: YearCollection };
  }>(
    YEAR_DATA_QUERY,
    {
      login,
      from: `${year}-01-01T00:00:00Z`,
      to: `${year}-12-31T23:59:59Z`,
    },
    token,
  );

  if (!data.user) {
    throw new Error(`User "${login}" not found.`);
  }

  const collection = data.user.contributionsCollection;
  const calendar = collection.contributionCalendar;

  return {
    days: flattenCalendar(calendar),
    activity: {
      year,
      commits: collection.totalCommitContributions,
      pullRequests: collection.totalPullRequestContributions,
      issues: collection.totalIssueContributions,
      reviews: collection.totalPullRequestReviewContributions,
      contributions: sumContributions(calendar),
    },
  };
}

function mergeContributions(days: ContributionDay[]): Map<string, number> {
  const map = new Map<string, number>();
  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

  for (const { date, count } of days) {
    if (date > tomorrow) continue;
    if (date > today && count === 0) continue;
    map.set(date, count);
  }

  return map;
}

interface StarPage {
  user: {
    repositories: {
      pageInfo: { hasNextPage: boolean; endCursor: string | null };
      nodes: { stargazers: { totalCount: number } }[];
    };
  } | null;
}

async function fetchTotalStars(login: string, token: string): Promise<number> {
  let cursor: string | null = null;
  let total = 0;

  for (let page = 0; page < MAX_REPO_PAGES; page++) {
    const data: StarPage = await graphql<StarPage>(
      STAR_PAGE_QUERY,
      { login, cursor },
      token,
    );

    if (!data.user) {
      throw new Error(`User "${login}" not found.`);
    }

    for (const repo of data.user.repositories.nodes) {
      total += repo.stargazers.totalCount;
    }

    const { hasNextPage, endCursor } = data.user.repositories.pageInfo;
    if (!hasNextPage) return total;
    assertPageBudget(page, hasNextPage);
    cursor = endCursor;
  }

  return total;
}

async function mapPool<T, R>(
  items: T[],
  limit: number,
  mapper: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;

  async function worker(): Promise<void> {
    while (next < items.length) {
      const index = next++;
      results[index] = await mapper(items[index]);
    }
  }

  const workers = Math.min(limit, items.length);
  await Promise.all(Array.from({ length: workers }, () => worker()));
  return results;
}

export async function fetchProfile(
  username: string,
  token: string,
  options: { excludeRepos?: string[] } = {},
): Promise<ProfileData> {
  const { user } = await graphql<UserQueryResult>(
    USER_STATS_QUERY,
    { login: username },
    token,
  );

  if (!user) {
    throw new Error(`User "${username}" not found.`);
  }

  const years = allYears(
    user.createdAt,
    user.contributionsCollection.contributionYears,
  ).slice(-40);

  const yearResults = await mapPool(years, 3, (year) =>
    fetchYearData(username, year, token),
  );

  const [languages, totalStars] = await Promise.all([
    fetchLanguages(username, token, options.excludeRepos ?? []),
    fetchTotalStars(username, token),
  ]);

  const allDays = yearResults.flatMap((r) => r.days);
  const contributions = mergeContributions(allDays);

  return {
    stats: { ...extractStats(user), totalStars },
    streak: computeStreak(contributions),
    yearly: yearResults.map((r) => r.activity),
    languages,
  };
}
