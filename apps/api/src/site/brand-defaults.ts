import type { SiteBrand } from "./brand-content.js";

/**
 * Content a site shows until it saves its own version, for the sections whose shared
 * text would name the other site. Only the keys that must differ are listed.
 */
export const brandDefaults: Record<SiteBrand, Record<string, unknown>> = {
  laprida: {
    hero: {
      title: "Aprendé un oficio. Empezá algo *propio*.",
      lead: "Formación práctica, horarios flexibles y herramientas para salir a trabajar.",
      cta: "Explorar cursos",
      video: "/hero-inicio.mp4",
      poster: "/hero-inicio-poster.webp",
      notes: [
        "Inscripciones abiertas",
        "Turnos mañana, tarde y noche",
        "Sede en San Juan Capital",
      ],
    },
    seo: {
      title: "Liceo Laprida | Cursos presenciales en San Juan",
      description:
        "Liceo Profesional Laprida. Cursos presenciales con salida laboral en San Juan Capital.",
    },
    brand: {
      name: "Liceo Laprida",
      short: "LL",
      tagline: "Te brindamos las herramientas y el conocimiento para hallar tu mejor trabajo.",
    },
    story: {
      title: "Un liceo para aprender un oficio.",
      lead: "En San Juan, el Liceo Profesional Laprida enseña oficios de forma presencial, en su sede de General Paz Este.",
      milestones: [
        {
          year: "1948",
          dateTime: "1948",
          title: "El origen de la sede",
          text: "Josefina Carta de Oro funda el proyecto del Liceo Profesional Laprida y abre camino a la enseñanza privada en San Juan.",
        },
        {
          year: "1968",
          dateTime: "1968",
          title: "La apertura",
          text: "El Liceo Profesional Laprida empieza a dictar capacitación laboral, informática y sistemas contables en la ciudad.",
        },
        {
          year: "Hoy",
          dateTime: null,
          title: "La tarea",
          text: "En la sede de General Paz Este se sigue enseñando el oficio en la práctica.",
        },
      ],
      purposeTitle: "Propósito",
      purpose:
        "Educar, para el Liceo Profesional Laprida, es hacerse cargo de que cada persona pueda usar lo que aprende. Cada curso existe para salir a trabajar o a emprender: hay programa, docente y acompañamiento, y se enseña la técnica que después hay que hacer.",
      visionTitle: "Visión",
      vision:
        "El Liceo Profesional Laprida permanece en el centro de San Juan, con turnos de mañana, tarde y noche, para empezar o retomar.",
      facade: "",
      facadeAlt: "Fachada del Liceo Profesional Laprida",
    },
  },
  cima: {
    hero: {
      title: "Aprendé un oficio. Empezá algo *propio*.",
      lead: "Formación práctica, horarios flexibles y herramientas para salir a trabajar.",
      cta: "Explorar cursos",
      video: "/hero-inicio.mp4",
      poster: "/hero-inicio-poster.webp",
      notes: [
        "Inscripciones abiertas",
        "Campus disponible las 24 h",
        "Clases en vivo por Zoom",
      ],
    },
    seo: {
      title: "Red Cima | Cursos híbridos y virtuales",
      description: "Red Cima. Formación práctica con salida laboral, en cursos híbridos y virtuales.",
    },
  },
};
