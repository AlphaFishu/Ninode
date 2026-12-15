# Ninode Studio

**Anyone can vibe-code a functional prototype with Ninode.**<br>The easiest way to become an AI-native app designer, with the agent you already use.

Most designs reach engineers as pictures. The real app then makes its own decisions: what happens
when someone switches language, turns their text up, or takes a path nobody drew. With **Ninode**,
you make those decisions yourself. Your real app runs in a simulated phone beside your AI agent, and
you change it by telling the agent what you want.

Setup is just one message. Open Claude Code, Codex, Antigravity or any other coding agent and send
it the link to this repository:

> Review https://github.com/AlphaFishu/Ninode, then set up Ninode Studio and open it for me.

Your agent reads the repository first, then installs what Ninode needs and opens the studio. Everything runs on your computer,
so your app and your data stay with you.

If something Ninode needs is missing, such as Node.js, your agent will ask you to install it first.
The details are further down this page.

![Ninode Studio: get started in three steps, the author's finished sample apps, your real app tapped through, 100% local](docs/images/start-page.webp)

## Why Ninode

![Ninode Studio open beside Claude: a note pinned on a flight card asks to make it 20% shorter and align its text, and it lands in the chat as the next message](docs/images/annotate-in-claude.webp)

*Point at anything on the screen and write what should change. Your note arrives in your agent's
chat as the next message.*

AI agents can build real screens now, but they were made for engineers. Nowadays we still explain
changes with screenshots and wait to see what comes back, and every round leaves room for the design
to drift. Ninode gives you the real app to work on, so you design on the app itself.

- **Your real app.** Your own screens and components run on your app's real logic, on a phone that
  behaves like an iPhone or an Android phone.
- **Every path, including the hard ones.** Walk a journey from start to finish, then switch on the
  moments that usually break a design, such as a failed payment or a permission the user turns down.
  One click resets everything so you can try again.
- **Every language and text size.** Switch the app's language or turn the text up, and read each
  screen the way your users will.
- **Safe to experiment.** Your app comes in as a locked master. Every idea is a copy, so you can try
  anything and keep only what works.
- **Works with the agent you already use.** Look in the studio, then tell your agent what to change
  in plain words. There's nothing new to sign up for and nothing to pay.
- **Your real design system.** You work with the components your engineers build, not a redrawn copy
  of them.

![The master and an idea for Home side by side in the studio, both in French with large text](docs/images/compare-languages.webp)

*Two versions of the same screen side by side, as in an A/B test. One click switches both to
another language or a larger text size.*

![Meridian Air as a flowchart in the studio: Home leads to Trips, Flight details, Check-in and Boarding pass, with the Flight details step open beside it](docs/images/app-flowchart.webp)

*Your whole app as a map, always in view, so a step that's wrong is easy to spot and correct.*

Teaching your agent how the app should work is as simple as handing it what you already have:
Confluence pages, a PRD, any document. Ninode collects none of it. Your agent reads it on your
computer and works within Ninode's guidelines.

## How it works: three steps

1. **Bring your app in.** Give your own AI agent your code or Figma, plus your docs or Confluence.
2. **Try ideas on copies** while the master stays locked.
3. **Tap through, decide and merge.** Keep what works and drop the rest.

## See it first

Two finished sample apps come with the studio, both built in Ninode Studio screen by screen:
**Meridian Air**, an airline app in English, French and Swiss German, and **Farnest**, a stay-booking
app. Pick one on the start page and a short tutorial shows you around.

## The missing layer between design and engineering

Figma files, PRDs and Confluence docs describe how an app should look and work on paper. Engineering is where the production app is built. Between the two sits the part that usually gets lost in static handoffs: how the product actually behaves on a real phone. Ninode fills that gap so designers can shape the living logic of an app before engineering builds it.

- **Built-in agent harness with modular knowledge.** Instead of making designers engineer prompts or feed one giant rule file, Ninode organizes workflows into small, topic-focused knowledge shards. When you bring in messy Figma files, Confluence pages, docs or code, your agent splits and loads only the knowledge it needs for each task so rules stay sharp and don't drift.
- **Clean logic separation with a human translation layer.** Under the hood, Ninode keeps OS behavior, your design system, app state and data, and your locked master vs. project branches cleanly apart. In the studio, all of that shows up as simple visual controls and plain language, so a non-technical designer can steer real app structure without touching git or code.
- **Full visibility across every flow and rule.** Rather than guessing how screens connect, you can see through the whole product in one place: flowcharts generated from the working app, triggers separated from passive event conditions, live state and data on any screen, and side-by-side comparison against the original master.
- **Flexible across platforms, languages and accessibility.** Platform behavior, device sizes, multi-language switching, dark mode and accessibility text sizes live in the shared platform layer, so one prototype adapts across iOS and Android realities without duplicating frames.

## Before you start

Ninode Studio runs on your own computer and needs **Node.js 22.18 or newer**. Everything else is
installed for you in step 2, from the list in `package-lock.json`.

1. Check your Node version in a terminal:

   ```sh
   node -v
   ```

   It should print `v22.18.0` or higher. If it says "command not found" or a lower number, install
   the LTS version from [nodejs.org](https://nodejs.org) (or with `nvm install 22` if you use nvm),
   then open a new terminal.
2. In this folder, install the exact packages it lists, without running any of their install
   scripts (once, and again after an update):

   ```sh
   npm ci --ignore-scripts
   ```

### With an AI agent

The message at the top of this page covers all of this. Your agent checks Node, installs the
packages and opens the studio. If Node is missing or too old, it tells you how to install it first.

## Open the studio

```sh
npm run dev
```

Then open the address it prints, for example `http://localhost:5173`. The first time, the studio
opens on its start page with a short tutorial.

## Create a project and add a page

Your agent usually does this for you. To do it by hand:

```sh
node scripts/project.mjs new "Project name" --product <PRODUCT_ID>
node scripts/project.mjs add-page <slug> "Page name"
node scripts/project.mjs fork-page <slug> <routeId> <workspace/profiles/<PRODUCT_ID>/app/pages/….vue>
```

## Validate

To check that everything still works after a change:

```sh
npm run check:projects
npm run build
npm test
npm run updates:check
```

## Upgrading

See `docs/UPGRADING.md`. Everything of yours lives in `workspace/`: your product profiles, their
projects, your work on the samples and your preferences. Updates keep it and never overwrite it.

Once a day the studio checks this repository for a newer version and lets you know. It never installs
anything on its own, and it sends nothing about you or your work.

## Security

What Ninode does on your computer, and how to report a problem, is in `SECURITY.md`.

## License

The studio is Apache 2.0 (see `LICENSE` and `NOTICE`). The sample apps in `samples/` are licensed
separately, CC BY-NC-ND 4.0 (see `samples/LICENSE.md`).

Fonts: the screens use the fonts already on your computer, so nothing is downloaded from the web
and each sample looks as your system shows it. The studio's own interface uses IBM Plex Sans and
IBM Plex Mono, open source and installed with it.

Made by Nino Ngamaharat ([@AlphaFishu](https://github.com/AlphaFishu)).
