<script setup lang="ts">
import MeridianButton from "../components/MeridianButton.vue";
import MeridianBadge from "../components/MeridianBadge.vue";

defineOptions({ name: "MeridianControlsGallery" });

const variants = [
  { id: "primary", label: "Search flights", use: "The one main action of a screen." },
  { id: "ink", label: "Show boarding pass", use: "The main action on a photograph or a light card, where it must stay dark." },
  { id: "outline", label: "Change seat", use: "A second action beside or below the primary one." },
  { id: "ghost", label: "Details", use: "The quietest action: inside a row, or beside an outline button." },
] as const;

/** Which token colours which part, so nobody has to open the component to find out. */
const tokens = [
  { part: "Container, primary", property: "background", token: "background-brand" },
  { part: "Container, primary, pressed", property: "background", token: "background-brand-pressed" },
  { part: "Label, primary", property: "color", token: "text-on-brand" },
  { part: "Container, ink", property: "background", token: "surface-inverse" },
  { part: "Label, ink", property: "color", token: "text-inverse" },
  { part: "Container, outline", property: "border", token: "border" },
  { part: "Container, outline", property: "background", token: "surface" },
  { part: "Container, outline and ghost, pressed", property: "background", token: "surface-sunken" },
  { part: "Label, outline and ghost", property: "color", token: "text" },
  { part: "Container", property: "radius", token: "radius-full" },
  { part: "Container", property: "height", token: "size-control-sm · size-control-md · size-control-lg" },
  { part: "Label", property: "font", token: "label (subhead when small)" },
];
</script>

