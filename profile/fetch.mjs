import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = path.join(__dirname, 'config.json');
const OUT_DIR = path.join(__dirname, 'data');
const OUT_PATH = path.join(OUT_DIR, 'github.json');

const LEVEL_MAP = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

function computeStreaks(days) {
  let longest = { length: 0, start: null, end: null };
  let runLen = 0;
  let runStart = null;

  for (const day of days) {
    if (day.count > 0) {
      if (runLen === 0) runStart = day.date;
      runLen += 1;
      if (runLen > longest.length) {
        longest = { length: runLen, start: runStart, end: day.date };
      }
    } else {
      runLen = 0;
      runStart = null;
    }
  }

  // Current streak: walk backwards from the latest day. If today is 0, allow yesterday.
  let current = { length: 0, start: null, end: null };
  if (days.length > 0) {
    let idx = days.length - 1;
    if (days[idx].count === 0 && idx > 0 && days[idx - 1].count > 0) {
      idx -= 1;
    }
    let endDate = null;
    let startDate = null;
    let len = 0;
    while (idx >= 0 && days[idx].count > 0) {
      if (!endDate) endDate = days[idx].date;
      startDate = days[idx].date;
      len += 1;
      idx -= 1;
    }
    if (len > 0) {
      current = { length: len, start: startDate, end: endDate };
    }
  }

  return { current, longest };
}

function normalizePercentages(items, maxCount = 6) {
  const sorted = [...items].sort((a, b) => b.size - a.size);
  if (sorted.length === 0) return [];

  let picked = sorted.slice(0, maxCount);
  const rest = sorted.slice(maxCount);
  const restSize = rest.reduce((acc, item) => acc + item.size, 0);
  if (restSize > 0) {
    picked = [...picked.slice(0, maxCount - 1), { name: 'Other', color: '#8A7370', size: restSize }];
  }

  const total = picked.reduce((acc, item) => acc + item.size, 0);
  if (total <= 0) return [];

  const exact = picked.map((item) => {
    const raw = (item.size / total) * 100;
    return {
      name: item.name,
      color: item.color || '#E1141A',
      floor: Math.floor(raw),
      rem: raw - Math.floor(raw),
    };
  });

  let remaining = 100 - exact.reduce((acc, item) => acc + item.floor, 0);
  const order = exact
    .map((item, idx) => ({ idx, rem: item.rem }))
    .sort((a, b) => b.rem - a.rem);

  for (let i = 0; i < order.length && remaining > 0; i += 1) {
    exact[order[i].idx].floor += 1;
    remaining -= 1;
  }

  return exact
    .filter((item) => item.floor > 0)
    .map(({ name, color, floor }) => ({ name, color, percent: floor }));
}

async function main() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    console.log('No GITHUB_TOKEN provided; skipping live fetch. Renderer will use clearly labeled sample data.');
    process.exit(0);
  }

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const login = config.username;

  const query = `
    query ($login: String!) {
      user(login: $login) {
        followers {
          totalCount
        }
        pullRequests(states: [OPEN, CLOSED, MERGED]) {
          totalCount
        }
        issues(states: [OPEN, CLOSED]) {
          totalCount
        }
        repositories(ownerAffiliations: OWNER, isFork: false, first: 100, orderBy: { field: UPDATED_AT, direction: DESC }) {
          totalCount
          nodes {
            name
            stargazerCount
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
        contributionsCollection {
          totalCommitContributions
          restrictedContributionsCount
          totalPullRequestContributions
          totalIssueContributions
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
      }
    }
  `;

  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'profile-cards-fetcher',
    },
    body: JSON.stringify({ query, variables: { login } }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`GitHub GraphQL request failed (${response.status}): ${body}`);
  }

  const payload = await response.json();
  if (payload.errors?.length) {
    throw new Error(`GitHub GraphQL errors: ${JSON.stringify(payload.errors)}`);
  }

  const user = payload.data?.user;
  if (!user) {
    throw new Error(`GitHub user "${login}" not found.`);
  }

  const repos = user.repositories.nodes ?? [];
  const totalStars = repos.reduce((sum, repo) => sum + (repo.stargazerCount ?? 0), 0);

  const langTotals = new Map();
  for (const repo of repos) {
    for (const edge of repo.languages?.edges ?? []) {
      const name = edge.node?.name;
      if (!name) continue;
      const existing = langTotals.get(name) ?? { name, color: edge.node.color || '#E1141A', size: 0 };
      existing.size += edge.size ?? 0;
      langTotals.set(name, existing);
    }
  }

  const calendarDays = [];
  for (const week of user.contributionsCollection.contributionCalendar.weeks ?? []) {
    for (const day of week.contributionDays ?? []) {
      calendarDays.push({
        date: day.date,
        count: day.contributionCount ?? 0,
        level: LEVEL_MAP[day.contributionLevel] ?? 0,
      });
    }
  }

  const streaks = computeStreaks(calendarDays);
  const cc = user.contributionsCollection;

  const data = {
    source: 'github',
    username: login,
    fetchedAt: new Date().toISOString(),
    stats: {
      commits: (cc.totalCommitContributions ?? 0) + (cc.restrictedContributionsCount ?? 0),
      prs: user.pullRequests.totalCount ?? 0,
      issues: user.issues.totalCount ?? 0,
      stars: totalStars,
      repos: user.repositories.totalCount ?? 0,
      followers: user.followers.totalCount ?? 0,
    },
    languages: normalizePercentages([...langTotals.values()], 6),
    streak: {
      totalContributions: cc.contributionCalendar.totalContributions ?? 0,
      current: streaks.current,
      longest: streaks.longest,
      days: calendarDays,
    },
  };

  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.writeFile(OUT_PATH, JSON.stringify(data, null, 2) + '\n', 'utf8');
  console.log(`Saved GitHub data for ${login} to ${OUT_PATH}`);
  console.log(`Stats: ${JSON.stringify(data.stats)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
