import type { Locale } from "../i18n/translations";

export interface SlideItem {
  id: number;
  slug: string;
  tag: string;
  title: string;
  description: string;
  ctaText: string;
  duration: string;
  styleLabel: string;
  rating: string;
  bgImage: string;
  cardImage: string;
}

export interface NavLink {
  label: string;
  href: string;
}

interface DestinationCopy {
  tag: string;
  title: string;
  description: string;
  ctaText: string;
  duration: string;
  styleLabel: string;
}

interface DestinationEntry {
  id: number;
  slug: string;
  rating: string;
  media: {
    bgImage: string;
    cardImage: string;
  };
  copy: Record<Locale, DestinationCopy>;
}

export const DESTINATIONS: DestinationEntry[] = [
  {
    id: 1,
    slug: "kyoto",
    rating: "4.7",
    media: {
      bgImage:
        "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1920&q=80",
      cardImage:
        "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=600&q=80",
    },
    copy: {
      en: {
        tag: "JAPAN",
        title: "KYOTO TEMPLES",
        description:
          "Lantern-lit wooden alleys, centuries-old zen gardens, and seasonal cherry blossoms woven into Japan's cultural heartland.",
        ctaText: "QUOTE THIS TRIP",
        duration: "9–14 days · Custom",
        styleLabel: "Tradition & Gastronomy",
      },
      es: {
        tag: "JAPÓN",
        title: "TEMPLOS DE KIOTO",
        description:
          "Callejones iluminados con linternas, jardines zen centenarios y cerezos en flor en el corazón cultural de Japón.",
        ctaText: "COTIZAR ESTE VIAJE",
        duration: "9–14 días · A medida",
        styleLabel: "Tradición y Gastronomía",
      },
    },
  },
  {
    id: 2,
    slug: "tokyo",
    rating: "4.9",
    media: {
      bgImage:
        "https://images.unsplash.com/photo-1513407030348-c983a97b98d8?auto=format&fit=crop&w=1920&q=80",
      cardImage:
        "https://images.unsplash.com/photo-1513407030348-c983a97b98d8?auto=format&fit=crop&w=600&q=80",
    },
    copy: {
      en: {
        tag: "JAPAN",
        title: "TOKYO METROPOLIS",
        description:
          "Neon-lit alleyways, Michelin-starred dining, quiet neighborhood shrines, and avant-garde design tailored to your pace.",
        ctaText: "QUOTE THIS TRIP",
        duration: "5–9 days · Custom",
        styleLabel: "Urban & Culinary",
      },
      es: {
        tag: "JAPÓN",
        title: "TOKIO METRÓPOLI",
        description:
          "Callejones de neón, alta gastronomía, santuarios escondidos y diseño contemporáneo adaptados a tu ritmo.",
        ctaText: "COTIZAR ESTE VIAJE",
        duration: "5–9 días · A medida",
        styleLabel: "Urbano y Culinario",
      },
    },
  },
  {
    id: 3,
    slug: "seoul",
    rating: "4.8",
    media: {
      bgImage:
        "https://images.unsplash.com/photo-1546874177-9e664107314e?auto=format&fit=crop&w=1920&q=80",
      cardImage:
        "https://images.unsplash.com/photo-1546874177-9e664107314e?auto=format&fit=crop&w=600&q=80",
    },
    copy: {
      en: {
        tag: "SOUTH KOREA",
        title: "SEOUL PALACES",
        description:
          "Joseon royal courtyards, hanok tea houses, bustling night markets, and modern skyline districts in vibrant harmony.",
        ctaText: "QUOTE THIS TRIP",
        duration: "6–10 days · Custom",
        styleLabel: "Heritage & Modernity",
      },
      es: {
        tag: "COREA DEL SUR",
        title: "PALACIOS DE SEÚL",
        description:
          "Palacios reales Joseon, casas de té hanok, mercados nocturnos y distritos modernos en perfecta sintonía.",
        ctaText: "COTIZAR ESTE VIAJE",
        duration: "6–10 días · A medida",
        styleLabel: "Historia y Vanguardia",
      },
    },
  },
  {
    id: 4,
    slug: "busan",
    rating: "4.8",
    media: {
      bgImage:
        "https://images.unsplash.com/photo-1583833008338-31a6657917ab?auto=format&fit=crop&w=1920&q=80",
      cardImage:
        "https://images.unsplash.com/photo-1583833008338-31a6657917ab?auto=format&fit=crop&w=600&q=80",
    },
    copy: {
      en: {
        tag: "SOUTH KOREA",
        title: "BUSAN COAST",
        description:
          "Cliffside temples overlooking the East Sea, pastel hillside villages, fresh seafood markets, and golden coastal promenades.",
        ctaText: "QUOTE THIS TRIP",
        duration: "4–6 days · Custom",
        styleLabel: "Coastal & Culture",
      },
      es: {
        tag: "COREA DEL SUR",
        title: "COSTA DE BUSAN",
        description:
          "Templos sobre el mar del Este, aldeas coloridas en la ladera, mercados portuarios y paseos costeros.",
        ctaText: "COTIZAR ESTE VIAJE",
        duration: "4–6 días · A medida",
        styleLabel: "Costa y Cultura",
      },
    },
  },
  {
    id: 5,
    slug: "bali",
    rating: "4.9",
    media: {
      bgImage:
        "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1920&q=80",
      cardImage:
        "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=600&q=80",
    },
    copy: {
      en: {
        tag: "INDONESIA",
        title: "BALI ARCHIPELAGO",
        description:
          "Emerald rice terraces, sacred cliffside temples, and tranquil volcanic shores curated for travelers seeking culture, surf, and quiet luxury.",
        ctaText: "QUOTE THIS TRIP",
        duration: "8–12 days · Custom",
        styleLabel: "Culture & Quiet Luxury",
      },
      es: {
        tag: "INDONESIA",
        title: "ARCHIPIÉLAGO DE BALI",
        description:
          "Terrazas de arroz esmeralda, templos sagrados sobre acantilados y costas volcánicas curadas para quienes buscan cultura, surf y lujo silencioso.",
        ctaText: "COTIZAR ESTE VIAJE",
        duration: "8–12 días · A medida",
        styleLabel: "Cultura y Lujo Silencioso",
      },
    },
  },
  {
    id: 6,
    slug: "hokkaido",
    rating: "4.9",
    media: {
      bgImage:
        "https://images.unsplash.com/photo-1738394620508-55f7b4f79a09?auto=format&fit=crop&w=1920&q=80",
      cardImage:
        "https://images.unsplash.com/photo-1738394620508-55f7b4f79a09?auto=format&fit=crop&w=600&q=80",
    },
    copy: {
      en: {
        tag: "JAPAN",
        title: "HOKKAIDO WILDERNESS",
        description:
          "Powder-snow peaks, volcanic hot springs, flower valleys in summer, and northern seafood crafted into an unhurried escape.",
        ctaText: "QUOTE THIS TRIP",
        duration: "6–10 days · Custom",
        styleLabel: "Nature & Onsen",
      },
      es: {
        tag: "JAPÓN",
        title: "HOKKAIDO NATURAL",
        description:
          "Montañas nevadas, aguas termales volcánicas, valles floridos en verano y gastronomía del norte a tu ritmo.",
        ctaText: "COTIZAR ESTE VIAJE",
        duration: "6–10 días · A medida",
        styleLabel: "Naturaleza y Onsen",
      },
    },
  },
];

export function getSlides(locale: Locale = "en"): SlideItem[] {
  return DESTINATIONS.map(({ id, slug, rating, media, copy }) => ({
    id,
    slug,
    rating,
    ...media,
    ...copy[locale],
  }));
}

export const DEFAULT_SLIDES: SlideItem[] = getSlides("en");

export const NAV_LINKS: NavLink[] = [
  { label: "Destinations", href: "#destinations" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Stories", href: "#stories" },
  { label: "Contact", href: "#contact" },
];
