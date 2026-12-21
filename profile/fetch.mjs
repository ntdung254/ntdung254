import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_DIR = path.join(__dirname, 'data');
const OUTPUT_PATH = path.join(DATA_DIR, 'github.json');
const GRAPHQL_ENDPOINT = 'https://api.github.com/graphql';

const USER_QUERY = `
  query ProfileSummary($login: String!) {
    user(login: $login) {
      login
      name
      createdAt
      followers {
        totalCount
      }
      pullRequests(states: [OPEN, CLOSED, MERGED]) {
        totalCount
      }
      issues(states: [OPEN, CLOSED]) {
        totalCount
      }
      repositories(
        first: 1
        ownerAffiliations: OWNER
        isFork: false
        privacy: PUBLIC
      ) {
        totalCount
      }
      contributionsCollection {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        totalRepositoryContributions
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              weekday
              contributionCount
              contributionLevel
            }
          }
        }
      }
    }
  }
`;

const REPOS_QUERY = `
  query UserRepos($login: String!, $cursor: String) {
    user(login: $login) {
      repositories(
        first: 100
        after: $cursor
        ownerAffiliations: OWNER
        isFork: false
        privacy: PUBLIC
        orderBy: { field: PUSHED_AT, direction: DESC }
      ) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          name
          stargazerCount
          forkCount
          primaryLanguage {
            name
            color
          }
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
    }
  }
`;

async function graphql(query, variables, token) {
  const res = await fetch(GRAPHQL_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'profile-cards-generator/1.0',
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`GitHub GraphQL HTTP ${res.status}: ${body.slice(0, 300)}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    const msg = json.errors.map((e) => e.message).join('; ');
    throw new Error(`GitHub GraphQL errors: ${msg}`);
  }
  return json.data;
}

const LEVEL_MAP = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

function computeStreaks(days) {
  if (!days.length) {
    return {
      longest: { length: 0, start: null, end: null },
      current: { length: 0, start: null, end: null },
    };
  }

  let bestLen = 0;
  let bestStart = null;
  let bestEnd = null;
  let runLen = 0;
  let runStart = null;

  for (const d of days) {
    if (d.count > 0) {
      if (runLen === 0) runStart = d.date;
      runLen += 1;
      if (runLen >= bestLen) {
        bestLen = runLen;
        bestStart = runStart;
        bestEnd = d.date;
      }
    } else {
      runLen = 0;
      runStart = null;
    }
  }

  // Current streak: if today has 0 contributions, still count an active streak ending yesterday.
  let idx = days.length - 1;
  if (idx >= 0 && days[idx].count === 0) {
    idx -= 1;
  }

  let curLen = 0;
  let curEnd = null;
  let curStart = null;
  while (idx >= 0 && days[idx].count > 0) {
    if (curLen === 0) curEnd = days[idx].date;
    curStart = days[idx].date;
    curLen += 1;
    idx -= 1;
  }

  return {
    longest: { length: bestLen, start: bestStart, end: bestEnd },
    current: { length: curLen, start: curStart, end: curEnd },
  };
}

async function main() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.log('GITHUB_TOKEN is not set — skipping fetch (render.mjs will use cached data or sample data).');
    process.exit(0);
  }

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const username = config.username;
  if (!username) {
    throw new Error('Missing "username" in profile/config.json');
  }

  console.log(`Fetching GitHub GraphQL data for ${username}...`);
  const summaryData = await graphql(USER_QUERY, { login: username }, token);
  const user = summaryData?.user;
  if (!user) {
    throw new Error(`GitHub user "${username}" not found.`);
  }

  let cursor = null;
  let hasNextPage = true;
  let totalStars = 0;
  let totalForks = 0;
  let repoNodesCount = 0;
  const languageTotals = new Map();

  while (hasNextPage) {
    const repoData = await graphql(REPOS_QUERY, { login: username, cursor }, token);
    const connection = repoData?.user?.repositories;
    if (!connection) break;

    for (const repo of connection.nodes ?? []) {
      repoNodesCount += 1;
      totalStars += repo.stargazerCount ?? 0;
      totalForks += repo.forkCount ?? 0;
      for (const edge of repo.languages?.edges ?? []) {
        const name = edge.node?.name;
        const size = edge.size ?? 0;
        if (!name || size <= 0) continue;
        const prev = languageTotals.get(name) ?? { name, size: 0, color: edge.node?.color ?? null };
        prev.size += size;
        if (!prev.color && edge.node?.color) prev.color = edge.node.color;
        languageTotals.set(name, prev);
      }
    }

    hasNextPage = Boolean(connection.pageInfo?.hasNextPage);
    cursor = connection.pageInfo?.endCursor ?? null;
  }

  const cal = user.contributionsCollection.contributionCalendar;
  const weeks = (cal.weeks ?? []).map((w) => ({
    days: (w.contributionDays ?? []).map((d) => ({
      date: d.date,
      weekday: d.weekday,
      count: d.contributionCount ?? 0,
      level: LEVEL_MAP[d.contributionLevel] ?? (d.contributionCount > 0 ? 1 : 0),
    })),
  }));

  const flatDays = weeks.flatMap((w) => w.days).sort((a, b) => a.date.localeCompare(b.date));
  const streaks = computeStreaks(flatDays);

  const languages = [...languageTotals.values()].sort((a, b) => b.size - a.size);
  const totalLangBytes = languages.reduce((sum, l) => sum + l.size, 0);

  const payload = {
    fetchedAt: new Date().toISOString(),
    username: user.login,
    createdAt: user.createdAt,
    stats: {
      commits: user.contributionsCollection.totalCommitContributions ?? 0,
      pullRequests: user.pullRequests.totalCount ?? 0,
      issues: user.issues.totalCount ?? 0,
      stars: totalStars,
      repos: user.repositories.totalCount ?? repoNodesCount,
      followers: user.followers.totalCount ?? 0,
      forks: totalForks,
    },
    contributions: {
      total: cal.totalContributions ?? 0,
      rangeStart: flatDays[0]?.date ?? null,
      rangeEnd: flatDays[flatDays.length - 1]?.date ?? null,
      longestStreak: streaks.longest,
      currentStreak: streaks.current,
      weeks,
    },
    languages: languages.map((l) => ({
      name: l.name,
      size: l.size,
      color: l.color,
      percent: totalLangBytes > 0 ? Number(((l.size / totalLangBytes) * 100).toFixed(2)) : 0,
    })),
  };

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(OUTPUT_PATH, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  console.log(
    `Saved ${OUTPUT_PATH} (${payload.stats.commits} commits, ${payload.stats.repos} repos, ${payload.contributions.total} contributions, ${payload.languages.length} languages).`,
  );
}

main().catch((err) => {
  console.error(`Failed to fetch GitHub data: ${err.message}`);
  process.exit(1);
});
