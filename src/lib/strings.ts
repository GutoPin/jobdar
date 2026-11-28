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

  save: "Guardar",
  saved: "Guardada",
  saveFailed: "No se guardó. Reintentar",
  openBoard: "Abrir el tablero",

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
  notes: "Notas",
  emptyBoard:
    "Todavía no hay ofertas guardadas. Abre un hilo «Who is hiring?» de Hacker News y pulsa Guardar en una oferta.",
  noMatch: "Ninguna oferta guardada coincide con estos filtros.",
  loadFailed: "No se pudieron leer las ofertas guardadas. Recarga la página.",
};
