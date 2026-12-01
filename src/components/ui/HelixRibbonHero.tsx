"use client";

import { useReducedMotion } from "framer-motion";
import * as React from "react";

/**
 * HelixRibbonHero — a portfolio hero on a dark field with one accent colour. The name lands
 * letter by letter beside a small portrait; scrolling pulls the two lines of
 * the name apart while a ribbon of project screenshots, bent around a helix,
 * rises through the screen and spins past. When it has gone, the first six
 * projects drop into a captioned grid.
 *
 * The section pins its stage for `screens` screen heights of scroll. `height`
 * is the stage height and must be a definite length. The top of the stage is
 * kept clear for the site's fixed navbar.
 */

export type HelixProject = {
  /** Screenshot, 3:2 (the ribbon stretches anything else to fit). */
  src: string;
  /** Caption under the card in the closing grid. */
  title: string;
};

export interface HelixRibbonHeroProps {
  id?: string;
  /** Accessible name of the section and its heading. */
  label: string;
  /** Stage height. Must be a definite length. */
  height?: string;
  /** Screen heights of scroll the story takes. */
  screens?: number;
  /** First line of the headline. */
  greeting: string;
  /** Second line, set under the first. */
  name: string;
  portrait: string;
  portraitAlt: string;
  /** Up to twelve ride the ribbon; the first six fill the closing grid. */
  projects: readonly HelixProject[];
  /** Small block beside the headline; under it where there is no room. */
  count: React.ReactNode;
  bio: string;
  scrollHint?: string;
  /** Field colour. */
  background?: string;
  /** Type colour. */
  foreground?: string;
  /** The name, the small labels and the glow behind the headline. */
  accent?: string;
  /** Seconds to hold the intro back, e.g. while a preloader covers the page. */
  introDelay?: number;
  className?: string;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** 0 before a, 1 after b, linear between. */
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeSine = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);

/** Scroll windows of the story, 0 to 1 over the pin. */
const PHASE = {
  bio: [0, 0.06],
  split: [0.08, 0.36],
  helix: [0.02, 0.62],
  grid: [0.53, 0.63],
  gridStagger: 0.026,
  gridScroll: [0.8, 1],
  /** reduced motion: fades in place instead */
  calmOut: [0.04, 0.2],
  calmIn: [0.42, 0.58],
};

/** Cards per helix turn, slices per card, the turn's rise in card heights, and the tilt. */
const HELIX = { perTurn: 7, slices: 4, pitch: 1.34, tiltZ: -17, tiltX: -9 };

/** Headline lines slide apart: line one right, line two left, by this fraction of the width. */
function headline(p: number) {
  const t = easeInOut(seg(p, PHASE.split[0], PHASE.split[1]));
  return { l1: t, l2: -t, gone: t >= 1 };
}

/** Where the ribbon is: rise 0 = hidden below, 1 = gone above; spin in radians. */
function helix(p: number) {
  const t = seg(p, PHASE.helix[0], PHASE.helix[1]);
  return { rise: easeSine(t) * 0.35 + t * 0.65, spin: -0.85 * Math.PI + t * 2.1 * Math.PI, t };
}

/** Landing progress of grid card i. */
function gridCard(p: number, i: number) {
  const a = PHASE.grid[0] + i * PHASE.gridStagger;
  return easeOut(seg(p, a, a + (PHASE.grid[1] - PHASE.grid[0])));
}

const gridScroll = (p: number) => easeInOut(seg(p, PHASE.gridScroll[0], PHASE.gridScroll[1]));

