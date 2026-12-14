import { z } from "zod";
import { BarChart3, ChartNoAxesCombined, FlaskConical, Sigma, Target, Waypoints } from "lucide-react";
import { t } from "@/i18n";
import { NumberField } from "@/components/calc/NumberField";
import { Segmented } from "@/components/calc/Segmented";
import { Stat } from "@/components/calc/Stat";
import { Textarea } from "@/components/ui/textarea";
import { formatNumber } from "@/lib/format";
import type { CalculatorDefinition, InputsProps, ResultsProps } from "../types";

const number = () => z.number({ invalid_type_error: t("validation.required") }).finite();
const list = () => z.string().min(1, "Enter comma- or line-separated values");
const parseValues = (text: string) => text.split(/[\s,;]+/).filter(Boolean).map(Number).filter(Number.isFinite);
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b), m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};
const variance = (xs: number[], sample = true) => {
  const m = mean(xs), d = xs.reduce((a, x) => a + (x - m) ** 2, 0);
  return d / Math.max(1, xs.length - (sample ? 1 : 0));
};
const normCdf = (x: number) => {
  const a = Math.abs(x) / Math.SQRT2;
  const k = 1 / (1 + 0.3275911 * a);
  const erf = 1 - ((((1.061405429 * k - 1.453152027) * k + 1.421413741) * k - 0.284496736) * k + 0.254829592) * k * Math.exp(-a * a);
  return 0.5 * (1 + (x < 0 ? -erf : erf));
};
const fmt = (v: number, ctx: Parameters<typeof formatNumber>[1]) => formatNumber(v, ctx, 4);
const confidenceOptions = [
  { value: "90", label: "90%" }, { value: "95", label: "95%" }, { value: "99", label: "99%" },
] as const;
const critical: Record<string, number> = { "90": 1.645, "95": 1.96, "99": 2.576 };

type StatsInput = { values: string };
type StatsResult = { n: number; mean: number; median: number; variance: number; sd: number; min: number; max: number; zScores: string };
function StatsInputs({ value, onChange, errors }: InputsProps<StatsInput>) {
  return <div className="flex flex-col gap-2"><label className="text-sm font-medium" htmlFor="stats-values">Values</label><Textarea id="stats-values" rows={5} value={value.values} onChange={(e) => onChange({ values: e.target.value })} placeholder="12, 15, 18, 18, 22" aria-invalid={Boolean(errors.values)} /><p className="text-xs text-muted-foreground">Separate numbers with commas, spaces, or new lines. Sample variance and standard deviation are shown.</p></div>;
}
function StatsResults({ result, ctx }: ResultsProps<StatsInput, StatsResult>) {
  return <div className="grid gap-5 sm:grid-cols-2"><Stat emphasis label="Mean" value={fmt(result.mean, ctx.numberFormat)} /><Stat label="Median" value={fmt(result.median, ctx.numberFormat)} /><Stat label="Sample standard deviation" value={fmt(result.sd, ctx.numberFormat)} /><Stat label="Sample variance" value={fmt(result.variance, ctx.numberFormat)} /><Stat label="Minimum / maximum" value={`${fmt(result.min, ctx.numberFormat)} / ${fmt(result.max, ctx.numberFormat)}`} /><Stat label="Number of values" value={String(result.n)} /><div className="sm:col-span-2"><Stat label="Standardized values (z-scores)" value={result.zScores} /></div></div>;
}
const descriptive: CalculatorDefinition<StatsInput, StatsResult> = {
  id: "descriptive-statistics", slug: "descriptive-statistics", category: "data-science", subcategory: "Descriptive analysis", name: "Descriptive statistics", shortDescription: "Summarize a dataset with mean, median, spread, range, and z-scores.", icon: BarChart3,
  keywords: ["statistics", "mean", "median", "standard deviation", "variance", "dataset", "z score", "normalize", "standardize"],
  inputSchema: z.object({ values: list() }).superRefine((v, c) => { if (!parseValues(v.values).length) c.addIssue({ code: "custom", path: ["values"], message: "Enter at least one valid number." }); }), defaults: { values: "12, 15, 18, 18, 22" },
  compute: (i) => { const xs = parseValues(i.values); if (!xs.length) throw new Error("Enter at least one valid number."); const m = mean(xs), v = variance(xs); return { n: xs.length, mean: m, median: median(xs), variance: v, sd: Math.sqrt(v), min: Math.min(...xs), max: Math.max(...xs), zScores: xs.map((x) => Math.sqrt(v) ? ((x - m) / Math.sqrt(v)).toFixed(2) : "0.00").join(", ") }; },
  Inputs: StatsInputs, Results: StatsResults, summary: (r, c) => ({ label: "Mean", value: fmt(r.mean, c.numberFormat) }), related: ["z-score", "correlation", "linear-regression"],
  seo: { title: "Descriptive Statistics Calculator – Mean, Median & Standard Deviation", description: "Summarize numeric data with descriptive statistics and standardized values.", explanation: "This calculator reports the arithmetic mean, median, sample variance, sample standard deviation, and range. It uses the sample formula, dividing squared deviations by n − 1. Z-scores express each value in standard deviation units from the mean.", faqs: [{ q: "When should I use sample standard deviation?", a: "Use it when your values are a sample from a larger population. Divide by n − 1 rather than n." }, { q: "What does a z-score show?", a: "It shows how many standard deviations a value sits above or below the dataset mean." }] },
};

