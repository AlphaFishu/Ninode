# Product requirements (PRD)

## Purpose

Ninode Studio lets anyone vibe-code a functional prototype of their real app with the AI agent they
already use. It is a local, open-source studio (Apache 2.0) for AI-native app designers.

Most designs still reach engineers as screenshots and mockups, and the real app then makes its own
decisions: what happens on another language, larger text, or a path nobody drew. In Ninode the
designer makes those decisions on a working copy of the app: it runs in a simulated phone beside the
agent's chat, with its real logic, flows, states and design system, and the designer changes it by
telling the agent (typing, pointing at an element, drawing on a screenshot, pasting a link).

## Users

| Person | Role |
| --- | --- |
| Designer (anyone, non-technical included) | Works in their own AI agent's chat (Claude Code, Codex, Antigravity or another) with the studio open beside it. Gives the agent their code or Figma, plus docs or Confluence; looks, taps, points and decides in the studio. Never authors screens in the studio and never has to answer a technical question. |
| Their AI agent | Reads the repository's guides, builds inside a project, asks short questions, and answers in plain words. Only the designer's chat gives it instructions. |
| Author (owner) | Maintains the platform and the two sample apps, Meridian Air and Farnest, which prove the rules every app inherits. |

## Core requirements

1. **Local and private:** everything runs on the designer's computer. Ninode collects and uploads
   nothing; fonts are never fetched from the web unless the designer chooses one.
2. **The studio is for looking:** clicking navigates, switches conditions and compares; every change
   goes through the agent's chat. A studio control may copy a one-line prompt for the chat, never do
   the work itself.
3. **Master and projects:** each product's Master is the locked base, its map derived from the app.
   All work happens in projects, branches on top of it (`workspace/profiles/<profile>/projects/`).
   Show original puts Master's phone beside the project's, following it. Merging is taught by the
   agent in chat.
4. **Bring your app in:** the agent imports the designer's app and design system as a product
   profile, by a suggested route the designer can change (`.md/workbench/importing-an-app.md`).
5. **A faithful simulated phone:** real iPhone, Pixel and Galaxy models measured from the iOS 26.3
   simulator and Android 16 emulator; platform-owned OS behaviour (sheets, keyboard, bars, push and
   toasts, permissions with a happy-case default, dark mode where the app supports it); app
   languages (none, flags for two or three, a menu from four) and text sizes for accessibility.
6. **Test the logic:** the Console's Journey, State and Data tabs run triggers, event conditions and
   data on any page; a trigger always answers; one arrival rule opens every page the way its path
   arrives.
7. **One contract per design system:** screens use `--app-*` names only; colour is recorded in three
   layers; the Design System tab shows each system and the shared OS parts.
8. **Flows:** every journey as a compact flowchart drawn by one general rule.
9. **Developer hand-off:** the agent prepares a hand-off for a page, flow or project.
10. **Start page and guided tour:** first runs land on a start page that sells the locked master and
    copies, with a tour whose Ninode Guide cursor clicks for the user on Next.
11. **Author samples:** Meridian Air (an airline app in English, French and Swiss German) and Farnest
    (a stay-booking app), built in Ninode, CC BY-NC-ND 4.0; anyone may play and try ideas on copies;
    only the author changes their masters.
12. **Portable knowledge:** small linked guides live beside the code so any agent can work on it.

## Design principles

- Start from what a non-technical designer sees and believes; ask only what they can answer by
  looking at the phone.
- A bug seen on a sample is a bug in the global rule every app inherits.
- Platform behaviour reaches real-app level before new capabilities.
- Real numbers from real devices and documents, never guesses.

## Out of scope

Real backend submissions, real user accounts, real hardware access (camera, NFC, biometrics,
location), edits to external design files, wikis or repositories, a hosted or multi-user version,
stored version timelines (an idea is kept by duplicating its project), sharing for review, and
recording flows as video (owner, 2026-12-11).
