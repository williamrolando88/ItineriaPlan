import type { Locale } from "../i18n/translations";

export interface ContactChannel {
  id: "email" | "whatsapp" | "social";
  label: string;
  value: string;
  href?: string;
  note: string;
}

export interface SocialLink {
  label: string;
  handle: string;
  href: string;
}

export const CONTACT_INFO = {
  email: "hello@itineriaplan.com",
  whatsapp: "+593 96 322 1335",
  whatsappHref: "https://wa.me/593963221335",
} as const;

export const SOCIAL_LINKS: SocialLink[] = [
  { label: "Instagram", handle: "@itineriaplan", href: "https://instagram.com" },
  { label: "Facebook", handle: "ItineriaPlan", href: "https://facebook.com" },
  { label: "X", handle: "@itineriaplan", href: "https://x.com" },
];

const CHANNEL_COPY: Record<Locale, ContactChannel[]> = {
  en: [
    {
      id: "email",
      label: "Email",
      value: CONTACT_INFO.email,
      href: `mailto:${CONTACT_INFO.email}`,
      note: "Replies within 24h",
    },
    {
      id: "whatsapp",
      label: "WhatsApp",
      value: CONTACT_INFO.whatsapp,
      href: CONTACT_INFO.whatsappHref,
      note: "Mon–Sat · 9:00–19:00",
    },
    {
      id: "social",
      label: "Social",
      value: "Follow our routes",
      note: "Dispatches & new stays",
    },
  ],
  es: [
    {
      id: "email",
      label: "Correo",
      value: CONTACT_INFO.email,
      href: `mailto:${CONTACT_INFO.email}`,
      note: "Respuesta en menos de 24h",
    },
    {
      id: "whatsapp",
      label: "WhatsApp",
      value: CONTACT_INFO.whatsapp,
      href: CONTACT_INFO.whatsappHref,
      note: "Lun–Sáb · 9:00–19:00",
    },
    {
      id: "social",
      label: "Redes sociales",
      value: "Sigue nuestras rutas",
      note: "Guías y nuevos destinos",
    },
  ],
};

export function getContactChannels(locale: Locale = "en"): ContactChannel[] {
  return CHANNEL_COPY[locale];
}