type ZInput = { value: number; mean: number; sd: number };
type ZResult = { z: number; percentile: number };
function ZInputs({ value, onChange, errors, ctx }: InputsProps<ZInput>) {
  const set = (key: keyof ZInput) => (v: number) => onChange({ ...value, [key]: v });
  return <div className="grid gap-4 sm:grid-cols-3"><NumberField label="Value" value={value.value} onChange={set("value")} numberFormat={ctx.numberFormat} error={errors.value} /><NumberField label="Mean" value={value.mean} onChange={set("mean")} numberFormat={ctx.numberFormat} error={errors.mean} /><NumberField label="Standard deviation" value={value.sd} onChange={set("sd")} numberFormat={ctx.numberFormat} error={errors.sd} /></div>;
}
function ZResults({ result, ctx }: ResultsProps<ZInput, ZResult>) { return <div className="grid gap-5 sm:grid-cols-2"><Stat emphasis label="Z-score" value={fmt(result.z, ctx.numberFormat)} /><Stat label="Percentile (normal approximation)" value={`${fmt(result.percentile * 100, ctx.numberFormat)}%`} /></div>; }
const zScore: CalculatorDefinition<ZInput, ZResult> = {
  id: "z-score", slug: "z-score", category: "data-science", subcategory: "Descriptive analysis", name: "Z-score and percentile", shortDescription: "Convert an observation to a z-score and normal-distribution percentile.", icon: Sigma,
  keywords: ["z score", "standard score", "percentile", "normal distribution", "standardize"], inputSchema: z.object({ value: number(), mean: number(), sd: number().gt(0, "Standard deviation must be above zero") }), defaults: { value: 82, mean: 70, sd: 10 },
  compute: (i) => { const z = (i.value - i.mean) / i.sd; return { z, percentile: normCdf(z) }; }, Inputs: ZInputs, Results: ZResults,
  summary: (r, c) => ({ label: "Z-score", value: fmt(r.z, c.numberFormat) }), related: ["descriptive-statistics", "confidence-interval"],
  seo: { title: "Z-Score Calculator – Standard Score & Percentile", description: "Calculate a standard score and its approximate normal percentile.", explanation: "Z = (value − mean) ÷ standard deviation. The percentile uses the cumulative standard normal distribution and is an approximation when a sample standard deviation is used.", faqs: [{ q: "Can a z-score be negative?", a: "Yes. A negative z-score means the value is below the mean." }, { q: "Is percentile the same as percent?", a: "A percentile is a position in a distribution. It is not the percentage of a total." }] },
};

