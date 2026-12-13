import fs from "node:fs";
import path from "node:path";

const credentialName =
  /^(?:\.env(?:\..*)?|\.git|\.npmrc|\.netrc|\.ssh|\.aws|id_(?:rsa|dsa|ecdsa|ed25519)(?:[-_][^.]+)?)$|\.(?:crt|pem|key|p12|pfx|ppk)$/i;

export function isPrivatePublicPath(relative) {
  return relative.split(path.sep).some((name) => credentialName.test(name));
}

function assertPublicTree(directory, root) {
  const entry = fs.lstatSync(directory, { throwIfNoEntry: false });
  if (!entry) return;
  const relative = path.relative(root, directory);
  if (
    !entry.isDirectory() ||
    relative === ".." ||
    relative.startsWith(".." + path.sep) ||
    path.isAbsolute(relative) ||
    fs.realpathSync(directory) !== path.join(fs.realpathSync(root), relative)
  ) {
    throw new Error("The public assets folder must be a local, unlinked directory.");
  }
  checkEntries(directory, "");
}

function checkEntries(directory, relative) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    const name = path.join(relative, entry.name);
    if (isPrivatePublicPath(entry.name)) {
      throw new Error(
        "Private files and directories are not allowed in public assets: " + name,
      );
    }
    if (entry.isDirectory()) {
      checkEntries(target, name);
    } else if (!entry.isFile() || fs.lstatSync(target).nlink !== 1) {
      throw new Error(
        "Public assets must be ordinary, unlinked files or directories: " + name,
      );
    }
  }
}

/**
 * public/ must hold only ordinary files: Vite copies it into a build without the development
 * server's file rules, and the development server serves it directly. Checked when either starts.
 */
export default function publicAssets() {
  let config;
  return {
    name: "ninode-public-assets",
    configResolved(resolved) {
      config = resolved;
    },
    buildStart() {
      if (config.publicDir && (config.command === "serve" || config.build.copyPublicDir))
        assertPublicTree(config.publicDir, config.root);
    },
  };
}
