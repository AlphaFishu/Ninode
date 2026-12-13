// Where each of the author's samples lands: shared by the start page's View and the tour.
/**
 * Each sample's phone shows where its View lands (owner, 2026-12-12: open a project for someone
 * new, "i dont think they know how to navigate"): a real screen captured from the studio phone
 * (iPhone 16, 2x, square corners: the phone's display ring and rounded clip switched off), filed
 * as `bento/heroes/<product id>/<project slug>/<flow id>.webp`, and View opens that project and
 * starts that flow, as picking it in the pane does. A name ending `@<item id>` also asks the
 * flow's first screen to open on that item (Farnest's photo feed on the Lofoten cabin, only from
 * here). A sample without one shows its Home from `previews/` and opens its Master. Recapture
 * when those screens change.
 */
export interface Landing {
  src: string;
  project: string | null;
  flow: string | null;
  focus: string | null;
}
const heroFiles = import.meta.glob<string>("./bento/heroes/*/*/*.webp", {
  eager: true,
  import: "default",
});
const previewFiles = import.meta.glob<string>("./previews/*.webp", {
  eager: true,
  import: "default",
});
export function landingOf(id: string): Landing | undefined {
  for (const [file, src] of Object.entries(heroFiles)) {
    const [, product, project, flow, focus] =
      /\/heroes\/([^/]+)\/([^/]+)\/([^/@]+)(?:@([^/]+))?\.webp$/.exec(file) ??
      [];
    if (product === id) return { src, project, flow, focus: focus ?? null };
  }
  const src = previewFiles[`./previews/${id}.webp`];
  return src ? { src, project: null, flow: null, focus: null } : undefined;
}

/** The first visible sample whose View opens a project: the tour's fallback product. */
export function firstSampleWithProject(productIds: readonly string[]): string | undefined {
  return productIds.find((id) => landingOf(id)?.project);
}
