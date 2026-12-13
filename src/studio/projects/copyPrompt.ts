import type { StudioContext } from "../../platform/app/context";

/** The one prompt that starts bringing the designer's own app in (menu row and start page). */
export const IMPORT_APP_PROMPT =
  "Import my app and its design system into Ninode Studio as a new product profile.\n(Send it as is: your AI agent will ask what it needs.)";

/**
 * The designer acts through their AI agent's chat beside the studio (owner, 2026-12-11), so the
 * studio never does the work itself: it copies a prompt for the agent and a toast says to paste it.
 */
export async function copyPromptForAgent(
  studio: StudioContext,
  prompt: string,
  options: { form?: boolean } = {},
): Promise<boolean> {
  const ok = await copyText(prompt);
  studio.showStudioToast(ok ? "Prompt copied" : "Couldn't copy", {
    detail: ok
      ? options.form
        ? "Paste it in your AI agent chat, fill in the blanks, then send."
        : "Paste it in your AI agent chat and add any context."
      : "Ask your AI agent in your own words.",
    duration: 8000,
  });
  return ok;
}

/**
 * A request as a short form to fill in (owner, 2026-12-12: "create a format where user can paste
 * sth like PRD, figma"): a line saying what is asked, labelled blanks for what the designer has, and
 * the rule that the agent asks and confirms before building. Blanks left empty are fine.
 */
export function promptForm(ask: string, fields: readonly string[]): string {
  return [
    ask,
    "",
    ...fields.map((field) => `${field}: `),
    "",
    "Leave out anything you don't have. Ask me what's missing, then confirm the plan with me before you build.",
  ].join("\n");
}

/** Write a product's flows: what it does and where the knowledge lives. */
export function flowsPromptFor(productName: string): string {
  return promptForm(`Write the user flows for ${productName}.`, [
    "What the app is for (one or two lines)",
    "Who uses it",
    "Flows that matter most (e.g. sign up, book, pay)",
    "PRD or product docs (paste text or a link)",
    "Confluence pages (links)",
    "Figma file or frames (links)",
    "Anything else to know",
  ]);
}

/** Bring a product's design system in: where it lives today. */
export function designSystemPromptFor(productName: string): string {
  return promptForm(`Bring my design system into Ninode Studio for ${productName}.`, [
    "Figma library (link)",
    "Tokens file or variables export (paste or a path)",
    "Component code (a repo or a folder path)",
    "Brand or style guide (a link or doc)",
    "Anything else to know",
  ]);
}

/** Start a project: the idea to try on a copy of the master. */
export function projectPromptFor(productName: string): string {
  return promptForm(`Start a new project from ${productName}.`, [
    "Project name",
    "The idea to try (one or two lines)",
    "Which screens or flows it changes",
    "PRD, brief or ticket (paste text or a link)",
    "Figma file or frames (links)",
  ]);
}

async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // An embedded pane may refuse the clipboard: copy the older way below.
    }
  }
  const input = document.createElement("textarea");
  input.value = text;
  input.setAttribute("readonly", "");
  input.style.position = "fixed";
  input.style.opacity = "0";
  document.body.appendChild(input);
  input.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(input);
  return ok;
}
