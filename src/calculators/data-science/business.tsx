import { z } from "zod";
import { BadgeDollarSign, Megaphone } from "lucide-react";
import { NumberField } from "@/components/calc/NumberField";
import { Stat } from "@/components/calc/Stat";
import { currencySymbol, formatMoney, formatNumber } from "@/lib/format";
import type { CalculatorDefinition, InputsProps, ResultsProps } from "../types";

const n = () => z.number({ invalid_type_error: "Enter a number" }).finite().min(0, "Must be zero or more");
const fmt = (value: number, context: Parameters<typeof formatNumber>[1], digits = 2) => formatNumber(value, context, digits);

type BreakEvenInput = { fixedCosts: number; price: number; variableCost: number; targetProfit: number; expectedUnits: number };
type BreakEvenResult = { contribution: number; contributionMargin: number; breakEvenUnits: number; breakEvenRevenue: number; targetUnits: number; safetyUnits: number; safetyPercent: number };
function BreakEvenInputs({ value, onChange, errors, ctx }: InputsProps<BreakEvenInput>) {
  const field = (key: keyof BreakEvenInput, label: string, money = false) => <NumberField key={key} label={label} value={value[key]} onChange={(v) => onChange({ ...value, [key]: v })} numberFormat={ctx.numberFormat} error={errors[key]} prefix={money ? currencySymbol(ctx.currency, ctx.numberFormat) : undefined} />;
  return <div className="grid gap-4 sm:grid-cols-2">{field("fixedCosts", "Fixed costs per period", true)}{field("price", "Selling price per unit", true)}{field("variableCost", "Variable cost per unit", true)}{field("targetProfit", "Target profit per period", true)}{field("expectedUnits", "Expected sales units", false)}</div>;
}
function BreakEvenResults({ result, ctx }: ResultsProps<BreakEvenInput, BreakEvenResult>) {
  return <div className="grid gap-5 sm:grid-cols-2"><Stat emphasis label="Break-even units" value={fmt(result.breakEvenUnits, ctx.numberFormat, 0)} /><Stat label="Break-even revenue" value={formatMoney(result.breakEvenRevenue, ctx.currency, ctx.numberFormat)} /><Stat label="Contribution per unit" value={formatMoney(result.contribution, ctx.currency, ctx.numberFormat)} /><Stat label="Contribution margin" value={`${fmt(result.contributionMargin, ctx.numberFormat)}%`} /><Stat label="Units for target profit" value={fmt(result.targetUnits, ctx.numberFormat, 0)} /><Stat label="Margin of safety" value={`${fmt(result.safetyUnits, ctx.numberFormat, 0)} units (${fmt(result.safetyPercent, ctx.numberFormat)}%)`} /></div>;
}
const breakEven: CalculatorDefinition<BreakEvenInput, BreakEvenResult> = {
  id: "break-even", slug: "break-even", category: "business-marketing", subcategory: "Business & marketing", name: "Break-even calculator", shortDescription: "Find break-even sales, target-profit volume, and margin of safety.", icon: BadgeDollarSign,
  keywords: ["break even", "breakeven", "fixed costs", "variable cost", "contribution margin", "target profit", "margin of safety"],
  inputSchema: z.object({ fixedCosts: n(), price: n().gt(0, "Price must be above zero"), variableCost: n(), targetProfit: n(), expectedUnits: n() }).superRefine((v, c) => { if (v.variableCost >= v.price) c.addIssue({ code: "custom", path: ["variableCost"], message: "Variable cost must be below selling price." }); }),
  defaults: { fixedCosts: 50000, price: 1000, variableCost: 600, targetProfit: 25000, expectedUnits: 200 },
  compute: (i) => { const contribution = i.price - i.variableCost, contributionMargin = contribution / i.price * 100, breakEvenUnits = Math.ceil(i.fixedCosts / contribution), safetyUnits = i.expectedUnits - breakEvenUnits; return { contribution, contributionMargin, breakEvenUnits, breakEvenRevenue: breakEvenUnits * i.price, targetUnits: Math.ceil((i.fixedCosts + i.targetProfit) / contribution), safetyUnits, safetyPercent: i.expectedUnits > 0 ? safetyUnits / i.expectedUnits * 100 : 0 }; },
  Inputs: BreakEvenInputs, Results: BreakEvenResults,
  summary: (r, c) => ({ label: "Break-even units", value: fmt(r.breakEvenUnits, c.numberFormat, 0) }),
  related: ["ad-metrics", "percentage"],
  seo: { title: "Break-Even Calculator – Units, Revenue & Target Profit", description: "Calculate break-even sales volume, revenue, target-profit units, and margin of safety.", explanation: "Contribution per unit = selling price − variable cost per unit. Break-even units = fixed costs ÷ contribution per unit, rounded up to a whole unit. Target-profit units add the desired profit to fixed costs before dividing. Margin of safety compares expected units with break-even units. This assumes one product and stable prices and costs for the period.", faqs: [{ q: "What does break-even mean?", a: "It is the sales volume where contribution covers fixed costs and operating profit is zero." }, { q: "What if variable cost is at least the selling price?", a: "Each sale contributes no positive amount toward fixed costs, so break-even cannot be reached under these assumptions." }] },
};

