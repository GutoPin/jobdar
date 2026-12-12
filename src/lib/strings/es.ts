import { RATES_DATE } from "../../match/rates";
import type { Remote, Salary, Status } from "../model";

const RATES_DAY = new Date(RATES_DATE).toLocaleDateString("es", {
  dateStyle: "long",
  timeZone: "UTC",
});

const PLACES: Record<string, string> = {
  US: "EE. UU.",
  UK: "Reino Unido",
  EU: "UE",
  EEA: "EEE",
  Americas: "América",
  "North America": "Norteamérica",
  "South America": "Sudamérica",
  Europe: "Europa",
  Africa: "África",
  "Middle East": "Medio Oriente",
  Worldwide: "Todo el mundo",
  Canada: "Canadá",
  Mexico: "México",
  Brazil: "Brasil",
  Peru: "Perú",
  Panama: "Panamá",
  "Dominican Republic": "República Dominicana",
  Germany: "Alemania",
  France: "Francia",
  Spain: "España",
  Netherlands: "Países Bajos",
  Belgium: "Bélgica",
  Ireland: "Irlanda",
  Poland: "Polonia",
  Sweden: "Suecia",
  Norway: "Noruega",
  Denmark: "Dinamarca",
  Finland: "Finlandia",
  Switzerland: "Suiza",
  Italy: "Italia",
  Greece: "Grecia",
  "Czech Republic": "República Checa",
  Romania: "Rumania",
  Ukraine: "Ucrania",
  Turkey: "Turquía",
  Pakistan: "Pakistán",
  Philippines: "Filipinas",
  Singapore: "Singapur",
  Japan: "Japón",
  "New Zealand": "Nueva Zelanda",
  "South Africa": "Sudáfrica",
};

