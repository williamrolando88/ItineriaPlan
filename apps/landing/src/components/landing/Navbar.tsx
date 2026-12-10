import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { BrandIcon } from "./BrandIcon";
import { NAV_LINKS, type NavLink } from "../../data/hero";
import { COPY, getHomeBase, getItineraryPath, type Locale } from "../../i18n/translations";

interface NavbarProps {
  links?: NavLink[];
  locale?: Locale;
  isSubpage?: boolean;
}

export function Navbar({ links = NAV_LINKS, locale = "en", isSubpage = false }: NavbarProps) {
  const t = COPY[locale].nav;
  const otherLocale: Locale = locale === "en" ? "es" : "en";
  const otherHref = isSubpage
    ? getItineraryPath(otherLocale)
    : getHomeBase(otherLocale);
  const homeHref = isSubpage ? getHomeBase(locale) : "#top";
  const itineraryHref = getItineraryPath(locale);
  const quoteHref = isSubpage ? `${getHomeBase(locale)}#quote` : "#quote";
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedNav, setSelectedNav] = useState<string | null>(null);
  const [isSolid, setIsSolid] = useState(isSubpage);
  const reduceMotion = useReducedMotion();
  const toggleBtnRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (isSubpage) {
      setIsSolid(true);
      return;
    }

    const updateScrollState = () => {
      const heroThreshold = Math.max(360, window.innerHeight * 0.72);
      setIsSolid(window.scrollY > heroThreshold);
    };

    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, [isSubpage]);

  useEffect(() => {
    if (!menuOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        toggleBtnRef.current?.focus();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        drawerRef.current?.contains(target) ||
        toggleBtnRef.current?.contains(target)
      ) {
        return;
      }
      setMenuOpen(false);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [menuOpen]);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-30 flex items-center justify-between px-6 transition-colors duration-300 md:px-8 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:px-10 ${
          isSolid
            ? "border-b border-border bg-surface py-4"
            : "bg-linear-to-b from-surface/85 to-transparent py-6"
        }`}
      >
        <a
          href={homeHref}
          onClick={(e) => {
            if (!isSubpage) {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
            }
          }}
          className="flex items-center gap-2.5 justify-self-start text-sm font-black tracking-[0.2em] text-ink"
          aria-label={t.homeAria}
        >
          <BrandIcon />
          ITINERIA
        </a>

        <nav
          className="hidden items-center gap-10 justify-self-center text-sm font-medium text-ink-secondary md:flex"
          aria-label={t.mainAria}
        >
          {links.map((link) => (
            <a key={link.href} className="transition hover:text-ink" href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3 justify-self-end">
          <a
            href={itineraryHref}
            className="hidden text-xs font-semibold text-ink-secondary transition hover:text-ink lg:inline-block"
          >
            {t.myItinerary}
          </a>
          <a
            href={quoteHref}
            className="hidden rounded-full bg-brand px-4 py-1.5 text-xs font-bold text-ink-inverse transition hover:bg-brand-hover md:inline-block"
          >
            {t.planTrip}
          </a>
          <a
            href={otherHref}
            aria-label={`Switch language to ${otherLocale.toUpperCase()}`}
            className="inline-flex items-center gap-1 rounded-full border border-border-strong bg-surface-elevated/80 px-3 py-1.5 text-[11px] font-bold tracking-wider transition hover:bg-surface-elevated"
          >
            <span className={locale === "en" ? "text-ink underline underline-offset-4" : "text-ink-muted"}>
              EN
            </span>
            <span className="text-ink-subtle" aria-hidden="true">/</span>
            <span className={locale === "es" ? "text-ink underline underline-offset-4" : "text-ink-muted"}>
              ES
            </span>
          </a>

          <button
            ref={toggleBtnRef}
            type="button"
            aria-label={menuOpen ? t.closeMenu : t.openMenu}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="grid size-10 place-items-center rounded-full border border-border-strong bg-surface-elevated/80 text-ink transition hover:bg-surface-elevated md:hidden"
          >
            {menuOpen ? (
              <X className="size-5" aria-hidden="true" />
            ) : (
              <Menu className="size-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            ref={drawerRef}
            id="mobile-nav-drawer"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
            transition={{ duration: reduceMotion ? 0.1 : 0.2 }}
            className="fixed right-6 top-20 z-30 flex w-max flex-col items-end gap-1 rounded-2xl border border-border-strong bg-card/95 p-3 text-right shadow-lg backdrop-blur-xl md:hidden"
            aria-label={t.mobileAria}
          >
            {links.map((link) => {
              const isSelected = selectedNav === link.href;
              return (
                <motion.a
                  key={link.href}
                  href={link.href}
                  whileTap={reduceMotion ? undefined : { scale: 0.96 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => {
                    setSelectedNav(link.href);
                    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
                    closeTimerRef.current = setTimeout(() => {
                      setMenuOpen(false);
                      setSelectedNav(null);
                    }, 200);
                  }}
                  className={`block w-full rounded-lg px-4 py-2 text-sm font-medium transition-colors duration-200 ${
                    isSelected
                      ? "bg-surface-elevated text-ink"
                      : "text-ink-secondary hover:bg-surface-elevated/60 hover:text-ink"
                  }`}
                >
                  {link.label}
                </motion.a>
              );
            })}
            <a
              href={itineraryHref}
              onClick={() => setMenuOpen(false)}
              className="block w-full rounded-lg px-4 py-2 text-sm font-medium text-ink-secondary transition hover:bg-surface-elevated/60 hover:text-ink"
            >
              {t.myItinerary}
            </a>
            <a
              href={quoteHref}
              onClick={() => setMenuOpen(false)}
              className="mt-1 block w-full rounded-lg bg-brand px-4 py-2 text-center text-sm font-bold text-ink-inverse transition hover:bg-brand-hover"
            >
              {t.planTrip}
            </a>
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  );
}