type CiInput = { mean: number; sd: number; n: number; confidence: "90" | "95" | "99" };
type CiResult = { lower: number; upper: number; margin: number };
function CiInputs({ value, onChange, errors, ctx }: InputsProps<CiInput>) {
  const set = (key: keyof CiInput) => (v: number) => onChange({ ...value, [key]: v });
  return <div className="flex flex-col gap-5"><div className="grid gap-4 sm:grid-cols-3"><NumberField label="Sample mean" value={value.mean} onChange={set("mean")} numberFormat={ctx.numberFormat} error={errors.mean} /><NumberField label="Sample standard deviation" value={value.sd} onChange={set("sd")} numberFormat={ctx.numberFormat} error={errors.sd} /><NumberField label="Sample size" value={value.n} onChange={set("n")} numberFormat={ctx.numberFormat} error={errors.n} /></div><div><p className="mb-2 text-sm font-medium">Confidence level</p><Segmented label="Confidence level" value={value.confidence} onChange={(confidence) => onChange({ ...value, confidence })} options={confidenceOptions} /></div></div>;
}
function CiResults({ input, result, ctx }: ResultsProps<CiInput, CiResult>) { return <div className="grid gap-5 sm:grid-cols-2"><Stat emphasis label={`${input.confidence}% confidence interval`} value={`${fmt(result.lower, ctx.numberFormat)} to ${fmt(result.upper, ctx.numberFormat)}`} /><Stat label="Margin of error" value={fmt(result.margin, ctx.numberFormat)} /></div>; }
const confidenceInterval: CalculatorDefinition<CiInput, CiResult> = {
  id: "confidence-interval", slug: "confidence-interval", category: "data-science", subcategory: "Inference & experiments", name: "Confidence interval", shortDescription: "Estimate a confidence interval for a population mean from sample data.", icon: Target,
  keywords: ["confidence interval", "margin of error", "standard error", "statistics", "sample mean"], inputSchema: z.object({ mean: number(), sd: number().gt(0), n: number().int().min(2), confidence: z.enum(["90", "95", "99"]) }), defaults: { mean: 42, sd: 8, n: 100, confidence: "95" },
  compute: (i) => { const margin = critical[i.confidence] * i.sd / Math.sqrt(i.n); return { lower: i.mean - margin, upper: i.mean + margin, margin }; }, Inputs: CiInputs, Results: CiResults,
  summary: (r, c) => ({ label: "Margin of error", value: fmt(r.margin, c.numberFormat) }), related: ["z-score", "sample-size"],
  seo: { title: "Confidence Interval Calculator for a Mean", description: "Estimate a normal-approximation confidence interval and margin of error.", explanation: "The calculator uses mean ± z* × s ÷ √n, where s is the sample standard deviation. This is a normal approximation; for small samples, use a t critical value instead.", faqs: [{ q: "What does a 95% interval mean?", a: "Under repeated sampling, about 95% of intervals built this way would contain the true population mean, assuming the method's conditions hold." }, { q: "Why is this called an approximation?", a: "It uses normal critical values. A t distribution is generally more appropriate for small samples when population standard deviation is unknown." }] },
};

