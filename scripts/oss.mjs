// Rewrites the merged PR count in README.md: my merged PRs to other people's public repos.
// Usage: GH_TOKEN=$(gh auth token) node scripts/oss.mjs
import { readFileSync, writeFileSync } from "node:fs";

const USER = "kyziq";
const SKIP_OWNERS = ["kyziq", "learnifai"]; // my own repos and my startup's
// is:public keeps private repos out when a local token can see them.
const QUERY = `is:pr is:merged is:public author:${USER} ${SKIP_OWNERS.map((o) => `-user:${o}`).join(" ")}`;

const headers = { Accept: "application/vnd.github+json", Authorization: `Bearer ${process.env.GH_TOKEN}` };
const prs = [];
for (let page = 1; ; page++) {
  const res = await fetch(`https://api.github.com/search/issues?q=${encodeURIComponent(QUERY)}&per_page=100&page=${page}`, { headers });
  if (!res.ok) throw new Error(`GitHub API ${res.status}`);
  const { items } = await res.json();
  prs.push(...items);
  if (items.length < 100) break;
}
// Zero means the API misbehaved; keep the current count rather than write 0.
if (prs.length === 0) throw new Error("no contributions found");

const repos = new Set(prs.map((pr) => pr.repository_url));
const search = `https://github.com/search?q=${encodeURIComponent(QUERY)}&type=pullrequests`;
const line = `<sub><a href="${search}">${prs.length} merged PRs</a> to ${repos.size} other people's repos.</sub>`;

const readme = new URL("../README.md", import.meta.url);
const text = readFileSync(readme, "utf8");
const block = /<!-- oss:start -->[\s\S]*<!-- oss:end -->/;
if (!block.test(text)) throw new Error("README is missing the oss markers");
writeFileSync(readme, text.replace(block, `<!-- oss:start -->\n${line}\n<!-- oss:end -->`));
console.log(line);
