import { describe, expect, it } from "vitest";
import { extractSalary } from "../../src/extract/salary";

const year = (min: number, max: number, currency: string, raw: string) => ({
  min,
  max,
  currency,
  period: "year",
  raw,
});

describe("extractSalary", () => {
  it("reads a range written with k", () => {
    expect(extractSalary("Senior Engineer | $120k–$150k | Remote")).toEqual(
      year(120000, 150000, "USD", "$120k–$150k"),
    );
    expect(extractSalary("$160K–$250K + equity")).toEqual(
      year(160000, 250000, "USD", "$160K–$250K"),
    );
    expect(extractSalary("$80k to $160k + equity + bonus")).toEqual(
      year(80000, 160000, "USD", "$80k to $160k"),
    );
  });

  it("reads a range written in full, with the currency code after it", () => {
    expect(extractSalary("Salary: 120,000 - 150,000 USD")).toEqual(
      year(120000, 150000, "USD", "120,000 - 150,000 USD"),
    );
    expect(extractSalary("$100,000 - $180,000 USD")).toEqual(
      year(100000, 180000, "USD", "$100,000 - $180,000 USD"),
    );
    expect(extractSalary("Full-time | 70k - 100k EUR | ONSITE")).toEqual(
      year(70000, 100000, "EUR", "70k - 100k EUR"),
    );
  });

  it("drops the full stop that ends the sentence", () => {
    expect(extractSalary("ONSITE | $156,750 - $215,000.")).toEqual(
      year(156750, 215000, "USD", "$156,750 - $215,000"),
    );
  });

  it("applies a k written on one side of the range to both", () => {
    expect(extractSalary("€80k–110k")).toEqual(
      year(80000, 110000, "EUR", "€80k–110k"),
    );
    expect(extractSalary("€100–140k + 0.5–1% equity")).toEqual(
      year(100000, 140000, "EUR", "€100–140k"),
    );
    expect(extractSalary("$60-120K USD/year")).toEqual(
      year(60000, 120000, "USD", "$60-120K USD/year"),
    );
    expect(extractSalary("$150-$160K USD")).toEqual(
      year(150000, 160000, "USD", "$150-$160K USD"),
    );
    expect(extractSalary("$130,000 - 160,000 | Full-Time")).toEqual(
      year(130000, 160000, "USD", "$130,000 - 160,000"),
    );
  });

  it("reads a single amount as both ends", () => {
    expect(extractSalary("Full time | $190k USD + equity")).toEqual(
      year(190000, 190000, "USD", "$190k USD"),
    );
    expect(extractSalary("£115k + equity")).toEqual(
      year(115000, 115000, "GBP", "£115k"),
    );
  });

  it("keeps only the known end of an open range", () => {
    expect(extractSalary("$200k+ USD + equity")).toEqual({
      min: 200000,
      currency: "USD",
      period: "year",
      raw: "$200k+ USD",
    });
    expect(extractSalary("Full-time <$145k")).toEqual({
      max: 145000,
      currency: "USD",
      period: "year",
      raw: "<$145k",
    });
    expect(extractSalary("HYBRID | up to £90k + options")).toEqual({
      max: 90000,
      currency: "GBP",
      period: "year",
      raw: "up to £90k",
    });
    expect(extractSalary("From CHF 9,236/month, tax-free")).toEqual({
      min: 9236,
      currency: "CHF",
      period: "month",
      raw: "From CHF 9,236/month",
    });
  });

  it("reads monthly and hourly pay", () => {
    expect(extractSalary("32h | €5,000/month (full-time)")).toEqual({
      min: 5000,
      max: 5000,
      currency: "EUR",
      period: "month",
      raw: "€5,000/month",
    });
    expect(extractSalary("Contract | $3,000–4,000/month")).toEqual({
      min: 3000,
      max: 4000,
      currency: "USD",
      period: "month",
      raw: "$3,000–4,000/month",
    });
    expect(extractSalary("Part-time | $55 - $75/hr | apply")).toEqual({
      min: 55,
      max: 75,
      currency: "USD",
      period: "hour",
      raw: "$55 - $75/hr",
    });
    expect(extractSalary("Paid, $10 -$13 per hour")).toEqual({
      min: 10,
      max: 13,
      currency: "USD",
      period: "hour",
      raw: "$10 -$13 per hour",
    });
    expect(extractSalary("USD 2,500 - 3,500 al mes")).toEqual({
      min: 2500,
      max: 3500,
      currency: "USD",
      period: "month",
      raw: "USD 2,500 - 3,500 al mes",
    });
  });

  it("tells currencies apart", () => {
    expect(extractSalary("$100k-$130k CAD")?.currency).toBe("CAD");
    expect(extractSalary("CA$120k–140k")?.currency).toBe("CAD");
    expect(extractSalary("A$150k–A$180k")?.currency).toBe("AUD");
    expect(extractSalary("R$15.000/mes")).toEqual({
      min: 15000,
      max: 15000,
      currency: "BRL",
      period: "month",
      raw: "R$15.000/mes",
    });
    expect(extractSalary("80.000 € – 100.000 € brutto")).toEqual(
      year(80000, 100000, "EUR", "80.000 € – 100.000 €"),
    );
  });

  it("returns nothing when the post names no salary", () => {
    expect(extractSalary("Competitive salary and equity.")).toBeUndefined();
    expect(
      extractSalary("5+ years, team of 3-10, founded in 2018"),
    ).toBeUndefined();
    expect(extractSalary("401k match and health insurance")).toBeUndefined();
  });

  it("returns nothing when the amount has no currency", () => {
    expect(extractSalary("ONSITE | 200k - 325k + Equity")).toBeUndefined();
  });

  it("ignores funding, valuation, bonuses and budgets", () => {
    expect(
      extractSalary("with $125M raised and a $1B valuation"),
    ).toBeUndefined();
    expect(extractSalary("raised an €11M Series A")).toBeUndefined();
    expect(extractSalary("we closed a $20 million round")).toBeUndefined();
    expect(extractSalary("Visa + €10k Signing Bonus")).toBeUndefined();
    expect(extractSalary("a learning budget of $2,000/year")).toBeUndefined();
    expect(extractSalary("$500 home office stipend")).toBeUndefined();
  });

  it("skips the funding and takes the salary that follows", () => {
    expect(extractSalary("We raised $20M. Salary: $150k–$180k.")).toEqual(
      year(150000, 180000, "USD", "$150k–$180k"),
    );
    expect(extractSalary("$175k-$230k base plus bonus and equity")).toEqual(
      year(175000, 230000, "USD", "$175k-$230k"),
    );
  });

  it("reads amounts written with cents", () => {
    expect(
      extractSalary(
        "The base range for this position is 132,948.00–189,927.00 USD, plus equity.",
      ),
    ).toEqual({
      min: 132948,
      max: 189927,
      currency: "USD",
      period: "year",
      raw: "132,948.00–189,927.00 USD",
    });
    expect(extractSalary("Pay: $55.50 - $75.25/hr")).toMatchObject({
      min: 55.5,
      max: 75.25,
      period: "hour",
    });
    expect(extractSalary("€4.500,00 al mes")).toMatchObject({
      min: 4500,
      currency: "EUR",
      period: "month",
    });
  });

  it("keeps the upper bound when the amount is approximate", () => {
    expect(extractSalary("senior track up to ~$750k cash plus equity")).toEqual(
      {
        max: 750000,
        currency: "USD",
        period: "year",
        raw: "up to ~$750k",
      },
    );
  });

  it("does not take the size of a contract for pay", () => {
    expect(extractSalary("Minimum contract size is $50k.")).toBeUndefined();
  });

  it("refuses small amounts that say nothing about the period", () => {
    expect(extractSalary("pays $5,000 - $7,000")).toBeUndefined();
    expect(extractSalary("costs $20")).toBeUndefined();
  });

  it("reads pay in currencies whose unit is worth little", () => {
    expect(extractSalary("Salario: COP 8.000.000 mensuales")).toEqual({
      min: 8000000,
      max: 8000000,
      currency: "COP",
      period: "month",
      raw: "COP 8.000.000 mensuales",
    });
    expect(extractSalary("CLP 2.500.000 - 3.200.000 al mes")).toEqual({
      min: 2500000,
      max: 3200000,
      currency: "CLP",
      period: "month",
      raw: "CLP 2.500.000 - 3.200.000 al mes",
    });
    expect(extractSalary("ARS 1.500.000 mensuales")?.min).toBe(1500000);
    expect(extractSalary("MXN 120,000 mensuales")?.min).toBe(120000);
    expect(extractSalary("JPY 8,000,000 - 12,000,000 per year")).toEqual(
      year(8000000, 12000000, "JPY", "JPY 8,000,000 - 12,000,000 per year"),
    );
    expect(extractSalary("INR 4,000,000 per year")?.min).toBe(4000000);
    expect(extractSalary("SEK 650,000")?.period).toBe("year");
  });

  it("keeps the low end of those currencies when the period is stated", () => {
    expect(extractSalary("INR 800,000 per year")?.min).toBe(800000);
    expect(extractSalary("₹25,000 per month")?.min).toBe(25000);
  });

  it("refuses an amount in those currencies that could be a month's pay", () => {
    expect(extractSalary("COP 8.000.000")).toBeUndefined();
    expect(extractSalary("MXN 60,000")).toBeUndefined();
    expect(extractSalary("SEK 55,000")).toBeUndefined();
  });

  it("takes the first salary when a post lists several roles", () => {
    expect(
      extractSalary(
        "PM | REMOTE | $23-34/hr\n\n* Senior Engineer $25-$30/hr\n* Automation $17-$28/hr",
      ),
    ).toEqual({
      min: 23,
      max: 34,
      currency: "USD",
      period: "hour",
      raw: "$23-34/hr",
    });
  });

  it("does not glue a stray number onto the amount", () => {
    expect(extractSalary("Engineer 2 - $150k")).toEqual(
      year(150000, 150000, "USD", "$150k"),
    );
  });

  it("does not take a benefit with a yearly limit for the pay", () => {
    expect(
      extractSalary("- Fertility HRA (up to $10,000 per year)"),
    ).toBeUndefined();
    expect(
      extractSalary("401(k) match: up to $12,000 per year"),
    ).toBeUndefined();
    expect(
      extractSalary("Tuition reimbursement of $15,000 a year"),
    ).toBeUndefined();
  });
});
