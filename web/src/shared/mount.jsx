// The bridge between a page's existing scripts and a component: render `vnode` into
// `el`, which the component then owns. Calling it again with new props re-renders in
// place (Preact diffs against what it drew last time), so a caller that used to rebuild
// a box with innerHTML on every change can call this on every change instead.
import { render } from 'preact';

export function mount(el, vnode) {
  if (!el) return;
  render(vnode, el);
}
