import type { Remote, Salary } from "./model";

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

  noPost: "Abre un hilo «Who is hiring?» de Hacker News para ver sus ofertas.",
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
  openPost: "Abrir la oferta",
};