const CSS = [
  ".hrh-root{position:relative;width:100%;isolation:isolate}",
  ".hrh-root img{max-width:none;display:block}",
  ".hrh-stage{position:sticky;top:0;overflow:hidden;color:var(--hrh-fg);background:radial-gradient(60% 42% at 50% 44%,color-mix(in srgb,var(--hrh-accent) 26%,transparent),transparent 75%),var(--hrh-bg);--hrh-g:clamp(16px,2.2vw,32px);font-family:var(--font-sans)}",
  ".hrh-view{position:absolute;inset:0;perspective-origin:50% 50%}",
  ".hrh-scene{position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d}",
  ".hrh-screw,.hrh-group{position:absolute;left:0;top:0;width:0;height:0;transform-style:preserve-3d}",
  ".hrh-slice{position:absolute;left:0;top:0;transform-origin:0 0;background-repeat:no-repeat;backface-visibility:hidden}",
  ".hrh-line{position:absolute;left:0;top:0;white-space:nowrap;font-family:var(--font-display);font-weight:400;line-height:1;letter-spacing:-0.005em;text-transform:uppercase}",
  ".hrh-ch{display:inline-block}",
  ".hrh-name{color:var(--hrh-accent)}",
  // small type is lifted a little so it stays legible on the dark field
  ".hrh-count,.hrh-hint,.hrh-cap span:last-child{color:color-mix(in srgb,var(--hrh-accent),white 16%)}",
  ".hrh-port{position:absolute;left:0;top:0;overflow:hidden;background:#1c1c1c}",
  ".hrh-root:not([data-ready=true]) .hrh-view,.hrh-root:not([data-ready=true]) .hrh-count,.hrh-root:not([data-ready=true]) .hrh-fade{visibility:hidden}",
  ".hrh-root[data-ready=true] .hrh-ch{animation:hrh-rise .7s cubic-bezier(.2,.75,.2,1) both}",
  ".hrh-root[data-ready=true] .hrh-port{animation:hrh-port .8s cubic-bezier(.2,.75,.2,1) calc(var(--hrh-delay) + .32s) both}",
  ".hrh-port img{width:100%;height:100%;object-fit:cover;object-position:50% 0}",
  ".hrh-root[data-ready=true] .hrh-fade{animation:hrh-fade .7s ease-out calc(var(--hrh-delay) + .2s) both}",
  // the label beside the name does not wait for the rest: it is in as soon as the preloader lifts
  ".hrh-root[data-ready=true] .hrh-count .hrh-fade{animation-delay:var(--hrh-delay);animation-duration:.3s}",
  // a fade behind the site navbar: passing cards dim out, with no hard edge once the navbar hides
  ".hrh-top{position:absolute;left:0;right:0;top:0;z-index:6;height:4rem;background:linear-gradient(var(--hrh-bg) 25%,transparent)}",
  ".hrh-foot{position:absolute;left:0;right:0;bottom:0;z-index:4;display:flex;align-items:flex-end;justify-content:space-between;gap:24px;padding:var(--hrh-g)}",
  ".hrh-bio{margin:0;max-width:24em;font-size:clamp(14px,1.3vw,19px);font-weight:600;line-height:1.22;letter-spacing:-0.01em}",
  ".hrh-hint{font-size:13px;font-weight:700;letter-spacing:.02em;text-transform:uppercase;line-height:1;white-space:nowrap}",
  ".hrh-count{position:absolute;left:0;top:0;z-index:3;font-size:13px;font-weight:700;letter-spacing:.02em;text-transform:uppercase;line-height:1.2}",
  ".hrh-grid{position:absolute;inset:0;z-index:5;pointer-events:none}",
  // cards fly in by transform only, scaling about their top centre
  ".hrh-card{position:absolute;left:0;top:0;opacity:0;transform-origin:50% 0}",
  ".hrh-card-img{position:relative;overflow:hidden;background:#1c1c1c}",
  ".hrh-card-img img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover}",
  ".hrh-cap{display:flex;justify-content:space-between;gap:8px;padding-top:10px;font-size:12px;font-weight:700;letter-spacing:.03em;text-transform:uppercase;line-height:1}",
  ".hrh-cap span:first-child{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}",
  "@keyframes hrh-rise{from{transform:translateY(60%);filter:blur(12px);opacity:0}60%{opacity:1}to{transform:none;filter:blur(0);opacity:1}}",
  "@keyframes hrh-port{from{clip-path:inset(0 0 100% 0);filter:blur(8px)}to{clip-path:inset(0 0 0 0);filter:blur(0)}}",
  "@keyframes hrh-fade{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}",
  "@media (min-width:40rem){.hrh-top{height:4.5rem}}",
  "@media (prefers-reduced-motion:reduce){.hrh-root[data-ready=true] .hrh-ch,.hrh-root[data-ready=true] .hrh-port,.hrh-root[data-ready=true] .hrh-fade{animation:none}}",
].join("\n");

const px = (v: number) => v.toFixed(2) + "px";

