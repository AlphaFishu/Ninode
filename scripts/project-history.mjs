import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const shard = ".md/designer.md";
const marker = "ninode-project";
const roots = ["AGENTS.md", "project.json", "flow.json", "pages", "assets", shard];
const ignored = ["/setup.json", "/local/", ".env*", "*.tmp", "*.log", ".DS_Store", "node_modules/"];
const exclusions = [".env*", "*.tmp", "*.log", ".DS_Store", "node_modules/**"].map(
  (part) => ":(exclude,glob)**/" + part,
);
export const designPath = (name) =>
  roots.some((root) => name === root || name.startsWith(root + "/")) &&
  !name
    .split("/")
    .some(
      (part) =>
        /^\.env|\.(?:tmp|log)$/.test(part) || [".DS_Store", "node_modules"].includes(part),
    );

const env = {
  ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_"))),
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_TERMINAL_PROMPT: "0",
};
const localConfig =
  /^(?:core\.(?:repositoryformatversion\n0|bare\nfalse|(?:filemode|logallrefupdates|ignorecase|precomposeunicode|symlinks)\n(?:true|false)))$/;
function runGit(cwd, args) {
  return spawnSync("git", args, {
    cwd,
    env,
    encoding: "utf8",
    timeout: 10000,
  });
}
function git(dir, args, acceptable = [0]) {
  const location = args[0] === "init" ? [] : ["--git-dir=.git", "--work-tree=."];
  const result = runGit(dir, [
    ...location,
    "-c",
    "core.hooksPath=/dev/null",
    "-c",
    "commit.gpgSign=false",
    ...args,
  ]);
  if (!acceptable.includes(result.status))
    throw new Error(
      result.error?.message || result.stderr.trim() || "Project Git command failed.",
    );
  return result;
}

export function seedDesignerNotes(dir) {
  const parent = path.join(dir, ".md");
  fs.mkdirSync(parent, { recursive: true });
  if (fs.lstatSync(parent).isSymbolicLink())
    throw new Error("The designer notes folder must be local to the project.");
  try {
    fs.writeFileSync(
      path.join(dir, shard),
      [
        "# Designer guidance",
        "",
        "Keep project-specific design decisions, working preferences and review notes here.",
        "Read and update this file as the designer clarifies how to work on the project.",
        "Keep personal account data, credentials and preview setup out of this file.",
        "This file belongs to the project and travels with it during upgrades.",
        "",
      ].join("\n"),
      { flag: "wx" },
    );
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
}

function historyDir(dir) {
  const gitDir = path.join(dir, ".git");
  const stat = (name) => fs.lstatSync(name, { throwIfNoEntry: false });
  const entry = stat(gitDir);
  if (!entry) return undefined;
  if (
    !entry.isDirectory() ||
    !stat(path.join(gitDir, marker))?.isFile() ||
    stat(path.join(gitDir, "commondir"))
  )
    return null;
  // A copied history can link its object store, refs or logs elsewhere. Inspect
  // directory entries without following links before invoking any Git command.
  const logs = path.join(gitDir, "logs");
  for (const item of fs.readdirSync(gitDir, { recursive: true, withFileTypes: true })) {
    if (!item.isFile() && !item.isDirectory()) return null;
    if (
      item.isFile() &&
      (item.parentPath === logs || item.parentPath.startsWith(logs + path.sep)) &&
      fs.lstatSync(path.join(item.parentPath, item.name)).nlink > 1
    )
      return null;
  }
  if (
    ["alternates", "http-alternates"].some((name) =>
      stat(path.join(gitDir, "objects", "info", name)),
    )
  )
    return null;
  const config = path.join(gitDir, "config");
  if (!stat(config)?.isFile()) return null;
  // Parse only the named file without following includes or discovering this repo.
  // A copied marker is insufficient: options beyond Git's init defaults opt out.
  const parsed = runGit(path.parse(dir).root, [
    "config",
    "--file",
    config,
    "--no-includes",
    "--null",
    "--list",
  ]);
  if (
    parsed.status !== 0 ||
    !parsed.stdout
      .split("\0")
      .filter(Boolean)
      .every((entry) => localConfig.test(entry))
  )
    return null;
  return gitDir;
}

function revision(dir) {
  const result = git(dir, ["rev-parse", "--short", "HEAD"], [0, 128]);
  return result.status === 0 ? result.stdout.trim() : null;
}

export function projectRevision(dir) {
  return historyDir(dir) ? revision(dir) : null;
}

/** Record design files in an isolated, local project repository. */
export function checkpointDesign(dir) {
  // An example project ships inside its sample: the studio's own repository is its history, and
  // a repository of its own in there would hide its files from that one.
  if (/\/samples\/[^/]+\/projects\/[^/]+\/?$/.test(dir.split(path.sep).join("/"))) return null;
  seedDesignerNotes(dir);
  let gitDir = historyDir(dir);
  if (gitDir === null) return null; // An independently managed repository.
  if (!gitDir) {
    git(dir, ["init", "--quiet", "--template=", "--initial-branch=main"]);
    gitDir = path.join(dir, ".git");
    fs.mkdirSync(path.join(gitDir, "info"), { recursive: true });
    fs.writeFileSync(path.join(gitDir, "info/exclude"), ignored.join("\n") + "\n");
    fs.writeFileSync(path.join(gitDir, marker), "", { flag: "wx" });
  }
  const staged = git(dir, ["diff", "--cached", "--name-only", "-z"]).stdout
    .split("\0")
    .filter(Boolean);
  if (staged.some((name) => !designPath(name)))
    throw new Error(
      "Automatic versioning paused because other files are staged in this project.",
    );
  const tracked = git(dir, ["ls-files", "-z"]).stdout.split("\0");
  const paths = roots.filter(
    (name) =>
      fs.existsSync(path.join(dir, name)) ||
      tracked.some((file) => file === name || file.startsWith(name + "/")),
  );
  git(dir, ["add", "-A", "--", ...paths, ...exclusions]);
  if (git(dir, ["diff", "--cached", "--quiet"], [0, 1]).status === 0) return revision(dir);
  const before = revision(dir);
  git(dir, [
    "-c",
    "user.name=Ninode Studio",
    "-c",
    "user.email=project@localhost",
    "commit",
    "--quiet",
    "-m",
    before ? "Update project design" : "Start project design",
  ]);
  return revision(dir);
}
