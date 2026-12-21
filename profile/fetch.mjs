import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_DIR = path.join(__dirname, 'data');
const OUTPUT_PATH = path.join(DATA_DIR, 'github.json');
const GRAPHQL_ENDPOINT = 'https://api.github.com/graphql';

const LEVEL_MAP = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

const PROFILE_QUERY = /* GraphQL */ `
  query ProfileData($login: String!, $cursor: String) {
    user(login: $login) {
      login
      name
      followers {
        totalCount
      }
      pullRequests(states: [OPEN, CLOSED, MERGED]) {
        totalCount
      }
      issues(states: [OPEN, CLOSED]) {
        totalCount
      }
      contributionsCollection {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        totalRepositoryContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
      repositories(
        first: 100
        after: $cursor
        ownerAffiliations: OWNER
        isFork: false
        privacy: PUBLIC
        orderBy: { field: PUSHED_AT, direction: DESC }
      ) {
        totalCount
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          name
          description
          url
          stargazerCount
          forkCount
          isArchived
          primaryLanguage {
            name
          }
          repositoryTopics(first: 6) {
            nodes {
              topic {
                name
              }
            }
          }
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
              }
            }
          }
        }
      }
    }
  }
`;

async function graphqlRequest(token, query, variables) {
  const res = await fetch(GRAPHQL_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'ntdung254-profile-cards',
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`GitHub GraphQL HTTP ${res.status}: ${body.slice(0, 300)}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    const messages = json.errors.map((err) => err.message).join('; ');
    throw new Error(`GitHub GraphQL error: ${messages}`);
  }
  return json.data;
}

async function main() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.log('GITHUB_TOKEN is not set; skipping fetch and keeping existing data (or sample data).');
    return;
  }

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const login = config.username;
  if (!login) {
    throw new Error('Missing "username" in profile/config.json');
  }

  let cursor = null;
  let firstUser = null;
  const allRepos = [];

  do {
    const data = await graphqlRequest(token, PROFILE_QUERY, { login, cursor });
    const user = data?.user;
    if (!user) {
      throw new Error(`GitHub user "${login}" not found.`);
    }
    if (!firstUser) firstUser = user;
    const conn = user.repositories;
    allRepos.push(...(conn?.nodes ?? []).filter(Boolean));
    cursor = conn?.pageInfo?.hasNextPage ? conn.pageInfo.endCursor : null;
  } while (cursor);

  const langTotals = new Map();
  let totalStars = 0;

  const reposSummary = allRepos.map((repo) => {
    totalStars += repo.stargazerCount ?? 0;
    for (const edge of repo.languages?.edges ?? []) {
      const langName = edge?.node?.name;
      const size = edge?.size ?? 0;
      if (langName && size > 0) {
        langTotals.set(langName, (langTotals.get(langName) ?? 0) + size);
      }
    }
    return {
      name: repo.name,
      description: repo.description || null,
      url: repo.url,
      stars: repo.stargazerCount ?? 0,
      forks: repo.forkCount ?? 0,
      language: repo.primaryLanguage?.name || null,
      topics: (repo.repositoryTopics?.nodes ?? [])
        .map((n) => n?.topic?.name)
        .filter(Boolean),
    };
  });

  const languages = [...langTotals.entries()]
    .map(([name, size]) => ({ name, size }))
    .sort((a, b) => b.size - a.size);

  const contrib = firstUser.contributionsCollection;
  const calendarWeeks = (contrib?.contributionCalendar?.weeks ?? []).map((week) =>
    (week.contributionDays ?? []).map((day) => ({
      date: day.date,
      count: day.contributionCount ?? 0,
      level: LEVEL_MAP[day.contributionLevel] ?? 0,
    }))
  );

  const output = {
    fetchedAt: new Date().toISOString(),
    username: firstUser.login,
    stats: {
      commits: contrib?.totalCommitContributions ?? 0,
      pullRequests: firstUser.pullRequests?.totalCount ?? contrib?.totalPullRequestContributions ?? 0,
      issues: firstUser.issues?.totalCount ?? contrib?.totalIssueContributions ?? 0,
      stars: totalStars,
      repos: firstUser.repositories?.totalCount ?? allRepos.length,
      followers: firstUser.followers?.totalCount ?? 0,
    },
    calendar: {
      totalContributions: contrib?.contributionCalendar?.totalContributions ?? 0,
      weeks: calendarWeeks,
    },
    languages,
    repos: reposSummary,
  };

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(OUTPUT_PATH, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
  console.log(
    `Saved GitHub data for @${firstUser.login} to profile/data/github.json ` +
      `(${output.stats.repos} repos, ${output.calendar.totalContributions} contributions, ${languages.length} languages).`
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
