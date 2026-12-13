/**
 * Where a screen was scrolled when it was left, so Back returns to the same place: the page
 * itself and anything inside it that scrolls on its own (a pager, a rail). A screen is mounted
 * afresh when it is returned to, so inner scrollers are found again by their position in the page.
 */
export interface ScrollMemory {
  top: number;
  inner: { path: number[]; left: number; top: number }[];
}

export function captureScroll(viewport: Element): ScrollMemory {
  const inner: ScrollMemory["inner"] = [];
  viewport.querySelectorAll<HTMLElement>("*").forEach((el) => {
    if (!el.scrollLeft && !el.scrollTop) return;
    const path: number[] = [];
    for (let node: Element = el; node !== viewport && node.parentElement; node = node.parentElement) {
      path.unshift(Array.prototype.indexOf.call(node.parentElement.children, node));
    }
    inner.push({ path, left: el.scrollLeft, top: el.scrollTop });
  });
  return { top: viewport.scrollTop, inner };
}

export function restoreScroll(viewport: Element, memory: ScrollMemory) {
  viewport.scrollTop = memory.top;
  for (const item of memory.inner) {
    let node: Element | undefined = viewport;
    for (const index of item.path) node = node?.children[index];
    if (!node) continue;
    node.scrollLeft = item.left;
    node.scrollTop = item.top;
  }
}