export const es = {
  lang: "es",
  titles: {
    board: "Jobdar: ofertas guardadas",
    profile: "Jobdar: tu perfil",
  },
  remote: {
    remote: "Remoto",
    hybrid: "Híbrido",
    onsite: "Presencial",
    unknown: "",
  } satisfies Record<Remote, string>,
  place: (name: string) => PLACES[name] ?? name,
  only: (places: string) => `Solo ${places}`,
  visa: "Visa",
  noVisa: "Sin visa",
  labelName: "Resumen de la oferta, por Jobdar",

  thread: {
    name: "Filtro de Jobdar",
    show: "Mostrar",
    showing: {
      all: "Todas",
      possible: "Las que no me descartan",
      accepts: (country: string) => `Las que aceptan ${country}`,
      good: "Puntuación de 70 o más",
    },
    noProfile: "Completa tu perfil desde el ícono de Jobdar para usarlo",
    search: "Contiene",
    fresh: (count: number) => `Solo nuevas (${count})`,
    dismissed: (count: number) => `Ver descartadas (${count})`,
    count: (shown: number, total: number) => `${shown} de ${total} ofertas`,
    isNew: "Nueva",
    dismiss: "Descartar",
    restore: "Recuperar",
  },

  noPost:
    "Esta página no parece una oferta. Abre una y pulsa el ícono de Jobdar otra vez. LinkedIn no se puede leer: sus reglas lo prohíben.",
  noTitle: "Oferta sin título",
  notStated: "No lo dice",
  yes: "Sí",
  no: "No",
  fields: {
    remote: "Modalidad",
    locations: "Ubicación",
    timezone: "Zona horaria",
    acceptsLatam: "Acepta LATAM",
    salary: "Salario",
    visa: "Patrocinio de visa",
    stack: "Stack",
  },
  period: {
    year: "al año",
    month: "al mes",
    hour: "por hora",
  } satisfies Record<Salary["period"], string>,

  score: "Compatibilidad",
  outOf: "de 100",
  scoreOf: (score: number) => `${score} de 100`,
  reason: {
    stack: (matched: number, of: number) => `${matched}/${of} de tu stack`,
    stackHint: (matched: number, of: number) =>
      `La oferta nombra ${of} tecnologías; ${matched} están en tu perfil.`,
    noStack: "no nombra tecnologías",
    remote: {
      remote: "remoto",
      hybrid: "híbrido",
      onsite: "presencial",
      unknown: "no dice si es remoto",
    } satisfies Record<Remote, string>,
    accepts: (place: string) => `acepta ${place}`,
    rejects: (place: string) => `no acepta ${place}`,
    latam: "LATAM",
    noPlace: "no dice desde dónde contratan",
    sponsors: "patrocina la visa",
    pays: "paga tu mínimo",
    paysLess: "paga menos de tu mínimo",
    paysClose: "paga cerca de tu mínimo",
    otherSalary: "el salario no se puede comparar",
    convertedHint: `Convertido con el tipo de cambio del ${RATES_DAY}. Es aproximado.`,
    hours: (hours: number) =>
      hours === 0
        ? "tu zona horaria"
        : `a ${hours.toLocaleString("es")} h de tu zona`,
    noSalary: "no dice salario",
  },
  noProfile: "Completa tu perfil para ver qué tan bien encaja cada oferta",
  editProfile: "Editar mi perfil",

  profile: {
    title: "Tu perfil",
    intro:
      "Jobdar compara cada oferta con estos datos y le pone una puntuación de 0 a 100. Se guardan solo en este navegador.",
    stack: "Tu stack",
    stackHint:
      "Tecnologías separadas por comas. Por ejemplo: TypeScript, React, Postgres.",
    known: (names: string) => `Reconocidas: ${names}`,
    unknown: (names: string) =>
      `No están en el diccionario y no se guardan: ${names}`,
    country: "País desde el que trabajas",
    chooseCountry: "Elige un país",
    remoteOnly: "Solo me interesa el trabajo remoto",
    relocate: "Me mudaría por un trabajo que patrocine la visa",
    timezone: "Zona horaria",
    timezoneHint:
      "Cuenta en las ofertas que piden un horario. Hasta 4 horas de diferencia encaja.",
    salary: "Salario mínimo (opcional)",
    salaryHint: `Otras monedas se convierten con el tipo de cambio del ${RATES_DAY}. ARS, CLP, COP y PEN solo se comparan consigo mismas.`,
    amount: "Monto",
    currency: "Moneda",
    period: "Período",
    save: "Guardar perfil",
    saved:
      "Perfil guardado. Recarga las ofertas abiertas para ver su puntuación.",
    failed: "No se pudo guardar el perfil. Inténtalo de nuevo.",
    badZone:
      "El navegador no conoce esa zona horaria. Elige una de la lista, por ejemplo America/Lima.",
    loadFailed: "No se pudo leer el perfil. Recarga la página.",
  },

  ai: {
    tag: "(IA)",
    mark: "Completado con IA",
    fill: "Completar con IA",
    busy: "Consultando…",
    nothing: "La IA no encontró más datos",
    failed: {
      off: "La IA está desactivada",
      auth: "La API key no es válida. Reintentar",
      rate: "Límite de la API alcanzado. Reintentar",
      network: "No se pudo conectar con la API. Reintentar",
      api: "La API devolvió un error. Reintentar",
    },
    title: "IA opcional",
    intro:
      "Desactivada por defecto. Si la activas, las ofertas a las que les falta el salario, la modalidad o la ubicación muestran un botón «Completar con IA».",
    sends:
      "Al pulsarlo, el texto de esa oferta se envía a la API de Claude (Anthropic) con tu clave. No se envían tu perfil, tus ofertas guardadas ni ninguna otra página. Anthropic cobra cada consulta a tu cuenta.",
    enable: "Usar IA para completar lo que falte",
    key: "API key de Anthropic",
    keyHint:
      "Se guarda solo en este navegador y no se incluye en las exportaciones.",
    save: "Guardar ajustes de IA",
    saved: "Ajustes guardados. Recarga las ofertas abiertas.",
    saveFailed: "No se pudieron guardar los ajustes. Inténtalo de nuevo.",
    refused:
      "No se guardó: el navegador necesita tu permiso para enviar datos.",
  },

  save: "Guardar",
  saved: "Guardada",
  saveFailed: "No se guardó. Reintentar",
  openBoard: "Abrir el tablero",
  openProfile: "Perfil",

  board: "Ofertas guardadas",
  status: {
    saved: "Guardada",
    applied: "Postulé",
    interview: "Entrevista",
    offer: "Oferta",
    rejected: "Rechazado",
  } satisfies Record<Status, string>,
  search: "Buscar",
  searchHint: "Empresa, puesto, nota o tecnología",
  tech: "Tecnología",
  anyTech: "Cualquiera",
  mode: "Modalidad",
  anyMode: "Cualquiera",
  withSalary: "Solo con salario",
  exportCsv: "Exportar CSV",
  exportJson: "Exportar JSON",
  importJson: "Importar JSON",
  imported: (count: number) =>
    count === 1 ? "1 oferta importada" : `${count} ofertas importadas`,
  importFailed: "Ese archivo no es un respaldo de Jobdar. No se cambió nada.",
  followUp: (count: number) => `Toca dar seguimiento (${count})`,
  waiting: (days: number) =>
    days === 0
      ? "Desde hoy"
      : `Desde hace ${days} ${days === 1 ? "día" : "días"}`,
  stale: (days: number) => `Sin novedades hace ${days} días`,
  order: "Ordenar",
  orders: {
    recent: "Más recientes",
    score: "Mejor puntuación",
    waiting: "Más tiempo sin novedades",
  },
  moveTo: "Estado",
  remove: (name: string) => `Quitar ${name}`,
  removeShort: "Quitar",
  confirmRemove: (name: string) =>
    `¿Quitar ${name} del tablero? Sus notas también se borran.`,
  notes: "Notas",
  emptyBoard:
    "Todavía no hay ofertas guardadas. Abre una oferta en cualquier web y pulsa el ícono de Jobdar, o entra a un hilo «Who is hiring?» de Hacker News.",
  emptyColumn: "Arrastra una oferta aquí",
  noMatch: "Ninguna oferta guardada coincide con estos filtros.",
  loadFailed: "No se pudieron leer las ofertas guardadas. Recarga la página.",
};
