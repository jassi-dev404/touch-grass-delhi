'use client';

import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const cx = (...parts) => parts.filter(Boolean).join(' ');

const SMOOTH_TAU = 0.25;
const INTRO_TIME = 0.7;
const INTRO_STAGGER = 0.45;
const HALF_SQRT_PI = Math.sqrt(Math.PI) / 2;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const erf = x => {
  const a = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * a);
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return x < 0 ? -y : y;
};

const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = t => 1 - Math.pow(1 - t, 3);

const createEngine = (root, track, config, setLayout) => {
  const query = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const st = {
    offset: 0,
    velocity: 0,
    period: 0,
    length: 0,
    box: [0, 0],
    items: [],
    snaps: [],
    pitch: 0,
    crossMax: 0,
    sizeMax: 0,
    geo: null,
    layout: { copies: 2, primary: 0 },
    hovered: false,
    focused: false,
    pointer: null,
    pointerInside: false,
    mag: 0,
    magU: 0,
    magReady: false,
    pressedAt: -1e9,
    move: null,
    hold: 0,
    seek: null,
    visible: typeof IntersectionObserver === 'undefined',
    introStart: -1,
    introDone: !config.current.intro,
    itemMode: false,
    active: null,
    raf: 0,
    holdTimer: 0,
    last: 0,
    reduced: !!query?.matches,
    destroyed: false
  };

  const clearHoldTimer = () => {
    if (st.holdTimer) {
      clearTimeout(st.holdTimer);
      st.holdTimer = 0;
    }
  };

  const collect = () => {
    const items = [];
    Array.from(track.children).forEach((list, copy) => {
      Array.from(list.children).forEach((el, index) => {
        items.push({
          el,
          copy,
          index,
          content: el.children[0] || null,
          center: 0,
          size: 0,
          cross: 0,
          t: '',
          o: '',
          s: ''
        });
      });
    });
    st.items = items;
    st.active = null;
  };

  const clearItems = () => {
    for (const it of st.items) {
      it.el.style.transform = '';
      it.el.style.opacity = '';
      if (it.content) it.content.style.transform = '';
      it.t = it.o = it.s = '';
    }
  };

  const geometry = () => {
    const cfg = config.current;
    const L = st.length;
    const P = st.period;
    const hc = st.crossMax;
    const w = st.sizeMax;
    const bend = clamp(cfg.bend, -1, 1);
    const geo = {
      mode: cfg.layout,
      uMin: -L / 2 - w,
      uMax: L / 2 + w,
      lead: 0,
      focus: clamp(cfg.focus, 0, 1) * 0.9,
      focusSigma: Math.max(40, L * 0.18),
      magnify: clamp(cfg.magnify, 0, 1),
      magSigma: Math.max(hc * 1.4, st.pitch * 1.1),
      amp: 0,
      k: 0
    };
    let pad = cfg.scaleOnHover ? hc * 0.1 : 0;
    const lens = (1 + geo.focus) * (1 + geo.magnify) - 1;
    if (geo.mode === 'wave') {
      geo.amp = bend * (hc * 0.6 + L * 0.035);
      geo.k = (2 * Math.PI) / Math.max(1, L / 1.25);
      pad += Math.abs(geo.amp) + (lens * hc) / 2 + hc * 0.08;
    } else {
      pad += (lens * hc) / 2;
    }
    const extra = cfg.links ? 2 : 0;
    geo.lead = (Math.max(0, Math.ceil((-geo.uMin - L / 2) / P)) + extra) * P;
    const copies = Math.max(2, Math.ceil((geo.uMax + L / 2 + geo.lead) / P) + 2 + (extra ? 1 : 0));
    const primary = Math.min(copies - 1, Math.floor((geo.lead + L / 2) / P));
    st.geo = geo;
    root.style.setProperty('--logoloop-pad', `${Math.ceil(pad)}px`);
    if (copies !== st.layout.copies || primary !== st.layout.primary) {
      st.layout = { copies, primary };
      setLayout(st.layout);
    }
  };

  const measure = () => {
    const lists = track.children;
    if (!lists.length || !st.items.length) {
      st.period = 0;
      return;
    }
    track.style.transform = 'none';
    clearItems();
    const rootRect = root.getBoundingClientRect();
    const k = root.offsetWidth ? rootRect.width / root.offsetWidth || 1 : 1;
    const trackRect = track.getBoundingClientRect();
    const origin = trackRect.left;
    let crossMax = 0;
    let sizeMax = 0;
    for (const it of st.items) {
      const r = it.el.getBoundingClientRect();
      it.center = (r.left + r.width / 2 - origin) / k;
      it.size = r.width / k;
      it.cross = r.height / k;
      crossMax = Math.max(crossMax, it.cross);
      sizeMax = Math.max(sizeMax, it.size);
    }
    const a = lists[0].getBoundingClientRect();
    const b = lists[1] ? lists[1].getBoundingClientRect() : null;
    st.period = (b ? b.left - a.left : a.width) / k;
    const cs = getComputedStyle(root);
    st.box = [root.offsetWidth, root.offsetHeight];
    st.length = root.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    st.crossMax = crossMax;
    st.sizeMax = sizeMax;
    const first = st.items.filter(it => it.copy === 0);
    st.pitch = first.length ? st.period / first.length : st.period;
    st.snaps = first.map(it => it.center);
    st.itemMode = false;
    if (st.period <= 0) return;
    geometry();
  };

  const pointerU = () => (st.pointer ? st.pointer[0] - st.box[0] / 2 : null);

  const snapTarget = (from, dir) => {
    const P = st.period;
    const base = st.length / 2 + (st.geo?.lead ?? 0);
    let best = null;
    for (const c of st.snaps) {
      const s = c - base;
      const candidate = dir > 0 ? s + P * Math.ceil((from + 0.5 - s) / P) : s + P * Math.floor((from - 0.5 - s) / P);
      if (best === null || (dir > 0 ? candidate < best : candidate > best)) best = candidate;
    }
    return best ?? from;
  };

  const startMove = (target, duration) => {
    st.move = { from: st.offset, delta: target - st.offset, t: 0, dur: duration };
  };

  const stepTiming = speed => {
    const cycle = st.pitch / Math.max(1, Math.abs(speed));
    const move = clamp(cycle * 0.55, 0.35, 0.9);
    return { move, hold: Math.max(0.35, cycle - move) };
  };

  const write = (it, key, prop, value, target) => {
    if (it[key] !== value) {
      it[key] = value;
      target.style[prop] = value;
    }
  };

  const render = now => {
    const cfg = config.current;
    const geo = st.geo;
    const L = st.length;
    const half = L / 2;
    const T = -st.offset - geo.lead;
    track.style.transform = `translate3d(${T.toFixed(2)}px, 0px, 0px)`;
    const introRunning = st.introStart >= 0;
    const elapsed = introRunning ? (now - st.introStart) / 1000 : 0;
    const lensFocus = geo.focus;
    const lensMag = geo.magnify * st.mag;
    const cursorActive = lensMag > 0 && st.mag > 0.5;
    const wantsActive = cfg.focus > 0 || cfg.step || cursorActive;
    const needItems = geo.mode === 'wave' || lensFocus > 0 || lensMag > 0.0005 || introRunning;
    if (!needItems && st.itemMode) clearItems();
    st.itemMode = needItems;
    if (!needItems && !wantsActive) {
      if (st.active) {
        st.active.el.removeAttribute('data-active');
        st.active = null;
      }
      return;
    }
    let best = null;
    let bestDist = Infinity;
    for (const it of st.items) {
      const u = T + it.center - half;
      let w = u;
      let scale = 1;
      let opacity = 1;
      if (lensFocus > 0) {
        const kf = w / geo.focusSigma;
        scale *= 1 + lensFocus * Math.exp(-kf * kf);
        opacity *= 1 - 0.45 * lensFocus * (1 - Math.exp(-((u / (geo.focusSigma * 1.8)) ** 2)));
        w += lensFocus * geo.focusSigma * HALF_SQRT_PI * erf(kf);
      }
      const near = Math.abs(w - st.magU);
      if (lensMag > 0) {
        const km = (w - st.magU) / geo.magSigma;
        scale *= 1 + lensMag * Math.exp(-km * km);
        w += lensMag * geo.magSigma * HALF_SQRT_PI * erf(km);
      }
      const x = w;
      let y = 0;
      let rot = 0;
      if (geo.mode === 'wave') {
        y = geo.amp * Math.sin(geo.k * w);
        rot = (Math.atan(geo.amp * geo.k * Math.cos(geo.k * w)) * 90) / Math.PI;
      }
      const dist = cursorActive ? near : Math.abs(x);
      if (introRunning) {
        const pos = clamp((x + half) / Math.max(1, L), 0, 1);
        const e = easeOut(clamp((elapsed - pos * INTRO_STAGGER) / INTRO_TIME, 0, 1));
        opacity *= e;
        y += (1 - e) * 14;
      }
      if (wantsActive && dist < bestDist) {
        bestDist = dist;
        best = it;
      }
      if (!needItems) continue;
      const along = x - u;
      const t = `translate3d(${along.toFixed(2)}px, ${y.toFixed(2)}px, 0px)${rot ? ` rotate(${rot.toFixed(2)}deg)` : ''}`;
      write(it, 't', 'transform', t, it.el);
      write(it, 'o', 'opacity', opacity > 0.999 ? '' : opacity.toFixed(3), it.el);
      if (it.content) {
        write(it, 's', 'transform', Math.abs(scale - 1) < 0.0005 ? '' : `scale(${scale.toFixed(4)})`, it.content);
      }
    }
    const active = best && bestDist < Math.max(best.size, st.pitch) / 2 + 1 ? best : null;
    if (active !== st.active) {
      st.active?.el.removeAttribute('data-active');
      active?.el.setAttribute('data-active', '');
      st.active = active;
    }
  };

  const frame = now => {
    st.raf = 0;
    if (st.destroyed || !st.geo || st.period <= 0) return;
    const cfg = config.current;
    const dt = st.last ? clamp((now - st.last) / 1000, 0, 0.1) : 0;
    st.last = now;
    const P = st.period;
    let busy = false;
    let holdingStep = false;

    if (st.introStart === -1 && !st.introDone && st.visible) {
      if (cfg.intro && !st.reduced) {
        st.introStart = now;
      } else {
        st.introDone = true;
      }
      root.removeAttribute('data-intro');
    }
    if (st.introStart >= 0) {
      if ((now - st.introStart) / 1000 >= INTRO_TIME + INTRO_STAGGER) {
        st.introStart = -2;
        st.introDone = true;
      } else {
        busy = true;
      }
    }

    const paused = st.focused || (st.hovered && cfg.hoverValue !== undefined);
    const pausedSpeed = st.focused ? 0 : (cfg.hoverValue ?? 0);
    const target = st.reduced ? 0 : paused ? pausedSpeed * cfg.dirSign : cfg.speed * cfg.dirSign;

    if (st.seek) {
      st.seek.t = Math.min(1, st.seek.t + dt / st.seek.dur);
      st.offset = st.seek.from + st.seek.delta * easeInOut(st.seek.t);
      st.velocity = 0;
      if (st.seek.t >= 1) st.seek = null;
      busy = true;
    } else if (st.move) {
      st.move.t = Math.min(1, st.move.t + dt / st.move.dur);
      st.offset = st.move.from + st.move.delta * easeInOut(st.move.t);
      st.velocity = 0;
      busy = true;
      if (st.move.t >= 1) {
        st.move = null;
        st.hold = stepTiming(paused ? pausedSpeed : cfg.speed).hold;
      }
    } else if (cfg.step && !st.reduced) {
      const speed = paused ? pausedSpeed : cfg.speed;
      st.velocity = 0;
      if (speed) {
        st.hold -= dt;
        if (st.hold <= 0) {
          const dir = Math.sign(speed) * cfg.dirSign;
          startMove(snapTarget(st.offset, dir), stepTiming(speed).move);
          busy = true;
        } else {
          holdingStep = true;
        }
      }
    } else {
      st.velocity += (target - st.velocity) * (1 - Math.exp(-dt / SMOOTH_TAU));
      if (Math.abs(st.velocity - target) < 0.01) st.velocity = target;
      st.offset += st.velocity * dt;
      if (st.velocity !== 0 || target !== 0) busy = true;
    }

    if (!st.focused && !st.seek) {
      const wrapped = ((st.offset % P) + P) % P;
      if (st.move) st.move.from += wrapped - st.offset;
      st.offset = wrapped;
    }

    const wantMag = cfg.magnify > 0 && st.pointerInside && !st.reduced ? 1 : 0;
    if (st.mag !== wantMag) {
      st.mag += (wantMag - st.mag) * (1 - Math.exp(-dt / (wantMag ? 0.12 : 0.25)));
      if (Math.abs(wantMag - st.mag) < 0.002) st.mag = wantMag;
      busy = true;
    }
    const pu = st.mag > 0 ? pointerU() : null;
    if (pu !== null) {
      if (!st.magReady) {
        st.magU = pu;
        st.magReady = true;
      }
      const next = st.magU + (pu - st.magU) * (1 - Math.exp(-dt / 0.06));
      if (Math.abs(next - pu) > 0.05) busy = true;
      st.magU = Math.abs(next - pu) > 0.05 ? next : pu;
    } else if (st.mag === 0) {
      st.magReady = false;
    }

    render(now);

    if (busy && st.visible && !st.destroyed) {
      clearHoldTimer();
      st.raf = requestAnimationFrame(frame);
    } else if (holdingStep && st.visible && !st.destroyed) {
      clearHoldTimer();
      st.holdTimer = setTimeout(() => {
        st.holdTimer = 0;
        if (st.destroyed || !st.visible) return;
        st.hold = 0;
        wake();
      }, Math.max(16, st.hold * 1000));
    }
  };

  const wake = () => {
    if (st.raf || st.destroyed || !st.visible) return;
    clearHoldTimer();
    st.last = 0;
    st.raf = requestAnimationFrame(frame);
  };

  const local = e => {
    const r = root.getBoundingClientRect();
    const k = root.offsetWidth ? r.width / root.offsetWidth || 1 : 1;
    return [(e.clientX - r.left) / k, (e.clientY - r.top) / k];
  };

  const onEnter = e => {
    st.hovered = true;
    if (e.pointerType !== 'touch') {
      st.pointerInside = true;
      st.pointer = local(e);
    }
    wake();
  };

  const onLeave = () => {
    st.hovered = false;
    st.pointerInside = false;
    wake();
  };

  const onDown = () => {
    st.pressedAt = performance.now();
  };

  const onMove = e => {
    if (e.pointerType !== 'touch') {
      st.pointer = local(e);
      st.pointerInside = true;
      wake();
    }
  };

  const onFocusIn = e => {
    if (performance.now() - st.pressedAt < 800) return;
    st.focused = true;
    const it = st.items.find(item => item.el.contains(e.target));
    if (it && st.geo) {
      const u = -st.offset - st.geo.lead + it.center - st.length / 2;
      const comfortable = Math.max(0, st.length / 2 - it.size);
      if (Math.abs(u) > comfortable) {
        st.move = null;
        st.seek = { from: st.offset, delta: u, t: 0, dur: clamp(0.35 + Math.abs(u) / 2000, 0.35, 0.8) };
      }
    }
    wake();
  };

  const onFocusOut = e => {
    if (root.contains(e.relatedTarget)) return;
    st.focused = false;
    wake();
  };

  const onMotion = () => {
    st.reduced = !!query?.matches;
    wake();
  };

  root.addEventListener('pointerenter', onEnter);
  root.addEventListener('pointerleave', onLeave);
  root.addEventListener('pointerdown', onDown);
  root.addEventListener('pointermove', onMove);
  root.addEventListener('focusin', onFocusIn);
  root.addEventListener('focusout', onFocusOut);
  query?.addEventListener?.('change', onMotion);

  let resizeObserver = null;
  const observed = new Set();
  const refresh = () => {
    collect();
    measure();
    if (resizeObserver) {
      const first = track.children[0];
      for (const el of [root, first]) {
        if (el && !observed.has(el)) {
          resizeObserver.observe(el);
          observed.add(el);
        }
      }
    }
    st.last = 0;
    if (st.raf) cancelAnimationFrame(st.raf);
    st.raf = 0;
    clearHoldTimer();
    if (st.geo && st.period > 0) frame(performance.now());
  };

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      measure();
      if (st.geo && st.period > 0) render(performance.now());
      wake();
    });
  } else {
    window.addEventListener('resize', refresh);
  }

  let intersection = null;
  if (typeof IntersectionObserver !== 'undefined') {
    intersection = new IntersectionObserver(
      entries => {
        const entry = entries[entries.length - 1];
        st.visible = entry.isIntersecting;
        if (st.visible) wake();
        else clearHoldTimer();
      },
      { threshold: 0.1 }
    );
    intersection.observe(root);
  }

  const onVisibility = () => {
    if (!document.hidden) wake();
    else clearHoldTimer();
  };
  document.addEventListener('visibilitychange', onVisibility);

  const destroy = () => {
    st.destroyed = true;
    if (st.raf) cancelAnimationFrame(st.raf);
    clearHoldTimer();
    root.removeEventListener('pointerenter', onEnter);
    root.removeEventListener('pointerleave', onLeave);
    root.removeEventListener('pointerdown', onDown);
    root.removeEventListener('pointermove', onMove);
    root.removeEventListener('focusin', onFocusIn);
    root.removeEventListener('focusout', onFocusOut);
    window.removeEventListener('resize', refresh);
    document.removeEventListener('visibilitychange', onVisibility);
    query?.removeEventListener?.('change', onMotion);
    resizeObserver?.disconnect();
    intersection?.disconnect();
  };

  return { refresh, wake, destroy };
};