type SampleInput = { baseline: number; uplift: number; confidence: "90" | "95" | "99"; power: "80" | "90" };
type SampleResult = { n: number; target: number };
function SampleInputs({ value, onChange, errors, ctx }: InputsProps<SampleInput>) {
  return <div className="flex flex-col gap-5"><div className="grid gap-4 sm:grid-cols-2"><NumberField label="Baseline conversion rate (%)" value={value.baseline} onChange={(baseline) => onChange({ ...value, baseline })} numberFormat={ctx.numberFormat} error={errors.baseline} /><NumberField label="Minimum detectable uplift (percentage points)" value={value.uplift} onChange={(uplift) => onChange({ ...value, uplift })} numberFormat={ctx.numberFormat} error={errors.uplift} /></div><div className="grid gap-4 sm:grid-cols-2"><div><p className="mb-2 text-sm font-medium">Confidence</p><Segmented label="Confidence" value={value.confidence} onChange={(confidence) => onChange({ ...value, confidence })} options={confidenceOptions} /></div><div><p className="mb-2 text-sm font-medium">Statistical power</p><Segmented label="Statistical power" value={value.power} onChange={(power) => onChange({ ...value, power })} options={[{ value: "80", label: "80%" }, { value: "90", label: "90%" }]} /></div></div></div>;
}
function SampleResults({ result, ctx }: ResultsProps<SampleInput, SampleResult>) { return <div className="grid gap-5 sm:grid-cols-2"><Stat emphasis label="Required sample per variant" value={formatNumber(result.n, ctx.numberFormat, 0)} /><Stat label="Total across two variants" value={formatNumber(result.target, ctx.numberFormat, 0)} /></div>; }
const sampleSize: CalculatorDefinition<SampleInput, SampleResult> = {
  id: "sample-size", slug: "sample-size", category: "data-science", subcategory: "Inference & experiments", name: "A/B test sample size", shortDescription: "Estimate visitors needed per variant for a two-proportion experiment.", icon: FlaskConical,
  keywords: ["sample size", "power", "experiment", "ab test", "minimum detectable effect", "mde", "statistical significance"], inputSchema: z.object({ baseline: number().gt(0).lt(100), uplift: number().gt(0).lt(100), confidence: z.enum(["90", "95", "99"]), power: z.enum(["80", "90"]) }).superRefine((v, c) => { if (v.baseline + v.uplift >= 100) c.addIssue({ code: "custom", path: ["uplift"], message: "Baseline plus uplift must be below 100%" }); }), defaults: { baseline: 5, uplift: 1, confidence: "95", power: "80" },
  compute: (i) => { const p1 = i.baseline / 100, p2 = (i.baseline + i.uplift) / 100, pbar = (p1 + p2) / 2, zBeta = i.power === "80" ? 0.8416 : 1.2816, n = Math.ceil(2 * (critical[i.confidence] + zBeta) ** 2 * pbar * (1 - pbar) / (p2 - p1) ** 2); return { n, target: n * 2 }; }, Inputs: SampleInputs, Results: SampleResults,
  summary: (r, c) => ({ label: "Per variant", value: formatNumber(r.n, c.numberFormat, 0) }), related: ["ab-test", "confidence-interval"],
  seo: { title: "A/B Test Sample Size Calculator – Conversion Experiments", description: "Estimate the sample required per arm for a two-proportion A/B test.", explanation: "This calculator uses a normal-approximation formula for two independent conversion rates with equal-sized groups. Enter the absolute uplift in percentage points (for example, 1.0 means 5% to 6%). It does not account for multiple comparisons, repeated peeking, or clustering.", faqs: [{ q: "Is uplift relative or absolute?", a: "Absolute. A 1 percentage point uplift means moving from 5% to 6%." }, { q: "Does this include experiment duration?", a: "No. Divide required visitors per arm by the eligible daily visitors assigned to each arm to estimate duration." }] },
};

