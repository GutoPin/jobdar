import type { Remote, Salary, Status } from "./model";

/** Every text the interface shows. */
export const t = {
  remote: {
    remote: "Remoto",
    hybrid: "Híbrido",
    onsite: "Presencial",
    unknown: "",
  } satisfies Record<Remote, string>,
  only: (places: string) => `Solo ${places}`,
  visa: "Visa",
  noVisa: "Sin visa",
  labelName: "Resumen de la oferta, por Jobdar",

  noPost:
    "Abre una oferta en Greenhouse, Lever o Ashby, o un hilo «Who is hiring?» de Hacker News.",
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
    pays: "paga tu mínimo",
    paysLess: "paga menos de tu mínimo",
    otherSalary: "salario en otra moneda o sin tope",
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
    timezone: "Zona horaria",
    timezoneHint: "Se guarda con tu perfil. La puntuación todavía no la usa.",
    salary: "Salario mínimo (opcional)",
    salaryHint: "Solo se compara con ofertas que pagan en la misma moneda.",
    amount: "Monto",
    currency: "Moneda",
    period: "Período",
    save: "Guardar perfil",
    saved:
      "Perfil guardado. Recarga las ofertas abiertas para ver su puntuación.",
    failed: "No se pudo guardar el perfil. Inténtalo de nuevo.",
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
  moveTo: "Estado",
  remove: (name: string) => `Quitar ${name}`,
  removeShort: "Quitar",
  confirmRemove: (name: string) =>
    `¿Quitar ${name} del tablero? Sus notas también se borran.`,
  notes: "Notas",
  emptyBoard:
    "Todavía no hay ofertas guardadas. Abre una oferta en Greenhouse, Lever o Ashby, o un hilo «Who is hiring?» de Hacker News, y pulsa Guardar.",
  noMatch: "Ninguna oferta guardada coincide con estos filtros.",
  loadFailed: "No se pudieron leer las ofertas guardadas. Recarga la página.",
};
