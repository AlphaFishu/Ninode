# Upgrading Ninode Studio

Designer files under `workspace/`, `local/`, and `.ninode/local/` stay local and are never overwritten.

1. Save work, stop editing project files, and back them up. A trusted release is a fresh copy of the author's repository (or your organization's own), never a folder someone sent you: its release list vouches only for the folder it came in.
2. Run `npm run upgrade:check -- --from <trusted-release>` to check compatibility and fork drift.
3. Run `npm run upgrade:prepare -- --from <trusted-release> --to <new-sibling-folder>` to build a clean sibling candidate.
4. Run `npm run upgrade:validate -- --from <trusted-release> --candidate <prepared-folder>` from your current installation to verify bytes (refusing any file the release does not list), install dependencies with `--ignore-scripts`, and check and build it.
5. Review affected screens, forks, states, and data in the phone before switching to the candidate. Never run `git reset --hard` or `git clean` to upgrade.

## Daily approved-version check

`release.config.json` ships pointing at the author's repository, `AlphaFishu/Ninode` on GitHub, branch `main`. At most once a day, `npm run updates:check` asks GitHub for that branch's latest commit and reads its `release.config.json` to compare version numbers. It sends nothing about you, your projects or your computer; GitHub sees only an ordinary request, as when a page opens. Offline, it fails quietly and tries the next day. It only reports: nothing is downloaded or installed. To switch it off, set `"upstream": null`; then it makes zero network requests.

### When configured

An adopting organization sets:

```json
{
  "provider": "github",
  "repository": "<UPSTREAM_REPOSITORY>",
  "branch": "<protected branch>"
}
```

- Reads the tip commit of that protected branch and then its `release.config.json` at that exact commit.
- Reports an update only when the merged semantic version is higher than the installed version.
- Runs at most once per local calendar day, shared across `npm run updates:check`, `predev`/`prepreview`, and the studio UI. Both successes and failures are cached in `.ninode/local/update-check.json` (refusing symlinked cache directories, files, or locks).
- Shows a dismissible daily notice in the studio pinned to that commit. Nothing is ever cloned, pulled, or auto-installed.