type PairsInput = { x: string; y: string };
type PairResult = { n: number; value: number; secondary: number };
function PairsInputs({ value, onChange, errors }: InputsProps<PairsInput>) {
  return <div className="grid gap-4 sm:grid-cols-2"><div className="flex flex-col gap-2"><label className="text-sm font-medium" htmlFor="pairs-x">X values</label><Textarea id="pairs-x" rows={4} value={value.x} onChange={(e) => onChange({ ...value, x: e.target.value })} placeholder="1, 2, 3, 4, 5" aria-invalid={Boolean(errors.x)} /></div><div className="flex flex-col gap-2"><label className="text-sm font-medium" htmlFor="pairs-y">Y values</label><Textarea id="pairs-y" rows={4} value={value.y} onChange={(e) => onChange({ ...value, y: e.target.value })} placeholder="2, 4, 5, 4, 6" aria-invalid={Boolean(errors.y)} /></div><p className="text-xs text-muted-foreground sm:col-span-2">Enter paired observations in the same order, separated by commas or new lines.</p></div>;
}
function computePairs(i: PairsInput) {
  const x = parseValues(i.x), y = parseValues(i.y);
  if (x.length !== y.length || x.length < 2) throw new Error("Enter at least two paired values in each list.");
  const mx = mean(x), my = mean(y), dx = x.map((v) => v - mx), dy = y.map((v) => v - my);
  const xx = dx.reduce((s, v) => s + v * v, 0), yy = dy.reduce((s, v) => s + v * v, 0), xy = dx.reduce((s, v, j) => s + v * dy[j]!, 0);
  if (xx === 0 || yy === 0) throw new Error("Both lists need some variation.");
  const r = xy / Math.sqrt(xx * yy), slope = xy / xx, intercept = my - slope * mx;
  return { n: x.length, r, slope, intercept, r2: r * r };
}
function CorrelationResults({ input, ctx }: ResultsProps<PairsInput, ReturnType<typeof computePairs>>) { const r = computePairs(input).r; return <div className="grid gap-5 sm:grid-cols-2"><Stat emphasis label="Pearson correlation (r)" value={fmt(r, ctx.numberFormat)} /><Stat label="Direction" value={r > 0 ? "Positive" : r < 0 ? "Negative" : "No linear correlation"} /><Stat label="Paired observations" value={String(parseValues(input.x).length)} /></div>; }
const correlation: CalculatorDefinition<PairsInput, ReturnType<typeof computePairs>> = {
  id: "correlation", slug: "correlation", category: "data-science", subcategory: "Relationships & models", name: "Pearson correlation", shortDescription: "Measure the direction and strength of a linear relationship between paired data.", icon: Waypoints,
  keywords: ["correlation", "pearson", "covariance", "paired data", "relationship"], inputSchema: z.object({ x: list(), y: list() }).superRefine((v, c) => { const x = parseValues(v.x), y = parseValues(v.y); if (x.length !== y.length || x.length < 2) c.addIssue({ code: "custom", path: ["y"], message: "Enter at least two paired values in both lists." }); }), defaults: { x: "1, 2, 3, 4, 5", y: "2, 4, 5, 4, 6" }, compute: computePairs, Inputs: PairsInputs, Results: CorrelationResults,
  summary: (r, c) => ({ label: "Pearson r", value: fmt(r.r, c.numberFormat) }), related: ["linear-regression", "descriptive-statistics"],
  seo: { title: "Pearson Correlation Calculator", description: "Calculate Pearson's r for two paired numeric datasets.", explanation: "Pearson's r is the covariance of paired values divided by the product of their standard deviations. It ranges from −1 to +1 and measures linear association, not causation.", faqs: [{ q: "Does correlation prove causation?", a: "No. Correlation describes association and does not establish that one variable causes the other." }, { q: "What if one list has a different number of values?", a: "Each X value must have a matching Y value, so both lists need the same length." }] },
};
function RegressionResults({ input, ctx }: ResultsProps<PairsInput, ReturnType<typeof computePairs>>) { const r = computePairs(input); return <div className="grid gap-5 sm:grid-cols-2"><Stat emphasis label="Regression equation" value={`y = ${fmt(r.slope, ctx.numberFormat)}x ${r.intercept < 0 ? "−" : "+"} ${fmt(Math.abs(r.intercept), ctx.numberFormat)}`} /><Stat label="R-squared" value={fmt(r.r2, ctx.numberFormat)} /><Stat label="Slope" value={fmt(r.slope, ctx.numberFormat)} /><Stat label="Intercept" value={fmt(r.intercept, ctx.numberFormat)} /></div>; }
const regression: CalculatorDefinition<PairsInput, ReturnType<typeof computePairs>> = {
  id: "linear-regression", slug: "linear-regression", category: "data-science", subcategory: "Relationships & models", name: "Simple linear regression", shortDescription: "Fit a straight line to paired observations and report slope, intercept, and R-squared.", icon: ChartNoAxesCombined,
  keywords: ["linear regression", "slope", "intercept", "r squared", "prediction", "least squares"], inputSchema: z.object({ x: list(), y: list() }).superRefine((v, c) => { const x = parseValues(v.x), y = parseValues(v.y); if (x.length !== y.length || x.length < 2) c.addIssue({ code: "custom", path: ["y"], message: "Enter at least two paired values in both lists." }); }), defaults: { x: "1, 2, 3, 4, 5", y: "2, 4, 5, 4, 6" }, compute: computePairs, Inputs: PairsInputs, Results: RegressionResults,
  summary: (r, c) => ({ label: "R-squared", value: fmt(r.r2, c.numberFormat) }), related: ["correlation", "descriptive-statistics"],
  seo: { title: "Simple Linear Regression Calculator", description: "Fit a least-squares line to paired data and calculate R-squared.", explanation: "The least-squares line minimizes the sum of squared residuals. Slope = covariance(X,Y) ÷ variance(X); intercept = mean(Y) − slope × mean(X). R-squared is the square of Pearson's correlation for this simple one-predictor model.", faqs: [{ q: "Can I use this for multiple predictors?", a: "No. This tool fits a simple linear model with one X variable." }, { q: "Can I extrapolate beyond my data?", a: "The equation allows it, but predictions beyond the observed X range may be unreliable." }] },
};

export const dataScienceCalculators = [descriptive, zScore, confidenceInterval, sampleSize, correlation, regression];