export const LogoLoop = memo(
  ({
    logos,
    speed = 120,
    direction = 'left',
    width = '100%',
    logoHeight = 28,
    gap = 32,
    pauseOnHover,
    hoverSpeed,
    scaleOnHover = false,
    layout = 'line',
    bend = 0.5,
    focus = 0,
    magnify = 0,
    step = false,
    muted = 0,
    labels = 'none',
    intro = true,
    ariaLabel = 'Partner logos',
    className,
    style
  }) => {
    const rootRef = useRef(null);
    const trackRef = useRef(null);
    const engineRef = useRef(null);
    const [{ copies, primary }, setLayout] = useState({ copies: 3, primary: 1 });
    const [introPending] = useState(intro);

    const config = useRef(null);
    config.current = {
      speed,
      dirSign: direction !== 'right' ? 1 : -1,
      hoverValue: hoverSpeed !== undefined ? hoverSpeed : pauseOnHover === false ? undefined : 0,
      layout,
      bend,
      focus,
      magnify,
      step,
      intro,
      scaleOnHover,
      labels,
      links: logos.some(item => item.href)
    };

    useIsomorphicLayoutEffect(() => {
      const engine = createEngine(rootRef.current, trackRef.current, config, setLayout);
      engineRef.current = engine;
      return () => {
        engine.destroy();
        engineRef.current = null;
      };
    }, []);

    useIsomorphicLayoutEffect(() => {
      engineRef.current?.refresh();
    }, [copies, primary, logos, logoHeight, gap, labels, layout, bend, focus, magnify, scaleOnHover]);

    const amount = clamp(muted, 0, 1);
    const isMuted = amount > 0;

    const lists = useMemo(() => {
      const itemClass =
        'group/item relative flex-none mr-[var(--logoloop-gap)] text-[length:var(--logoloop-logoHeight)] leading-none group-data-[intro]/loop:opacity-0';
      const contentClass = item =>
        cx(
          'inline-flex items-center rounded text-inherit no-underline transition-[opacity,filter,color] duration-[350ms] ease-[ease] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current motion-reduce:transition-none',
          labels === 'below'
            ? 'flex-col gap-[calc(var(--logoloop-logoHeight)*0.22)]'
            : 'gap-[calc(var(--logoloop-logoHeight)*0.3)]',
          isMuted &&
            '[filter:grayscale(var(--logoloop-gray))] opacity-[var(--logoloop-dim)] group-hover/item:[filter:none] group-hover/item:opacity-100 group-focus-within/item:[filter:none] group-focus-within/item:opacity-100 group-data-[active]/item:[filter:none] group-data-[active]/item:opacity-100',
          !isMuted && !!item.href && 'hover:opacity-80'
        );
      const zoomClass = cx(
        'transition-transform duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none',
        scaleOnHover && 'group-hover/item:scale-120'
      );
      const labelClass =
        'whitespace-nowrap text-[length:max(11px,calc(var(--logoloop-logoHeight)*0.26))] font-medium leading-[1.2] opacity-[0.72]';

      return Array.from({ length: copies }, (_, copyIndex) => {
        const isPrimary = copyIndex === primary;
        return (
          <ul
            className="m-0 flex list-none items-center p-0"
            key={copyIndex}
            role="list"
            aria-hidden={isPrimary ? undefined : true}
          >
            {logos.map((item, itemIndex) => {
              const key = `${copyIndex}-${itemIndex}`;
              const inner = (
                <>
                  <img
                    className={cx(
                      'pointer-events-none block h-[var(--logoloop-logoHeight)] w-auto object-contain [-webkit-user-drag:none] [image-rendering:-webkit-optimize-contrast]',
                      zoomClass
                    )}
                    src={item.src}
                    alt={item.alt ?? ''}
                    title={item.title}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                  />
                  {labels === 'below' && item.title && (
                    <span className={labelClass} aria-hidden={!!item.alt}>
                      {item.title}
                    </span>
                  )}
                </>
              );
              const name = item.alt ?? item.title;
              return (
                <li className={itemClass} key={key} role="listitem">
                  {item.href ? (
                    <a
                      className={contentClass(item)}
                      href={item.href}
                      aria-label={name || 'logo link'}
                      target="_blank"
                      rel="noreferrer noopener"
                      draggable={false}
                      tabIndex={isPrimary ? undefined : -1}
                    >
                      {inner}
                    </a>
                  ) : (
                    <div className={contentClass(item)}>{inner}</div>
                  )}
                </li>
              );
            })}
          </ul>
        );
      });
    }, [copies, primary, logos, labels, scaleOnHover, isMuted]);

    const containerStyle = {
      width,
      '--logoloop-gap': `${gap}px`,
      '--logoloop-logoHeight': `${logoHeight}px`,
      ...(amount > 0 && {
        '--logoloop-gray': Math.min(1, amount * 2).toFixed(3),
        '--logoloop-dim': (1 - amount * 0.6).toFixed(3)
      }),
      ...style
    };

    return (
      <div
        ref={rootRef}
        className={cx('group/loop relative overflow-hidden py-[var(--logoloop-pad)] [-webkit-tap-highlight-color:transparent]', className)}
        style={containerStyle}
        role="region"
        aria-label={ariaLabel}
        data-intro={introPending ? '' : undefined}
        data-muted={amount > 0 ? '' : undefined}
        data-labels={labels !== 'none' ? labels : undefined}
      >
        <div
          className="relative z-0 flex w-max select-none will-change-transform [-webkit-user-select:none]"
          ref={trackRef}
        >
          {lists}
        </div>
      </div>
    );
  }
);

LogoLoop.displayName = 'LogoLoop';

export default LogoLoop;
