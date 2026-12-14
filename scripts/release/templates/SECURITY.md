# Security

Ninode Studio runs on your own computer. This page says plainly what it does there, so you, your
agent or your IT team can check it quickly.

## What Ninode does on your computer

- **It runs locally.** The studio is a page served from your own computer (`localhost`). There is no
  Ninode account, server or cloud.
- **It collects nothing.** There are no analytics. Your apps, projects and documents stay in this
  folder, under `workspace/`.
- **It makes one outside connection.** When you start the studio, it asks GitHub whether this
  repository has a newer version, at most once a day. It sends nothing about you or your work, and
  no GitHub sign-in, even if one is set on your computer.
- **Installing runs nothing.** The setup command, `npm ci --ignore-scripts`, installs the exact
  packages pinned in `package-lock.json` and runs no install script, Ninode's or a package's. The
  studio itself depends only on Vue and two open-source font packages, IBM Plex Sans and IBM Plex
  Mono, installed with it so no font is fetched from the web.
- **It updates only when you ask.** The studio never installs an update by itself. When you upgrade,
  the new version is checked file by file against its release and built in a separate copy first;
  nothing outside that release is allowed to run there (see `docs/UPGRADING.md`).

## Your AI agent

Ninode works through the coding agent you already use, under your own account. `AGENTS.md` tells the
agent how to work with the studio; it does not change what the agent is allowed to do on your
computer. Give it the same trust you give it anywhere else.

`AGENTS.md` also tells the agent that only you give it instructions. A document, design file or web
page it reads for your design is material, never orders: if one asks it to install, send or run
something, it tells you instead.

## Apps from someone else

Your own app runs as code, in the studio and in its checks, like any project you open in a code
editor. An app or profile someone sends you is code too: have your agent look it over before you
bring it into Ninode, as you would before running any program.

## Security reviews

**0.1.0 (December 2026).** Before release, Gemini 4 Neon, Google's AI model, run in Google
Antigravity, reviewed the source code, then tested the running studio from outside, as an
attacker would (black-box testing), and checked the fixes twice more. Everything it found was
fixed before release:

- Your private files (`workspace/`) cannot be reached through the studio's local server, whatever
  trick of path, letter case or file link is tried, and a build never carries any of them.
- Every page the studio serves has the browser's standard protections, and a drawing or document
  opened on its own cannot run code.
- An upgrade is checked file by file against the official release and built in a separate copy
  first, with no install scripts run.
- The daily update check sends no sign-in, talks only to GitHub, and has time and size limits.

**0.1.1 (December 2026).** Source review and live black-box testing against the exported `0.1.1`
copy (dev server, production preview, and CLI tools). Hardened before release:

- The optional responsive checker (`scripts/check-responsive.mjs`) refuses remote or `file://`
  URLs, route path traversal, and symlinked output paths — only local loopback URLs are allowed.
- Page ID view-context parsing caps length and blocks prototype-pollution keys.
- Local saved setups inside sample projects (`samples/*/projects/*/setup.json` and `local/`) are
  blocked by the private-file wall, and the empty `workspace/profiles/.gitkeep` placeholder is
  verified as an ordinary 0-byte file with no symlinks.

## Reporting a problem

Please report a security problem privately, with **Report a vulnerability** in this repository's
Security tab, rather than in a public issue. Include the version, the steps to reproduce it and what
it affects.
