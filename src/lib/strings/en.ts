import { RATES_DATE } from "../../match/rates";
import type { es } from "./es";

const RATES_DAY = new Date(RATES_DATE).toLocaleDateString("en", {
  dateStyle: "long",
  timeZone: "UTC",
});

const PLACES: Record<string, string> = { Worldwide: "Anywhere" };

export const en: typeof es = {
  lang: "en",
  titles: {
    board: "Jobdar: saved jobs",
    profile: "Jobdar: your profile",
  },
  remote: {
    remote: "Remote",
    hybrid: "Hybrid",
    onsite: "On-site",
    unknown: "",
  },
  place: (name) => PLACES[name] ?? name,
  only: (places) => `${places} only`,
  visa: "Visa",
  noVisa: "No visa",
  labelName: "Job summary, by Jobdar",

  thread: {
    name: "Jobdar filter",
    show: "Show",
    showing: {
      all: "All",
      possible: "Posts that do not rule me out",
      accepts: (country) => `Posts that accept ${country}`,
      good: "Score of 70 or more",
    },
    noProfile: "Fill in your profile from the Jobdar icon to use it",
    search: "Contains",
    fresh: (count) => `New only (${count})`,
    dismissed: (count) => `Show dismissed (${count})`,
    count: (shown, total) => `${shown} of ${total} posts`,
    isNew: "New",
    dismiss: "Dismiss",
    restore: "Restore",
  },

  noPost:
    "This page does not look like a job post. Open one and click the Jobdar icon again. LinkedIn cannot be read: its rules forbid it.",
  noTitle: "Untitled job",
  notStated: "Not stated",
  yes: "Yes",
  no: "No",
  fields: {
    remote: "Work mode",
    locations: "Location",
    timezone: "Time zone",
    acceptsLatam: "Accepts LATAM",
    salary: "Salary",
    visa: "Visa sponsorship",
    stack: "Stack",
  },
  period: {
    year: "a year",
    month: "a month",
    hour: "an hour",
  },

  score: "Match",
  outOf: "of 100",
  scoreOf: (score) => `${score} of 100`,
  reason: {
    stack: (matched, of) => `${matched}/${of} of your stack`,
    stackHint: (matched, of) =>
      `The post names ${of} technologies; ${matched} are in your profile.`,
    noStack: "names no technologies",
    remote: {
      remote: "remote",
      hybrid: "hybrid",
      onsite: "on-site",
      unknown: "does not say if it is remote",
    },
    accepts: (place) => `accepts ${place}`,
    rejects: (place) => `does not accept ${place}`,
    latam: "LATAM",
    noPlace: "does not say where they hire",
    sponsors: "sponsors a visa",
    pays: "pays your minimum",
    paysLess: "pays less than your minimum",
    paysClose: "pays close to your minimum",
    otherSalary: "the salary cannot be compared",
    convertedHint: `Converted at the exchange rate of ${RATES_DAY}. It is approximate.`,
    hours: (hours) =>
      hours === 0 ? "your time zone" : `${hours} h from your time zone`,
    noSalary: "no salary stated",
  },
  noProfile: "Fill in your profile to see how well each job fits",
  editProfile: "Edit my profile",

  profile: {
    title: "Your profile",
    intro:
      "Jobdar compares each job with this and gives it a score from 0 to 100. It is kept only in this browser.",
    stack: "Your stack",
    stackHint:
      "Technologies separated by commas. For example: TypeScript, React, Postgres.",
    known: (names) => `Recognized: ${names}`,
    unknown: (names) => `Not in the dictionary and not saved: ${names}`,
    country: "Country you work from",
    chooseCountry: "Choose a country",
    remoteOnly: "I only want remote work",
    relocate: "I would move for a job that sponsors a visa",
    timezone: "Time zone",
    timezoneHint:
      "Counts for jobs that ask for certain hours. Up to 4 hours apart is a fit.",
    salary: "Minimum salary (optional)",
    salaryHint: `Other currencies are converted at the exchange rate of ${RATES_DAY}. ARS, CLP, COP and PEN are only compared with themselves.`,
    amount: "Amount",
    currency: "Currency",
    period: "Period",
    save: "Save profile",
    saved: "Profile saved. Reload any open job to see its score.",
    failed: "The profile could not be saved. Try again.",
    badZone:
      "The browser does not know that time zone. Pick one from the list, for example America/Lima.",
    loadFailed: "The profile could not be read. Reload the page.",
  },

  ai: {
    tag: "(AI)",
    mark: "Filled in with AI",
    fill: "Fill in with AI",
    busy: "Asking…",
    nothing: "The AI found nothing more",
    failed: {
      off: "The AI is off",
      auth: "The API key is not valid. Retry",
      rate: "API limit reached. Retry",
      network: "Could not reach the API. Retry",
      api: "The API returned an error. Retry",
    },
    title: "Optional AI",
    intro:
      "Off by default. If you turn it on, jobs with no salary, work mode or location show a “Fill in with AI” button.",
    sends:
      "Pressing it sends the text of that job to the Claude API (Anthropic) with your key. Your profile, your saved jobs and other pages are not sent. Anthropic charges each request to your account.",
    enable: "Use AI to fill in what is missing",
    key: "Anthropic API key",
    keyHint: "Kept only in this browser and left out of exports.",
    save: "Save AI settings",
    saved: "Settings saved. Reload any open job.",
    saveFailed: "The settings could not be saved. Try again.",
    refused: "Not saved: the browser needs your permission to send data.",
  },

  save: "Save",
  saved: "Saved",
  saveFailed: "Not saved. Retry",
  openBoard: "Open the board",
  openProfile: "Profile",

  board: "Saved jobs",
  status: {
    saved: "Saved",
    applied: "Applied",
    interview: "Interview",
    offer: "Offer",
    rejected: "Rejected",
  },
  search: "Search",
  searchHint: "Company, role, note or technology",
  tech: "Technology",
  anyTech: "Any",
  mode: "Work mode",
  anyMode: "Any",
  withSalary: "With salary only",
  exportCsv: "Export CSV",
  exportJson: "Export JSON",
  importJson: "Import JSON",
  imported: (count) =>
    count === 1 ? "1 job imported" : `${count} jobs imported`,
  importFailed: "That file is not a Jobdar backup. Nothing was changed.",
  followUp: (count) => `Time to follow up (${count})`,
  waiting: (days) =>
    days === 0 ? "Since today" : `For ${days} ${days === 1 ? "day" : "days"}`,
  stale: (days) => `No news for ${days} days`,
  order: "Sort",
  orders: {
    recent: "Most recent",
    score: "Best score",
    waiting: "Longest without news",
  },
  moveTo: "Status",
  remove: (name) => `Remove ${name}`,
  removeShort: "Remove",
  confirmRemove: (name) =>
    `Remove ${name} from the board? Its notes are deleted too.`,
  notes: "Notes",
  emptyBoard:
    "No saved jobs yet. Open a job on any site and click the Jobdar icon, or go to a “Who is hiring?” thread on Hacker News.",
  emptyColumn: "Drag a job here",
  noMatch: "No saved job matches these filters.",
  loadFailed: "The saved jobs could not be read. Reload the page.",
};
