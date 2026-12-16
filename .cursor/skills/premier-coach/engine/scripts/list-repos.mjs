import fs from "node:fs";
import path from "node:path";
import axios from "axios";

function findRepoRoot() {
  let current = path.resolve(process.cwd(), "..", "..", "..", "..");
  for (let i = 0; i < 6; i++) {
    const direct = path.join(current, "Agent", "local-pat.txt");
    const nested = path.join(current, "PremierCoach", "Agent", "local-pat.txt");
    if (fs.existsSync(direct)) return path.dirname(path.dirname(direct)) === current ? path.join(current) : current;
    if (fs.existsSync(nested)) return path.join(current, "PremierCoach");
    current = path.dirname(current);
  }
  return "D:/PremierCoach/PremierCoach";
}

const repoRoot = findRepoRoot();
const pat = process.env.ADO_PAT?.trim() || fs.readFileSync(path.join(repoRoot, "Agent", "local-pat.txt"), "utf8").trim();
const org = process.env.ADO_COLLECTION_URL?.replace(/\/+$/, "") || "https://dev.azure.com/JonasPremier";
const project = process.env.ADO_PROJECT || "Core";
const auth = { Authorization: `Basic ${Buffer.from(`:${pat}`).toString("base64")}`, Accept: "application/json" };

const projectUrl = `${org}/${encodeURIComponent(project)}/_apis/git/repositories?api-version=7.1`;
const orgUrl = `${org}/_apis/git/repositories?api-version=7.1`;

try {
  const res = await axios.get(projectUrl, { headers: auth, timeout: 60000 });
  const names = res.data.value.map((r) => r.name).sort();
  console.log(JSON.stringify({ scope: "project", project, count: names.length, names: names.slice(0, 50), hasAutomation: names.some((n) => n.toLowerCase() === "automation") }, null, 2));
} catch (e) {
  console.log(JSON.stringify({ scope: "project", project, error: e.response?.status || e.message }, null, 2));
}

try {
  const res = await axios.get(orgUrl, { headers: auth, timeout: 60000 });
  const automation = res.data.value.filter((r) => /automation/i.test(r.name));
  console.log(JSON.stringify({
    scope: "organization",
    totalRepos: res.data.value?.length ?? 0,
    automationRepos: automation.map((r) => ({ name: r.name, project: r.project?.name, id: r.id })),
    sample: res.data.value?.slice(0, 15).map((r) => ({ name: r.name, project: r.project?.name })),
  }, null, 2));
} catch (e) {
  console.log(JSON.stringify({ scope: "organization", error: e.response?.status || e.message }, null, 2));
}

try {
  const projectsUrl = `${org}/_apis/projects?api-version=7.1&$top=50`;
  const res = await axios.get(projectsUrl, { headers: auth, timeout: 60000 });
  const names = res.data.value?.map((p) => p.name) || [];
  console.log(JSON.stringify({ scope: "projects", count: names.length, names }, null, 2));
} catch (e) {
  console.log(JSON.stringify({ scope: "projects", error: e.response?.status || e.message }, null, 2));
}