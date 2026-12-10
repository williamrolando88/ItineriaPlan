import { Star } from "lucide-react";
import { COPY, type Locale } from "../../i18n/translations";

export function ReviewsCarousel({ locale = "en" }: { locale?: Locale }) {
  const t = COPY[locale].reviews;
  return (
    <section
      id="stories"
      aria-labelledby="reviews-heading"
      className="border-t border-border-strong bg-surface px-6 py-24 text-ink md:px-8 lg:px-10"
    >
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-ink/40" aria-hidden="true" />
          <span className="text-[10px] font-bold tracking-[0.18em] text-brand">
            {t.eyebrow}
          </span>
        </div>
        <h2
          id="reviews-heading"
          className="mt-3 text-balance text-3xl font-black leading-[1.06] tracking-[-0.025em] sm:text-4xl"
        >
          {t.heading}
        </h2>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ink-secondary">
          {t.subtitle}
        </p>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {t.items.map((item) => (
            <figure
              key={item.author}
              className="flex flex-col justify-between rounded-2xl border border-border-strong bg-card p-6"
            >
              <div>
                <div
                  className="mb-4 flex items-center gap-1"
                  aria-label={t.ratingAria}
                >
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className="size-3.5 fill-star text-star"
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <blockquote className="text-sm leading-relaxed text-ink-secondary">
                  “{item.quote}”
                </blockquote>
              </div>
              <figcaption className="mt-6 border-t border-border pt-4 text-xs">
                <span className="block font-bold text-ink">{item.author}</span>
                <span className="text-ink-muted">{item.trip}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

export default ReviewsCarousel;