type AdInput = { spend: number; impressions: number; clicks: number; conversions: number; revenue: number; grossMargin: number };
type AdResult = { cpm: number | null; cpc: number | null; ctr: number | null; cpa: number | null; conversionRate: number | null; roas: number | null; breakEvenRoas: number | null; allowableCpa: number | null; profitAfterAdSpend: number | null };
function AdInputs({ value, onChange, errors, ctx }: InputsProps<AdInput>) {
  const field = (key: keyof AdInput, label: string, money = false, suffix?: string) => <NumberField key={key} label={label} value={value[key]} onChange={(v) => onChange({ ...value, [key]: v })} numberFormat={ctx.numberFormat} error={errors[key]} prefix={money ? currencySymbol(ctx.currency, ctx.numberFormat) : undefined} suffix={suffix ? <span className="text-sm text-muted-foreground">{suffix}</span> : undefined} />;
  return <div className="grid gap-4 sm:grid-cols-2">{field("spend", "Ad spend", true)}{field("revenue", "Attributed revenue", true)}{field("impressions", "Impressions")}{field("clicks", "Clicks")}{field("conversions", "Conversions")}{field("grossMargin", "Gross margin on attributed sales", false, "%")}</div>;
}
function show(value: number | null, ctx: Parameters<typeof formatNumber>[1], suffix = "") { return value === null ? "—" : `${fmt(value, ctx)}${suffix}`; }
function AdResults({ result, ctx }: ResultsProps<AdInput, AdResult>) {
  return <div className="grid gap-5 sm:grid-cols-2"><Stat emphasis label="ROAS" value={show(result.roas, ctx.numberFormat, "×")} hint="Revenue ÷ ad spend; this is not profit or ROI." /><Stat label="Break-even ROAS" value={show(result.breakEvenRoas, ctx.numberFormat, "×")} /><Stat label="CPM" value={result.cpm === null ? "—" : formatMoney(result.cpm, ctx.currency, ctx.numberFormat)} /><Stat label="CPC" value={result.cpc === null ? "—" : formatMoney(result.cpc, ctx.currency, ctx.numberFormat)} /><Stat label="CTR" value={show(result.ctr, ctx.numberFormat, "%")} /><Stat label="CPA" value={result.cpa === null ? "—" : formatMoney(result.cpa, ctx.currency, ctx.numberFormat)} /><Stat label="Click-to-conversion rate" value={show(result.conversionRate, ctx.numberFormat, "%")} /><Stat label="Allowable CPA at break-even" value={result.allowableCpa === null ? "—" : formatMoney(result.allowableCpa, ctx.currency, ctx.numberFormat)} /><div className="sm:col-span-2"><Stat label="Estimated contribution after ad spend" value={result.profitAfterAdSpend === null ? "—" : formatMoney(result.profitAfterAdSpend, ctx.currency, ctx.numberFormat)} hint="Attributed revenue × gross margin − ad spend. Excludes other operating costs." /></div></div>;
}
const adMetrics: CalculatorDefinition<AdInput, AdResult> = {
  id: "ad-metrics", slug: "ad-metrics", category: "business-marketing", subcategory: "Business & marketing", name: "Ad campaign metrics", shortDescription: "Calculate CPM, CPC, CTR, CPA, conversion rate, ROAS, and break-even targets.", icon: Megaphone,
  keywords: ["ad tech", "advertising", "CPM", "CPC", "CTR", "CPA", "CAC", "conversion rate", "ROAS", "break even roas", "allowable CPA"],
  inputSchema: z.object({ spend: n(), impressions: n(), clicks: n(), conversions: n(), revenue: n(), grossMargin: n().max(100, "Gross margin cannot exceed 100%") }).superRefine((v, c) => { if (v.clicks > v.impressions) c.addIssue({ code: "custom", path: ["clicks"], message: "Clicks cannot exceed impressions for CTR." }); }),
  defaults: { spend: 10000, impressions: 200000, clicks: 4000, conversions: 200, revenue: 30000, grossMargin: 45 },
  compute: (i) => { const margin = i.grossMargin / 100; return { cpm: i.impressions > 0 ? i.spend / i.impressions * 1000 : null, cpc: i.clicks > 0 ? i.spend / i.clicks : null, ctr: i.impressions > 0 ? i.clicks / i.impressions * 100 : null, cpa: i.conversions > 0 ? i.spend / i.conversions : null, conversionRate: i.clicks > 0 ? i.conversions / i.clicks * 100 : null, roas: i.spend > 0 ? i.revenue / i.spend : null, breakEvenRoas: margin > 0 ? 1 / margin : null, allowableCpa: i.conversions > 0 ? i.revenue / i.conversions * margin : null, profitAfterAdSpend: i.conversions > 0 ? i.revenue * margin - i.spend : null }; },
  Inputs: AdInputs, Results: AdResults,
  summary: (r, c) => ({ label: "ROAS", value: show(r.roas, c.numberFormat, "×") }),
  related: ["break-even", "percentage"],
  seo: { title: "Advertising Metrics Calculator – CPM, CPC, CPA & ROAS", description: "Calculate ad campaign metrics and break-even targets from spend and funnel results.", explanation: "CPM = spend ÷ impressions × 1,000; CPC = spend ÷ clicks; CTR = clicks ÷ impressions; CPA = spend ÷ conversions; conversion rate = conversions ÷ clicks; ROAS = attributed revenue ÷ spend. Break-even ROAS = 1 ÷ gross margin rate. Allowable CPA uses average attributed revenue per conversion multiplied by gross margin. Estimated contribution after ad spend subtracts ad spend from attributed gross profit, before other costs.", faqs: [{ q: "Is ROAS the same as ROI?", a: "No. ROAS compares attributed revenue with ad spend. It does not account for product cost, fulfillment, or other operating expenses." }, { q: "Why does a metric show a dash?", a: "Its denominator is zero, so the metric cannot be calculated from the entered data." }] },
};

export const businessCalculators = [breakEven, adMetrics];
