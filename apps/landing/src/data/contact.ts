import type { Locale } from "../i18n/translations";

export interface ContactChannel {
  id: "email" | "whatsapp" | "video";
  label: string;
  value: string;
  href?: string;
  note: string;
}

export const CONTACT_INFO = {
  email: "hello@itineriaplan.com",
  whatsapp: "+593 96 322 1335",
  whatsappHref: "https://wa.me/593963221335",
} as const;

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
      id: "video",
      label: "Video call",
      value: "20-min consultation",
      note: "By appointment",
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
      id: "video",
      label: "Videollamada",
      value: "Sesión de 20 min",
      note: "Con cita previa",
    },
  ],
};

export function getContactChannels(locale: Locale = "en"): ContactChannel[] {
  return CHANNEL_COPY[locale];
}