export function HelixRibbonHero({
  id,
  label,
  height = "100svh",
  screens = 5,
  greeting,
  name,
  portrait,
  portraitAlt,
  projects,
  count,
  bio,
  scrollHint = "Scroll down",
  background = "#0a0a0a",
  foreground = "#f4f2ee",
  accent = "#e5121f",
  introDelay = 0,
  className,
}: HelixRibbonHeroProps) {
  const rootRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const viewRef = React.useRef<HTMLDivElement>(null);
  const groupRef = React.useRef<HTMLDivElement>(null);
  const screwRef = React.useRef<HTMLDivElement>(null);
  const l1Ref = React.useRef<HTMLHeadingElement>(null);
  const l2Ref = React.useRef<HTMLDivElement>(null);
  const portRef = React.useRef<HTMLDivElement>(null);
  const countRef = React.useRef<HTMLDivElement>(null);
  const footRef = React.useRef<HTMLDivElement>(null);
  const topRef = React.useRef<HTMLDivElement>(null);
  const gridRef = React.useRef<HTMLDivElement>(null);
  // The ribbon's lower end leaves the screen last, while the grid lands, so
  // the grid's six sit at its upper end and are gone before their tiles arrive.
  const ribbon = projects.slice(0, 12).reverse();
  const tiles = projects.slice(0, 6);
  const [ready, setReady] = React.useState(false);
  const reduced = !!useReducedMotion();

  // Lay out once the headline face is in (or after 2.5 s without it), so the
  // headline is measured once and its intro plays once.
  React.useEffect(() => {
    let live = true;
    const go = () => live && setReady(true);
    const t = window.setTimeout(go, 2500);
    const family = l1Ref.current ? getComputedStyle(l1Ref.current).fontFamily : "";
    document.fonts
      .load("400 100px " + family)
      .catch(() => undefined)
      .then(go);
    return () => {
      live = false;
      window.clearTimeout(t);
    };
  }, []);

  React.useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    const view = viewRef.current;
    const group = groupRef.current;
    const screw = screwRef.current;
    const l1 = l1Ref.current;
    const l2 = l2Ref.current;
    const port = portRef.current;
    const countEl = countRef.current;
    const foot = footRef.current;
    const topBar = topRef.current;
    const grid = gridRef.current;
    if (!ready || !root || !stage || !view || !group || !screw || !l1 || !l2 || !port || !countEl || !foot || !topBar || !grid) return;
    const slices = Array.from(screw.children) as HTMLDivElement[];
    const cards = Array.from(grid.children) as HTMLDivElement[];
    const n = slices.length / (HELIX.slices * 2);
    const S = HELIX.slices;

    // ---- layout, redone on resize ----
    const L = {
      W: 0, H: 0, R: 0, cw: 0, ch: 0, pitch: 0, dTheta: 0, persp: 0, zHead: 0,
      cols: 3, slot: [] as { x: number; y: number }[], tw: 0, th: 0, gridH: 0, top: 0, g: 0,
    };
    const layout = () => {
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      if (!W || !H) return;
      L.W = W;
      L.H = H;
      const mobile = W < 720;
      const g = parseFloat(getComputedStyle(foot).paddingLeft) || 24;
      L.g = g;

      // helix
      const U = Math.max(Math.min(W, H * 1.6), H * 0.62);
      L.cw = U * 0.4;
      L.ch = L.cw / 1.5;
      L.dTheta = (Math.PI * 2) / HELIX.perTurn;
      L.R = L.cw / L.dTheta;
      L.pitch = L.ch * HELIX.pitch;
      L.persp = U * 1.05;
      view.style.perspective = px(L.persp);
      const sw = 2 * L.R * Math.sin(L.dTheta / S / 2);
      const dy = (L.pitch * (L.dTheta / S)) / (Math.PI * 2);
      const skew = (Math.atan2(dy, sw) * 180) / Math.PI;
      // two faces per slice, both readable: the back one is turned round and
      // shows the mirror segment, so the ribbon never shows reversed text. The
      // back one is also shaded, by a second background layer: painted once,
      // where a per-frame filter on every slice made the scroll stutter.
      for (let k = 0; k < slices.length; k++) {
        const back = k % 2;
        const i = Math.floor(k / (2 * S));
        const j = Math.floor(k / 2) % S;
        const a = i * L.dTheta + (j + 0.5) * (L.dTheta / S);
        const y = -(L.pitch * a) / (Math.PI * 2);
        const el = slices[k];
        // 1px of overlap each side hides the anti-aliasing hairline at every seam
        el.style.width = px(sw + 2);
        el.style.height = px(L.ch);
        const size = px(sw * S) + " " + px(L.ch);
        const pos = px(1 - (back ? S - 1 - j : j) * sw) + " 0px";
        el.style.backgroundSize = back ? "100% 100%," + size : size;
        el.style.backgroundPosition = back ? "0px 0px," + pos : pos;
        el.style.transform =
          "rotateY(" + ((a * 180) / Math.PI).toFixed(3) + "deg) translate3d(" + px(-sw / 2 - 1) + "," + px(y - L.ch / 2 + dy / 2) + "," + px(L.R) + ") skewY(" + (-skew).toFixed(3) + "deg)" + (back ? " translateX(" + px(sw + 2) + ") rotateY(180deg)" : "");
      }

      // headline: measured at 100px, then fitted. It sits a little behind the
      // ribbon's front so the near cards pass in front of it; its layout is
      // enlarged by exactly what the perspective takes away, so it renders 1:1.
      L.zHead = -L.R * 0.45;
      const s = L.persp / (L.persp - L.zHead);
      l1.style.fontSize = "100px";
      l2.style.fontSize = "100px";
      const w1 = l1.offsetWidth;
      const w2 = l2.offsetWidth;
      // Anton's cap height and its baseline in a line-height: 1 box, as
      // fractions of the font size (measured from rendered ink).
      const cap = 0.86;
      const base = 0.925;
      const lead1 = l1.querySelector("[data-lead]") as HTMLElement | null;
      const o2 = lead1 ? lead1.offsetWidth / 100 : 0.5;
      const pw = cap * 0.8;
      const gap = 0.06;
      const lg = cap * 0.1;
      const bw = Math.max(w1 / 100 + gap + pw, o2 + w2 / 100);
      const bh = cap * 2 + lg;
      const f = Math.min(((mobile ? 0.9 : 0.8) * W) / bw, ((mobile ? 0.36 : 0.47) * H) / bh);
      const capH = cap * f;
      const left = -(bw * f) / 2 + (mobile ? 0 : W * 0.015);
      const topY = H * (mobile ? -0.08 : -0.06) - (bh * f) / 2;
      const place = (el: HTMLElement, x: number, capTop: number) => {
        el.style.fontSize = px(f / s);
        el.dataset.x = String(x / s);
        el.dataset.y = String((capTop - base * f + capH) / s);
      };
      place(l1, left, topY);
      place(l2, left + o2 * f, topY + capH + lg * f);
      port.style.width = px((pw * f) / s);
      port.style.height = px(capH / s);
      port.dataset.x = String((left + (w1 / 100 + gap) * f) / s);
      port.dataset.y = String(topY / s);
      // the count sits on the second line's baseline, left of it; under it on
      // phones and wherever the gap beside the name is too narrow to read in
      const room = o2 * f - g;
      const below = mobile || room < 200;
      countEl.style.maxWidth = px(below ? Math.min(320, W - 2 * g) : Math.min(320, room));
      const ch = countEl.offsetHeight;
      const baseline2 = topY + capH * 2 + lg * f;
      countEl.style.left = px(W / 2 + left);
      countEl.style.top = px(H / 2 + baseline2 + (below ? 22 : -ch));

      // grid
      const cols = mobile ? 2 : 3;
      const gx = mobile ? 12 : Math.round(g * 0.9);
      const gy = mobile ? 22 : Math.round(g * 1.2);
      const navH = topBar.offsetHeight;
      const capRow = 22;
      const rows = Math.ceil(cards.length / cols);
      const topPad = navH + (mobile ? 12 : g * 0.6);
      L.cols = cols;
      L.tw = (W - 2 * g - (cols - 1) * gx) / cols;
      L.th = L.tw / 1.5;
      L.gridH = rows * (L.th + capRow) + (rows - 1) * gy;
      L.top = topPad;
      L.slot = cards.map((_, i) => ({ x: g + (i % cols) * (L.tw + gx), y: Math.floor(i / cols) * (L.th + capRow + gy) }));
      cards.forEach((c) => {
        const img = c.firstElementChild as HTMLElement;
        img.style.width = px(L.tw);
        img.style.height = px(L.th);
        c.style.width = px(L.tw);
      });
      draw();
    };

    // ---- per frame ----
    let cur = 0;
    let goal = 0;
    const draw = () => {
      const p = cur;
      const { W, H } = L;
      if (!W) return;
      const calm = reduced;

      // headline + chrome
      const hd = headline(p);
      const out = calm ? 1 - seg(p, PHASE.calmOut[0], PHASE.calmOut[1]) : 1;
      const shift = W * 0.95;
      const z = L.zHead;
      const s = L.persp / (L.persp - z);
      const setHead = (el: HTMLElement, dx: number) => {
        const x = Number(el.dataset.x) + dx / s;
        const y = Number(el.dataset.y);
        el.style.transform = "translate3d(" + px(x) + "," + px(y) + "," + px(z) + ")";
        el.style.opacity = calm ? String(out) : hd.gone ? "0" : "1";
      };
      setHead(l1, calm ? 0 : hd.l1 * shift);
      setHead(port, calm ? 0 : hd.l1 * shift);
      setHead(l2, calm ? 0 : hd.l2 * shift);
      const bioT = calm ? 1 - out : seg(p, PHASE.bio[0], PHASE.bio[1]);
      foot.style.opacity = String(1 - bioT);
      foot.style.transform = "translateY(" + px(bioT * 40) + ")";
      const cT = calm ? 1 - out : seg(p, PHASE.split[0], PHASE.split[0] + 0.08);
      countEl.style.opacity = String(1 - cT);
      countEl.style.transform = "translateX(" + px(-cT * 30) + ")";

      // helix
      const hx = helix(p);
      if (calm || hx.t <= 0 || hx.t >= 1) {
        group.style.visibility = "hidden";
      } else {
        group.style.visibility = "visible";
        const span = (L.pitch * ((n - 1) * L.dTheta)) / (Math.PI * 2);
        const reach = H / 2 + span / 2 + L.ch * 1.6;
        const rise = reach - hx.rise * 2 * reach;
        const phi = hx.spin;
        const screwY = -(L.pitch * phi) / (Math.PI * 2);
        const centre = -(span / 2) + screwY;
        group.style.transform =
          "translate3d(" + px(-W * 0.04) + "," + px(rise - centre) + "," + px(-L.R) + ") rotateZ(" + HELIX.tiltZ + "deg) rotateX(" + HELIX.tiltX + "deg)";
        screw.style.transform = "rotateY(" + ((phi * 180) / Math.PI).toFixed(3) + "deg) translateY(" + px(screwY) + ")";
      }

      // grid
      const scrollY = gridScroll(p);
      const avail = H - L.top - L.g;
      const landY = H * 0.4;
      const endY = L.gridH <= avail ? L.top + (avail - L.gridH) / 2 : H - L.g - L.gridH;
      const baseY = landY + (endY - landY) * scrollY;
      for (let i = 0; i < cards.length; i++) {
        const el = cards[i];
        const slot = L.slot[i];
        const t = calm ? seg(p, PHASE.calmIn[0], PHASE.calmIn[1]) : gridCard(p, i);
        if (t <= 0) {
          el.style.opacity = "0";
          continue;
        }
        const cap = el.lastElementChild as HTMLElement;
        if (calm) {
          el.style.opacity = String(t);
          el.style.transform = "translate(" + px(slot.x) + "," + px(baseY + slot.y) + ")";
          cap.style.opacity = "1";
          continue;
        }
        // from the top edge, where the ribbon left, larger and tipped back
        const k = 1 - t;
        const grow = 1 + 0.4 * k;
        const w = L.tw * grow;
        const h = L.th * grow;
        // each card arrives from its own side, so none crosses a landed one:
        // the first row from the left, the top and the right, later rows from below
        const row = Math.floor(i / L.cols);
        const col = i % L.cols;
        const sx = slot.x - (w - L.tw) / 2;
        const sy = baseY + slot.y;
        let fromX = sx;
        let fromY = sy;
        if (row > 0) fromY = H + h * 0.1;
        else if (col === 0) fromX = -w * 1.05;
        else if (col === L.cols - 1) fromX = W + w * 0.05;
        else fromY = -h * 1.05;
        const x = sx + (fromX - sx) * k;
        const y = sy + (fromY - sy) * k;
        el.style.opacity = String(Math.min(1, t * 3));
        // x is the left edge at the grown size; the card scales about its centre
        el.style.transform =
          "translate(" + px(x + (w - L.tw) / 2) + "," + px(y) + ") perspective(" + px(L.persp) + ") rotateX(" + (k * 16).toFixed(2) + "deg) scale(" + grow.toFixed(4) + ")";
        cap.style.opacity = String(seg(t, 0.8, 1));
      }
    };

    // ---- scroll loop ----
    const target = () => {
      const r = root.getBoundingClientRect();
      const run = r.height - stage.offsetHeight;
      return run > 0 ? clamp01(-r.top / run) : 0;
    };
    let raf = 0;
    let last = performance.now();
    let visible = true;
    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      goal = target();
      const prev = cur;
      if (reduced) cur = goal;
      else {
        // just enough easing to smooth wheel steps without trailing the scroll
        cur += (goal - cur) * (1 - Math.exp(-dt / 60));
        if (Math.abs(goal - cur) < 0.00005) cur = goal;
      }
      // nothing to redraw while the page is still (a resize redraws via layout)
      if (cur !== prev) draw();
      raf = visible ? requestAnimationFrame(tick) : 0;
    };
    // the loop sleeps while the scene is off screen
    const io = new IntersectionObserver((es) => {
      visible = es[es.length - 1].isIntersecting;
      if (visible && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    });
    io.observe(root);
    const ro = new ResizeObserver(() => layout());
    ro.observe(stage);
    layout();
    cur = target();
    draw();
    // decode the ribbon's images up front; left to the first scroll, they
    // arrive while the ribbon is already moving and make it hitch
    projects.slice(0, 12).forEach((pr) => {
      const im = new Image();
      im.src = pr.src;
      im.decode().catch(() => undefined);
    });
    root.setAttribute("data-ready", "true");
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [ready, reduced, greeting, name, projects]);

  const letters = (text: string, delay0: number) =>
    Array.from(text).map((c, i) => (
      <span key={i} className="hrh-ch" style={{ animationDelay: (introDelay + delay0 + i * 0.045).toFixed(3) + "s" }}>
        {c === " " ? <span style={{ display: "inline-block", width: "0.12em" }} /> : c}
      </span>
    ));
  const firstWord = greeting.split(" ")[0];
  const restWords = greeting.slice(firstWord.length);

  return (
    <section
      ref={rootRef}
      id={id}
      className={"hrh-root" + (className ? " " + className : "")}
      style={
        {
          height: "calc(" + height + " * " + (screens + 1) + ")",
          "--hrh-bg": background,
          "--hrh-fg": foreground,
          "--hrh-accent": accent,
          "--hrh-delay": introDelay + "s",
        } as React.CSSProperties
      }
      aria-label={label}
    >
      <style>{CSS}</style>
      <div ref={stageRef} className="hrh-stage" style={{ height, width: "100%" }}>
        <div ref={viewRef} className="hrh-view">
          <div className="hrh-scene">
            <h1 ref={l1Ref} className="hrh-line" style={{ margin: 0 }} aria-label={label}>
              <span aria-hidden="true">
                <span data-lead="" style={{ display: "inline-block" }}>
                  {letters(firstWord + " ", 0.08)}
                </span>
                {letters(restWords.trimStart(), 0.08 + (firstWord.length + 1) * 0.045)}
              </span>
            </h1>
            <div ref={portRef} className="hrh-port">
              {/* eslint-disable-next-line @next/next/no-img-element -- sized by the layout loop */}
              <img src={portrait} alt={portraitAlt} draggable={false} />
            </div>
            <div ref={l2Ref} className="hrh-line hrh-name" aria-hidden="true">
              {letters(name, 0.3)}
            </div>
            <div ref={groupRef} className="hrh-group" aria-hidden="true" style={{ visibility: "hidden" }}>
              <div ref={screwRef} className="hrh-screw">
                {ribbon.flatMap((pr, i) =>
                  Array.from({ length: HELIX.slices * 2 }, (_, j) => (
                    <div
                      key={i + "-" + j}
                      className="hrh-slice"
                      // odd slices are the back faces: a flat shade over the image
                      style={{ backgroundImage: (j % 2 ? "linear-gradient(rgb(0 0 0/.3),rgb(0 0 0/.3))," : "") + "url(" + JSON.stringify(pr.src) + ")" }}
                    />
                  )),
                )}
              </div>
            </div>
          </div>
        </div>

        <div ref={countRef} className="hrh-count">
          <span className="hrh-fade" style={{ display: "block" }}>
            {count}
          </span>
        </div>

        <div ref={gridRef} className="hrh-grid">
          {tiles.map((pr, i) => (
            <div key={pr.src} className="hrh-card">
              <div className="hrh-card-img">
                {/* eslint-disable-next-line @next/next/no-img-element -- sized by the layout loop */}
                <img src={pr.src} alt={pr.title} loading="lazy" draggable={false} />
              </div>
              <div className="hrh-cap" style={{ opacity: 0 }}>
                <span>{pr.title}</span>
                <span>
                  {i + 1}/{tiles.length}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div ref={footRef} className="hrh-foot">
          <p className="hrh-bio hrh-fade">{bio}</p>
          <span className="hrh-hint hrh-fade">{scrollHint}</span>
        </div>

        <div ref={topRef} className="hrh-top" aria-hidden="true" />
      </div>
    </section>
  );
}
