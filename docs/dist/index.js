const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const css = `
@keyframes snowfall-settle{from{transform:scale(0)}to{transform:scale(1)}}
[data-sf-relative]{position:relative}
[data-sf-cap]::after{
content:"";position:absolute;pointer-events:none;inset:-6px 5% auto;height:10px;
border-radius:45%;transform-origin:50% 65%;
background:linear-gradient(white 20%,var(--sf-ice,#eefaff) 60%,#a2bfd6);
mask:radial-gradient(ellipse 16% 60% at 15% 70%,black 95%,transparent),radial-gradient(ellipse 20% 66% at 40% 67%,black 95%,transparent),radial-gradient(ellipse 19% 48% at 65% 75%,black 95%,transparent),radial-gradient(ellipse 12% 62% at 88% 70%,black 95%,transparent);
animation:snowfall-settle calc(10s / var(--sf-speed)) ease-out calc(var(--sf-delay) / var(--sf-speed)) both}
`;
function normalize(options) {
    const number = (value, fallback, min, max) => value !== undefined && Number.isFinite(value)
        ? clamp(value, min, max)
        : fallback;
    return {
        enabled: options.enabled ?? true,
        density: number(options.density, 48, 0, 200),
        speed: number(options.speed, 1, 0.1, 5),
        wind: number(options.wind, 0.5, -3, 3),
        color: options.color ?? "#ffffff",
        accumulation: options.accumulation ?? true,
        shakeOnHover: options.shakeOnHover ?? true,
        seasonal: options.seasonal ?? false,
    };
}
export function createSnowfall(options = {}) {
    let running = false, cleanup, refresh;
    let config = normalize(options);
    function start() {
        if (running || typeof window === "undefined")
            return;
        running = true;
        const media = matchMedia("(prefers-reduced-motion: reduce)"), mobile = matchMedia("(max-width:640px)");
        let clear;
        function render() {
            clear?.();
            clear = undefined;
            refresh = undefined;
            const months = config.seasonal === true ? [12, 1, 2] : config.seasonal;
            if (!config.enabled ||
                media.matches ||
                document.readyState === "loading" ||
                (months && !months.includes(new Date().getMonth() + 1)))
                return;
            const count = Math.round(config.density / (mobile.matches ? 2 : 1));
            if (!count)
                return;
            const layer = document.createElement("div");
            layer.setAttribute("aria-hidden", "true");
            layer.dataset.snowfall = "";
            layer.style.cssText =
                "position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:9999;user-select:none";
            const color = () => CSS.supports("color", config.color) ? config.color : "white";
            layer.style.color = color();
            const wind = config.wind * 15;
            const flakes = [];
            for (let i = 0; i < count; i++) {
                const f = document.createElement("span"), size = Math.random(), duration = 17000 - size * 8500;
                f.textContent = i % 4 === 0 ? "❄" : "";
                f.style.cssText =
                    "position:absolute;top:-30px;line-height:1;border-radius:50%;";
                f.style.left = Math.random() * 100 - wind / 2 + "%";
                f.style.opacity = String(0.35 + size * 0.6);
                if (f.textContent)
                    f.style.fontSize = 9 + size * 12 + "px";
                else {
                    f.style.width = f.style.height = 2 + size * 4 + "px";
                    f.style.background = "currentColor";
                    if (size > 0.85)
                        f.style.filter = "blur(1px)";
                }
                layer.append(f);
                const sway = 2 + Math.random() * 4;
                const animation = f.animate(Array.from({ length: 9 }, (_, j) => ({
                    transform: "translate(" +
                        ((wind * j) / 8 + Math.sin((j * Math.PI) / 2) * sway) +
                        "vw," +
                        j * 14 +
                        "vh) rotate(" +
                        j * 35 +
                        "deg)",
                })), {
                    duration,
                    delay: -((i + 0.5) / count) * duration,
                    iterations: Infinity,
                });
                animation.playbackRate = config.speed;
                flakes.push(animation);
            }
            document.body.append(layer);
            clear = () => layer.remove();
            const caps = new Set();
            refresh = (previous) => {
                if (previous.color !== config.color) {
                    const ice = color();
                    layer.style.color = ice;
                    for (const el of caps)
                        el.style.setProperty("--sf-ice", ice);
                }
                if (previous.speed !== config.speed) {
                    for (const flake of flakes)
                        flake.updatePlaybackRate(config.speed);
                    // Scale elapsed time with the CSS duration to preserve buildup progress.
                    if (!caps.size)
                        return;
                    const settling = document
                        .getAnimations()
                        .filter((a) => a instanceof CSSAnimation &&
                        a.animationName === "snowfall-settle" &&
                        a.effect instanceof KeyframeEffect &&
                        caps.has(a.effect.target));
                    for (const el of caps)
                        el.style.setProperty("--sf-speed", String(config.speed));
                    for (const a of settling)
                        a.currentTime =
                            (Number(a.currentTime) * previous.speed) / config.speed;
                }
            };
            if (!config.accumulation)
                return;
            const style = document.createElement("style");
            style.textContent = css;
            document.head.append(style);
            function remove(el) {
                el.removeAttribute("data-sf-cap");
                el.removeAttribute("data-sf-relative");
                el.style.removeProperty("--sf-delay");
                el.style.removeProperty("--sf-speed");
                el.style.removeProperty("--sf-ice");
                caps.delete(el);
            }
            function measure(elements) {
                const targets = [];
                for (const el of elements) {
                    if (!document.body.contains(el) || !el.hasAttribute("data-snow")) {
                        if (caps.has(el))
                            remove(el);
                        continue;
                    }
                    targets.push({
                        el,
                        relative: !caps.has(el) && getComputedStyle(el).position === "static",
                        top: el.getBoundingClientRect().top,
                    });
                }
                const height = Math.max(1, innerHeight);
                const ice = color();
                for (const { el, relative, top } of targets) {
                    if (!caps.has(el)) {
                        caps.add(el);
                        if (relative)
                            el.dataset.sfRelative = "";
                        el.dataset.sfCap = "";
                        el.style.setProperty("--sf-ice", ice);
                        el.style.setProperty("--sf-speed", String(config.speed));
                    }
                    el.style.setProperty("--sf-delay", 0.4 + clamp(top / height, 0, 1) * 9 + "s");
                }
            }
            measure(document.querySelectorAll("[data-snow]"));
            const pending = new Set();
            let frame = 0;
            function schedule() {
                if (!frame && pending.size)
                    frame = requestAnimationFrame(() => {
                        frame = 0;
                        measure(pending);
                        pending.clear();
                    });
            }
            function resize() {
                caps.forEach((el) => pending.add(el));
                schedule();
            }
            function collect(node) {
                if (!(node instanceof Element))
                    return;
                const selector = "[data-snow],[data-sf-cap]";
                if (node.matches(selector))
                    pending.add(node);
                node
                    .querySelectorAll(selector)
                    .forEach((el) => pending.add(el));
            }
            const observer = new MutationObserver((records) => {
                for (const record of records) {
                    if (record.target === layer)
                        continue;
                    if (record.type === "attributes")
                        pending.add(record.target);
                    else {
                        record.addedNodes.forEach(collect);
                        record.removedNodes.forEach(collect);
                    }
                }
                schedule();
            });
            observer.observe(document.body, {
                subtree: true,
                childList: true,
                attributes: true,
                attributeFilter: ["data-snow"],
            });
            window.addEventListener("resize", resize);
            const cooldown = new WeakMap();
            function shed(e) {
                if (!config.shakeOnHover ||
                    e.pointerType === "touch" ||
                    !(e.target instanceof Element))
                    return;
                const el = e.target.closest("[data-sf-cap]");
                if (!el ||
                    (e.relatedTarget instanceof Node && el.contains(e.relatedTarget)) ||
                    performance.now() < (cooldown.get(el) ?? 0))
                    return;
                const depth = new DOMMatrix(getComputedStyle(el, "::after").transform)
                    .m22;
                if (depth < 0.08)
                    return;
                cooldown.set(el, performance.now() + 950);
                el.animate([
                    { translate: "0 0" },
                    { translate: "-3px -1px" },
                    { translate: "2px 0" },
                    { translate: "0 0" },
                ], { duration: 270, pseudoElement: "::after" });
                el.animate([
                    { scale: "1" },
                    { scale: "0.94 0.55", offset: 0.07 },
                    { scale: "1" },
                ], { duration: 3200, pseudoElement: "::after" });
                const r = el.getBoundingClientRect();
                for (let i = 0; i < 10 && layer.childElementCount < count + 24; i++) {
                    const bit = document.createElement("i");
                    bit.style.cssText =
                        "position:absolute;background:currentColor;border-radius:50%";
                    bit.style.width = bit.style.height = 2 + Math.random() * 5 + "px";
                    bit.style.left =
                        r.left +
                            r.width * (0.5 + (Math.random() - 0.5) * 0.8 * depth) +
                            "px";
                    bit.style.top = r.top - 3 + "px";
                    layer.append(bit);
                    const dx = Math.random() * 60 - 30, dy = 70 + Math.random() * 100;
                    const fall = bit.animate([
                        { transform: "translate(0,0)" },
                        {
                            transform: "translate(" + dx * 0.5 + "px," + dy * 0.2 + "px)",
                            opacity: 1,
                        },
                        { transform: "translate(" + dx + "px," + dy + "px)", opacity: 0 },
                    ], { duration: 500 + dy * 2, fill: "both" });
                    fall.onfinish = () => bit.remove();
                }
            }
            document.addEventListener("pointerover", shed);
            clear = () => {
                cancelAnimationFrame(frame);
                observer.disconnect();
                window.removeEventListener("resize", resize);
                document.removeEventListener("pointerover", shed);
                caps.forEach(remove);
                style.remove();
                layer.remove();
            };
        }
        let month = new Date().getMonth();
        const timer = config.seasonal
            ? window.setInterval(() => {
                const next = new Date().getMonth();
                if (next !== month) {
                    month = next;
                    render();
                }
            }, 60000)
            : undefined;
        if (document.readyState === "loading")
            document.addEventListener("DOMContentLoaded", render, { once: true });
        for (const m of [media, mobile])
            m.addEventListener("change", render);
        cleanup = () => {
            window.clearInterval(timer);
            document.removeEventListener("DOMContentLoaded", render);
            for (const m of [media, mobile])
                m.removeEventListener("change", render);
            clear?.();
        };
        render();
    }
    function stop() {
        running = false;
        refresh = undefined;
        cleanup?.();
        cleanup = undefined;
    }
    function update(next) {
        const previous = config;
        config = normalize({ ...previous, ...next });
        if (!running)
            return;
        if (previous.enabled !== config.enabled ||
            previous.density !== config.density ||
            previous.wind !== config.wind ||
            previous.accumulation !== config.accumulation ||
            (previous.seasonal !== config.seasonal &&
                String(previous.seasonal) !== String(config.seasonal))) {
            stop();
            start();
        }
        else
            refresh?.(previous);
    }
    return { start, stop, update };
}