<template>
  <div class="mv-gal">
    <!-- The reference entry: its blocks follow .md/workbench/design-system-guide.md, section 6, in order. -->
    <section id="mv-buttons" class="mv-gal-sec mv-entry">
      <h3>Buttons</h3>
      <p>A button starts an action. A screen has one primary button; everything else is quieter.</p>

      <div class="mv-entry-two">
        <div>
          <h4>When to use</h4>
          <ul>
            <li>To move a task forward: search, continue, pay.</li>
            <li>To change something the person can see: change seat, add a bag.</li>
          </ul>
        </div>
        <div>
          <h4>When not</h4>
          <ul>
            <li>To go somewhere without changing anything: use a row or a link.</li>
            <li>To choose between options: use a radio, a switch or a pill.</li>
            <li>For a second primary action on the same screen: pick one.</li>
          </ul>
        </div>
      </div>

      <h4>Anatomy</h4>
      <div class="mv-gal-surface app-ui" data-ds="meridian-v2-ui">
        <div class="mv-row">
          <MeridianButton variant="primary" size="lg">Search flights</MeridianButton>
          <MeridianButton variant="primary" size="lg" loading>Paying</MeridianButton>
        </div>
      </div>
      <ol class="mv-entry-parts">
        <li><strong>Container</strong> A pill. Its height is the size; its fill says the variant.</li>
        <li><strong>Label</strong> Says what happens next. One line, never cut.</li>
        <li><strong>Spinner</strong> Stands before the label while the action runs. The button cannot be tapped again.</li>
      </ol>

      <h4>Variants</h4>
      <div class="mv-entry-rows" role="table" aria-label="Button variants">
        <div v-for="v in variants" :key="v.id" class="mv-entry-row" role="row">
          <span role="cell" class="app-ui" data-ds="meridian-v2-ui">
            <MeridianButton :variant="v.id">{{ v.label }}</MeridianButton>
          </span>
          <span role="cell"><code>{{ v.id }}</code></span>
          <span role="cell">{{ v.use }}</span>
        </div>
      </div>

      <h4>Sizes</h4>
      <div class="mv-gal-surface app-ui" data-ds="meridian-v2-ui">
        <div class="mv-row">
          <MeridianButton size="lg">Large</MeridianButton>
          <MeridianButton size="md">Medium</MeridianButton>
          <MeridianButton size="sm">Small</MeridianButton>
        </div>
      </div>
      <p>Large in a pinned bottom bar and as a screen's main action. Medium inside a card or a sheet. Small in a row.</p>

      <h4>States</h4>
      <div class="mv-gal-surface app-ui" data-ds="meridian-v2-ui">
        <div class="mv-row">
          <MeridianButton>Default</MeridianButton>
          <MeridianButton disabled>Disabled</MeridianButton>
          <MeridianButton loading>Loading</MeridianButton>
          <MeridianButton variant="outline">Default</MeridianButton>
          <MeridianButton variant="outline" disabled>Disabled</MeridianButton>
        </div>
      </div>
      <p>Pressed darkens the fill while the finger is down; there is no hover on a phone. Disabled is for a step that is not ready yet, and the screen says what is missing.</p>

      <h4>Tokens</h4>
      <div class="mv-entry-rows mv-entry-rows--tokens" role="table" aria-label="Button tokens">
        <div class="mv-entry-row mv-entry-row--head" role="row">
          <span role="columnheader">Part</span>
          <span role="columnheader">Property</span>
          <span role="columnheader">Token</span>
        </div>
        <div v-for="t in tokens" :key="t.part + t.property" class="mv-entry-row" role="row">
          <span role="cell">{{ t.part }}</span>
          <span role="cell">{{ t.property }}</span>
          <span role="cell"><code>{{ t.token }}</code></span>
        </div>
      </div>

      <h4>Behaviour</h4>
      <p>A screen's main action sits in the pinned bottom bar, above the home bar and above the keyboard; that bar is the OS's (Design System → OS → Bottom bar). While an action runs the button shows its spinner; a wait the whole screen must sit out is the OS's full-screen loading (OS → Loading).</p>

      <h4>Content</h4>
      <ul>
        <li>Start with a verb and name what happens next: "Next: Seats", "Pay $554".</li>
        <li>Sentence case. Three words or fewer where it can be.</li>
        <li>Never "OK", "Submit" or "Click here".</li>
      </ul>

      <div class="mv-entry-two">
        <div>
          <h4>Do</h4>
          <ul>
            <li>Keep the primary button black: colour is for what is chosen, not for the action.</li>
            <li>Let the label say the step it leads to.</li>
          </ul>
        </div>
        <div>
          <h4>Don't</h4>
          <ul>
            <li>Put two primary buttons side by side.</li>
            <li>Give a button a square or half-round corner: it is a pill.</li>
          </ul>
        </div>
      </div>

      <h4>Related</h4>
      <p>Flight status badges (they look like pills but cannot be tapped) · OS → Bottom bar · OS → Loading.</p>
    </section>

    <section id="mv-badges" class="mv-gal-sec">
      <h3>Flight status badges</h3>
      <p>Restrained operational pills for live check-in, boarding, gate change, and scan outcomes.</p>
      <div class="mv-gal-surface app-ui" data-ds="meridian-v2-ui">
        <div class="mv-row">
          <MeridianBadge tone="primary">Check-in open</MeridianBadge>
          <MeridianBadge tone="positive">Boarded</MeridianBadge>
          <MeridianBadge tone="warning">Gate E38 changed</MeridianBadge>
          <MeridianBadge tone="negative">Wrong gate</MeridianBadge>
          <MeridianBadge tone="neutral">Scheduled</MeridianBadge>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.mv-gal {
  display: grid;
  gap: 32px;
}
.mv-gal-sec {
  display: grid;
  gap: 8px;
  scroll-margin-top: 84px;
}
.mv-gal-sec h3 {
  font-size: 18px;
  font-weight: 600;
}
.mv-gal-sec p {
  font-size: 13px;
  opacity: 0.72;
}
.mv-gal-surface {
  padding: var(--app-space-20);
  border: 1px solid var(--app-color-border-subtle);
  border-radius: var(--app-radius-card);
  background: var(--app-color-surface-page);
}
.mv-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--app-space-12);
}
/* A catalog entry, in the guide's block order: plain headings, lists and hairline rows. Only a
   live specimen gets a surface to sit on. The entry's own text sits on the tool's page, outside
   the design system's surface, so it is sized plainly like the rest of this page. */
.mv-entry h4 {
  margin-top: 14px;
  font-size: 14px;
  font-weight: 600;
}
.mv-entry ul,
.mv-entry ol {
  display: grid;
  gap: 4px;
  margin: 0;
  padding-left: 18px;
  font-size: 13px;
}
.mv-entry ul {
  list-style: disc;
}
.mv-entry ol {
  list-style: decimal;
}
.mv-entry-two {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 4px 32px;
}
.mv-entry-parts strong {
  margin-right: 4px;
}
.mv-entry-rows {
  display: grid;
  border-top: 1px solid rgb(0 0 0 / 10%);
}
.mv-entry-row {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.6fr) minmax(0, 1.6fr);
  align-items: center;
  gap: 16px;
  padding: 8px 0;
  border-bottom: 1px solid rgb(0 0 0 / 10%);
  font-size: 13px;
}
.mv-entry-row--head {
  padding: 6px 0;
  font-size: 11px;
  opacity: 0.6;
}
.mv-entry-row code {
  padding: 0;
  background: none;
  font-size: 12px;
}
/* A live button inside a row keeps its design system's tokens without bringing its page fill. */
.mv-entry-row .app-ui {
  background: transparent;
}
</style>
