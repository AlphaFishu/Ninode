export interface IconRoleDefinition {
  readonly role: string;
  readonly meaning: string;
  readonly usedBy: string;
  readonly required: boolean;
}

export const iconRoles = [
  { role: "nav-back", meaning: "Going back one page", usedBy: "Navigation header", required: true },
  { role: "nav-close", meaning: "Closing a flow or sheet", usedBy: "Navigation header, sheets", required: true },
  { role: "nav-more", meaning: "More actions on this page", usedBy: "Navigation header", required: false },
  { role: "nav-search", meaning: "Search", usedBy: "Headers, fields", required: false },
  { role: "disclosure", meaning: "This row opens something", usedBy: "List rows", required: true },
  { role: "expand", meaning: "Showing hidden content", usedBy: "Accordions, selectors", required: false },
  { role: "collapse", meaning: "Hiding expanded content", usedBy: "Accordions, selectors", required: false },
  { role: "check", meaning: "Selected or done", usedBy: "Choices, success", required: true },
  { role: "info", meaning: "Neutral information", usedBy: "Notices, help", required: true },
  { role: "warning", meaning: "Needs attention", usedBy: "Notices, errors", required: true },
  { role: "error", meaning: "Something failed", usedBy: "Error presentations", required: true },
  { role: "success", meaning: "Something completed", usedBy: "Results", required: true },
  { role: "offline", meaning: "No connection", usedBy: "Error presentations", required: true },
  { role: "maintenance", meaning: "Temporarily unavailable", usedBy: "Error presentations", required: true },
  { role: "update", meaning: "A newer app version is needed", usedBy: "Update presentations", required: false },
  { role: "empty", meaning: "Nothing to show", usedBy: "Empty states", required: false },
  { role: "locked", meaning: "Access restricted", usedBy: "Permission states", required: false },
  { role: "permission", meaning: "Access not granted", usedBy: "Permission states", required: false },
  { role: "spinner", meaning: "Indeterminate progress", usedBy: "Loading button, fullscreen loading", required: true },
  { role: "help", meaning: "Open help", usedBy: "Headers, sheets", required: false },
  { role: "external", meaning: "Leaves the app", usedBy: "Links, provider boundaries", required: false },
  { role: "visibility-on", meaning: "Showing a sensitive value", usedBy: "Sensitive values", required: false },
  { role: "visibility-off", meaning: "Hiding a sensitive value", usedBy: "Sensitive values", required: false },
  { role: "status-signal", meaning: "OS cellular signal glyph (platform-owned)", usedBy: "Platform OS status bar", required: false },
  { role: "status-network", meaning: "OS network glyph (platform-owned)", usedBy: "Platform OS status bar", required: false },
  { role: "status-battery", meaning: "OS battery glyph (platform-owned)", usedBy: "Platform OS status bar", required: false },
] as const satisfies readonly IconRoleDefinition[];

export type IconRole = (typeof iconRoles)[number]["role"];

export const requiredIconRoles: readonly IconRole[] = iconRoles
  .filter((entry) => entry.required)
  .map((entry) => entry.role);
