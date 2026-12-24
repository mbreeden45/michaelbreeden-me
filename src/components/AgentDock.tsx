import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { MAX_CHARS, SUGGESTIONS } from "../agent/constants";
import { useAgent } from "../agent/context";

const PLACEHOLDERS = [
  "Ask what Michael has built",
  "Ask how the plugin is secured",
  "Ask which AI tools and models",
  "Ask anything. Dodgers welcome",
];

function useIsMobile() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia("(max-width: 639px)");
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia("(max-width: 639px)").matches,
    () => false,
  );
}

/**
 * The agent, always one tap away: a floating bar pinned to the bottom of every page that expands into a
 * conversation panel. It steps aside while the full "Ask the agent" section is on screen.
 */
export default function AgentDock() {
  const { messages, loading, error, open, setOpen, ask, clear } = useAgent();
  const [input, setInput] = useState("");
  // False on the server and during hydration, true afterwards: no setState-in-effect needed.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [sectionVisible, setSectionVisible] = useState(false);
  // The home page opens with the bar hidden so it never covers the hero buttons.
  const [heroAhead, setHeroAhead] = useState(
    () => typeof window !== "undefined" && window.location.pathname === "/",
  );
  const [ph, setPh] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const isMobile = useIsMobile();
  const modalOpen = isMobile && open;
  const sheetInputRef = useRef<HTMLInputElement>(null);
  const [vv, setVv] = useState<{ h: number; top: number } | null>(null);

  // Phone chat sheet: lock page scroll, track the visible viewport (keyboard), focus the input.
  useEffect(() => {
    if (!modalOpen) return;
    const scrollY = window.scrollY;
    const b = document.body.style;
    const prev = { position: b.position, top: b.top, width: b.width };
    b.position = "fixed";
    b.top = `-${scrollY}px`;
    b.width = "100%";
    const v = window.visualViewport;
    const sync = () => v && setVv({ h: v.height, top: v.offsetTop });
    sync();
    v?.addEventListener("resize", sync);
    v?.addEventListener("scroll", sync);
    sheetInputRef.current?.focus({ preventScroll: true });
    return () => {
      b.position = prev.position;
      b.top = prev.top;
      b.width = prev.width;
      window.scrollTo({ top: scrollY, behavior: "instant" });
      v?.removeEventListener("resize", sync);
      v?.removeEventListener("scroll", sync);
    };
  }, [modalOpen]);

  // Step aside while the full Ask section is mostly on screen.
  useEffect(() => {
    const el = document.getElementById("ask");
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) =>
        setSectionVisible(
          e.isIntersecting &&
            (e.intersectionRatio > 0.25 ||
              e.intersectionRect.height > window.innerHeight * 0.45),
        ),
      { threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [mounted]);

  // On the home page, wait until the hero buttons have scrolled off the top.
  useEffect(() => {
    const el = document.getElementById("hero-actions");
    if (!el) return;
    // The huge bottom margin counts "still below the fold" as visible, so a jump straight past it also fires.
    const io = new IntersectionObserver(
      ([e]) => setHeroAhead(e.isIntersecting),
      { rootMargin: "0px 0px 1000000px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [mounted]);

  // Rotating placeholder while idle.
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(
      () => setPh((i) => (i + 1) % PLACEHOLDERS.length),
      4200,
    );
    return () => clearInterval(t);
  }, [reduce]);

  // Esc or a click elsewhere collapses the panel; "/" jumps to the bar from anywhere.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
      const t = e.target as HTMLElement | null;
      const typing =
        t &&
        (t.tagName === "INPUT" ||
          t.tagName === "TEXTAREA" ||
          t.isContentEditable);
      if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        if (sectionVisible) {
          document.getElementById("ask-input")?.focus();
          return;
        }
        setOpen(true);
        // The bar may be hidden while the hero is on screen: focus it once it has rendered.
        requestAnimationFrame(() =>
          requestAnimationFrame(() => inputRef.current?.focus()),
        );
      }
    }
    function onPointer(e: PointerEvent) {
      if (window.matchMedia("(max-width: 639px)").matches) return;
      if (rootRef.current && !rootRef.current.contains(e.target as Node))
        setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [setOpen, sectionVisible]);

  // Scroll the panel's own list to the newest message (never the page).
  useEffect(() => {
    const el = listRef.current;
    if (open && el)
      el.scrollTo({
        top: el.scrollHeight,
        behavior: reduce ? "auto" : "smooth",
      });
  }, [open, messages.length, loading, reduce]);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const q = input;
    if (!q.trim() || loading) return;
    setInput("");
    setOpen(true);
    void ask(q);
  }

  if (!mounted) return null;
  const conversation = (
    <div
      ref={listRef}
      className={`space-y-2 overflow-y-auto overscroll-contain p-3 ${modalOpen ? "flex-1" : ""}`}
      aria-live="polite"
    >
      {messages.length === 0 ? (
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => void ask(s)}
              disabled={loading}
              className="border border-[var(--color-ink)] px-2.5 py-1.5 text-left text-xs font-bold transition hover:bg-[var(--color-ink)] hover:text-[var(--color-paper)] disabled:opacity-50 dark:border-[#3a3a3a] dark:text-[#ececec] dark:hover:bg-[#ececec] dark:hover:text-[var(--color-ink)]"
            >
              {s}
            </button>
          ))}
        </div>
      ) : (
        messages.map((m, i) => (
          <div
            key={i}
            className={`whitespace-pre-wrap border-l-4 px-3 py-1.5 text-sm leading-relaxed ${
              m.role === "user"
                ? "border-[var(--color-hot)] font-bold"
                : "border-[var(--color-ink)] text-[var(--color-ink-soft)] dark:border-[#3a3a3a] dark:text-[#c9c9c9]"
            }`}
          >
            {m.content}
          </div>
        ))
      )}
      {loading && (
        <p className="px-3 font-mono text-xs text-[var(--color-ink-soft)] dark:text-[#8a8a8a]">
          Thinking…
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="px-1 text-sm font-bold text-[var(--color-hot)]"
        >
          {error}
        </p>
      )}
    </div>
  );
  const spring = reduce
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 380, damping: 34 };

  return (
    <>
      <AnimatePresence>
        {!sectionVisible && (open || !heroAhead) && (
          <motion.div
            ref={rootRef}
            initial={reduce ? false : { y: 90, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { y: 90, opacity: 0 }}
            transition={spring}
            className="pointer-events-none fixed inset-x-0 bottom-0 z-40 bg-gradient-to-t from-[var(--color-paper)] via-[var(--color-paper)]/80 to-transparent pt-10 dark:from-[var(--color-paper-dark)] dark:via-[var(--color-paper-dark)]/80"
            role="region"
            aria-label="Ask the agent"
          >
            <div className="pointer-events-auto mx-auto w-full max-w-2xl px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <AnimatePresence>
                {open && !isMobile && (
                  <motion.div
                    key="panel"
                    initial={
                      reduce ? false : { opacity: 0, y: 12, scale: 0.98 }
                    }
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={
                      reduce
                        ? { opacity: 0 }
                        : { opacity: 0, y: 12, scale: 0.98 }
                    }
                    transition={spring}
                    className="mb-2 flex max-h-[min(55dvh,26rem)] origin-bottom flex-col overflow-hidden border-2 border-[var(--color-ink)] bg-[var(--color-paper)] shadow-[4px_4px_0_var(--color-ink)] dark:border-[#3a3a3a] dark:bg-[#1a1a1a] dark:shadow-[4px_4px_0_#000]"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-dashed border-[var(--color-ink)]/40 px-3 py-1.5 dark:border-[#3a3a3a]">
                      <p className="font-mono text-[10px] uppercase tracking-wide text-[var(--color-ink-soft)] dark:text-[#8a8a8a]">
                        AI · answers from a written brief · can be wrong
                      </p>
                      <div className="flex shrink-0 items-center gap-3">
                        {messages.length > 0 && (
                          <button
                            type="button"
                            onClick={clear}
                            className="font-mono text-[10px] font-bold uppercase tracking-wide underline underline-offset-2 hover:text-[var(--color-hot)] dark:text-[#ececec]"
                          >
                            Clear
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setOpen(false)}
                          aria-label="Collapse conversation"
                          className="text-base leading-none hover:text-[var(--color-hot)] dark:text-[#ececec]"
                        >
                          ×
                        </button>
                      </div>
                    </div>

                    {conversation}
                  </motion.div>
                )}
              </AnimatePresence>

              {isMobile && (
                <button
                  type="button"
                  onClick={() => setOpen(true)}
                  aria-label="Open chat with the agent"
                  className="flex w-full items-stretch border-2 border-[var(--color-ink)] bg-[var(--color-paper)] text-left shadow-[4px_4px_0_var(--color-hot)] dark:border-[#ececec] dark:bg-[#1a1a1a]"
                >
                  <span
                    aria-hidden
                    className="flex shrink-0 items-center gap-1.5 bg-[var(--color-ink)] px-2.5 font-display text-[11px] tracking-wide text-[var(--color-paper)] dark:bg-[#ececec] dark:text-[var(--color-ink)]"
                  >
                    <span className="h-2 w-2 bg-[var(--color-hot)]" />
                    ASK
                  </span>
                  <span className="min-w-0 flex-1 truncate px-3 py-3 text-sm text-[var(--color-ink-soft)]/80 dark:text-[#8a8a8a]">
                    {messages.length > 0
                      ? "Continue the conversation"
                      : PLACEHOLDERS[ph]}
                  </span>
                  {messages.length > 0 && (
                    <span className="flex shrink-0 items-center border-l border-[var(--color-ink)]/30 px-3 font-mono text-xs font-bold dark:border-[#3a3a3a] dark:text-[#ececec]">
                      ▴ {Math.ceil(messages.length / 2)}
                    </span>
                  )}
                  <span
                    aria-hidden
                    className="flex shrink-0 items-center bg-[var(--color-hot)] px-4 text-lg font-bold text-[var(--color-paper)]"
                  >
                    →
                  </span>
                </button>
              )}
              <form
                onSubmit={onSubmit}
                className={`${isMobile ? "hidden" : "flex"} items-stretch border-2 border-[var(--color-ink)] bg-[var(--color-paper)] shadow-[4px_4px_0_var(--color-hot)] dark:border-[#ececec] dark:bg-[#1a1a1a]`}
              >
                <span
                  aria-hidden
                  className="flex shrink-0 items-center gap-1.5 bg-[var(--color-ink)] px-2.5 font-display text-[11px] tracking-wide text-[var(--color-paper)] dark:bg-[#ececec] dark:text-[var(--color-ink)]"
                >
                  <span className="h-2 w-2 bg-[var(--color-hot)]" />
                  ASK
                </span>
                <label className="sr-only" htmlFor="dock-input">
                  Ask the agent about Michael&apos;s work
                </label>
                <input
                  id="dock-input"
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value.slice(0, MAX_CHARS))}
                  onFocus={() => setOpen(true)}
                  placeholder={PLACEHOLDERS[ph]}
                  autoComplete="off"
                  enterKeyHint="send"
                  className="min-w-0 flex-1 bg-transparent px-3 py-3 text-base outline-none placeholder:text-sm placeholder:text-[var(--color-ink-soft)]/70 dark:text-[#ececec] dark:placeholder:text-[#8a8a8a]"
                />
                <kbd
                  className="hidden items-center px-2 font-mono text-[10px] text-[var(--color-ink-soft)] sm:flex dark:text-[#8a8a8a]"
                  aria-hidden
                >
                  /
                </kbd>
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setOpen(!open)}
                    aria-expanded={open}
                    aria-label={
                      open ? "Collapse conversation" : "Show conversation"
                    }
                    className="shrink-0 border-l border-[var(--color-ink)]/30 px-3 font-mono text-xs font-bold hover:text-[var(--color-hot)] dark:border-[#3a3a3a] dark:text-[#ececec]"
                  >
                    {open ? "▾" : `▴ ${Math.ceil(messages.length / 2)}`}
                  </button>
                )}
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Send"
                  className="shrink-0 bg-[var(--color-hot)] px-4 text-lg font-bold text-[var(--color-paper)] transition hover:brightness-110 disabled:opacity-40"
                >
                  →
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {modalOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Chat with the agent"
            className="fixed inset-0 z-50 overflow-hidden bg-[var(--color-paper)] text-[var(--color-ink)] dark:bg-[#141414] dark:text-[#ececec]"
          >
            <div
              className="absolute left-0 flex w-full flex-col"
              style={{ top: vv?.top ?? 0, height: vv?.h ?? "100dvh" }}
            >
              <div className="flex items-center justify-between gap-2 border-b-2 border-[var(--color-ink)] px-3 py-2 dark:border-[#3a3a3a]">
                <div className="min-w-0">
                  <p className="font-display text-sm tracking-wide">
                    ASK THE AGENT
                  </p>
                  <p className="truncate font-mono text-[10px] uppercase tracking-wide text-[var(--color-ink-soft)] dark:text-[#8a8a8a]">
                    AI · answers from a written brief · can be wrong
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-4">
                  {messages.length > 0 && (
                    <button
                      type="button"
                      onClick={clear}
                      className="font-mono text-[11px] font-bold uppercase underline underline-offset-2"
                    >
                      Clear
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close chat"
                    className="flex h-9 w-9 items-center justify-center border-2 border-[var(--color-ink)] text-xl leading-none dark:border-[#ececec]"
                  >
                    ×
                  </button>
                </div>
              </div>
              {conversation}
              <form
                onSubmit={onSubmit}
                className="flex items-stretch border-t-2 border-[var(--color-ink)] bg-[var(--color-paper)] pb-[env(safe-area-inset-bottom)] dark:border-[#3a3a3a] dark:bg-[#1a1a1a]"
              >
                <label className="sr-only" htmlFor="sheet-input">
                  Ask the agent about Michael&apos;s work
                </label>
                <input
                  id="sheet-input"
                  ref={sheetInputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value.slice(0, MAX_CHARS))}
                  placeholder="Ask anything. Dodgers welcome"
                  autoComplete="off"
                  enterKeyHint="send"
                  className="min-w-0 flex-1 bg-transparent px-3 py-3.5 text-base outline-none placeholder:text-[var(--color-ink-soft)]/70 dark:placeholder:text-[#8a8a8a]"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Send"
                  className="shrink-0 bg-[var(--color-hot)] px-5 text-xl font-bold text-[var(--color-paper)] disabled:opacity-40"
                >
                  →
                </button>
              </form>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
