import { shallowReactive } from "vue";
import type { ProductPack } from "../platform/app/types";
import { announceSourceChange, packsChanged } from "../platform/engine/sourceUpdates";
import ownPacks from "./own";

// A product lives here, or in a Source folder of its own: a sample (samples/<id>/app) or the
// designer's own (workspace/profiles/<id>/app).
const modules = {
  ...import.meta.glob<ProductPack>("./*/pack.ts", { eager: true, import: "default" }),
  ...import.meta.glob<ProductPack>("../../samples/*/app/pack.ts", { eager: true, import: "default" }),
  ...ownPacks,
};

// The lists stay the same objects while the dev server adds or changes a Source, so a new app
// shows up in the source menu without reloading the page (sourceUpdates.ts).
interface ProductLists {
  packs: Record<string, ProductPack>;
  all: ProductPack[];
  visible: ProductPack[];
}
const lists: ProductLists = import.meta.hot?.data.lists ?? {
  packs: shallowReactive<Record<string, ProductPack>>({}),
  all: shallowReactive<ProductPack[]>([]),
  visible: shallowReactive<ProductPack[]>([]),
};
const before = { ...lists.packs };
// A build leaves the designer's own apps and any local-only Source out
// (scripts/source-assets-plugin.mjs): they load as empty.
const next = Object.fromEntries(
  Object.values(modules)
    .filter((pack): pack is ProductPack => Boolean(pack))
    .map((pack) => [pack.id, pack]),
);
for (const id of Object.keys(lists.packs)) if (!(id in next)) delete lists.packs[id];
Object.assign(lists.packs, next);
lists.all.splice(0, lists.all.length, ...Object.values(next));
/** Hide `blank` from the switcher as soon as any real product pack exists. */
const real = lists.all.filter((pack) => pack.id !== "blank");
lists.visible.splice(0, lists.visible.length, ...(real.length ? real : lists.all));
if (import.meta.hot) {
  if (import.meta.hot.data.lists) announceSourceChange({ products: packsChanged(before, next) });
  import.meta.hot.data.lists = lists;
  import.meta.hot.accept();
}

export const productPacks: Record<string, ProductPack> = lists.packs;

export const allProductPacks: readonly ProductPack[] = lists.all;

export const visibleProductPacks: readonly ProductPack[] = lists.visible;

export function getProductPack(id: string): ProductPack | undefined {
  return productPacks[id];
}
