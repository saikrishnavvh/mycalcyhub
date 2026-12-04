import * as React from "react";
import { z } from "zod";
import { CalendarClock, Clock3, FileText } from "lucide-react";
import { NumberField } from "@/components/calc/NumberField";
import { Segmented } from "@/components/calc/Segmented";
import { Stat } from "@/components/calc/Stat";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatNumber } from "@/lib/format";
import type { CalculatorDefinition, InputsProps, ResultsProps } from "./types";

type SegmentItem = { segment: string; isWordLike?: boolean };
type SegmenterCtor = new (locales?: string | string[], options?: { granularity: "grapheme" | "word" | "sentence" }) => { segment: (text: string) => Iterable<SegmentItem> };
function segmenter(granularity: "grapheme" | "word" | "sentence") {
  const Segmenter = (Intl as unknown as { Segmenter?: SegmenterCtor }).Segmenter;
  return Segmenter ? new Segmenter(undefined, { granularity }) : null;
}
function countGraphemes(text: string) { const s = segmenter("grapheme"); return s ? Array.from(s.segment(text)).length : Array.from(text).length; }
function countWords(text: string) { const s = segmenter("word"); return s ? Array.from(s.segment(text)).filter((x) => x.isWordLike).length : (text.trim().match(/\S+/gu) ?? []).length; }

type TextInput = { text: string };
type TextResult = { characters: number; withoutSpaces: number; words: number; sentences: number; paragraphs: number; readingMinutes: number };
function TextInputs({ value, onChange }: InputsProps<TextInput>) { return <div className="flex flex-col gap-2"><label htmlFor="text-count-input" className="text-sm font-medium">Text to analyze</label><Textarea id="text-count-input" rows={10} value={value.text} onChange={(e) => onChange({ text: e.target.value })} placeholder="Paste or type your text here…" /><p className="text-xs text-muted-foreground">Counts visible characters as grapheme clusters, so emoji and combined accents are counted as users see them.</p></div>; }
function TextResults({ input, result, ctx }: ResultsProps<TextInput, TextResult>) { return <div className="grid gap-5 sm:grid-cols-2"><Stat emphasis label="Words" value={formatNumber(result.words, ctx.numberFormat, 0)} /><Stat label="Characters (including spaces)" value={formatNumber(result.characters, ctx.numberFormat, 0)} /><Stat label="Characters (excluding whitespace)" value={formatNumber(result.withoutSpaces, ctx.numberFormat, 0)} /><Stat label="Sentences" value={formatNumber(result.sentences, ctx.numberFormat, 0)} /><Stat label="Paragraphs" value={formatNumber(result.paragraphs, ctx.numberFormat, 0)} /><Stat label="Estimated reading time" value={`${result.readingMinutes} min`} hint="Based on 200 words per minute." /></div>; }
const characterCounter: CalculatorDefinition<TextInput, TextResult> = {
  id: "text-counter", slug: "text-counter", category: "converters", subcategory: "Text tools", name: "Character and word counter", shortDescription: "Count words, visible characters, sentences, paragraphs, and reading time.", icon: FileText,
  keywords: ["character count", "word count", "text counter", "sentence count", "paragraphs", "reading time", "unicode", "emoji"], inputSchema: z.object({ text: z.string() }), defaults: { text: "" },
  compute: ({ text }) => { const words = countWords(text), sentenceCounter = segmenter("sentence"), sentences = sentenceCounter ? Array.from(sentenceCounter.segment(text)).filter((x) => x.segment.trim()).length : (text.match(/[.!?]+(?=\s|$)/gu) ?? []).length; const paragraphs = text.trim() ? text.trim().split(/\n\s*\n/u).filter((x) => x.trim()).length : 0; return { characters: countGraphemes(text), withoutSpaces: countGraphemes(text.replace(/\s/gu, "")), words, sentences, paragraphs, readingMinutes: words ? Math.ceil(words / 200) : 0 }; },
  Inputs: TextInputs, Results: TextResults, summary: (r, c) => ({ label: "Words", value: formatNumber(r.words, c.numberFormat, 0) }), related: ["data-converter", "date-difference"],
  seo: { title: "Word and Character Counter", description: "Count words, characters, sentences, paragraphs, and estimated reading time.", explanation: "Words are identified with the browser's locale-aware word segmenter when available. Characters are counted as Unicode grapheme clusters, which better matches visible characters than UTF-16 code units. Reading time assumes 200 words per minute.", faqs: [{ q: "Are emoji counted as one character?", a: "Yes, where the browser supports Unicode grapheme segmentation, each visible emoji sequence counts as one character." }, { q: "How is reading time estimated?", a: "The word count is divided by 200 words per minute and rounded up." }] },
};

const zoneOptions = [
  { value: "UTC", label: "UTC" },
  { value: "Asia/Kolkata", label: "India (Kolkata)" },
  { value: "Asia/Singapore", label: "Singapore" },
  { value: "Asia/Dubai", label: "Dubai" },
  { value: "Europe/London", label: "London" },
  { value: "Europe/Paris", label: "Central Europe (Paris)" },
  { value: "Australia/Sydney", label: "Sydney" },
  { value: "America/New_York", label: "New York" },
  { value: "America/Los_Angeles", label: "Los Angeles" },
] as const;
type ZoneId = typeof zoneOptions[number]["value"];
type ZoneInput = { localDateTime: string; fromZone: ZoneId; toZones: ZoneId[]; dstChoice: "earlier" | "later" };
type ZoneResult = { status: "valid" | "ambiguous" | "nonexistent"; instants: { utc: number; formatted: { zone: ZoneId; label: string; value: string }[] }[] };
function localFields(value: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!m) return null;
  const fields = { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]), hour: Number(m[4]), minute: Number(m[5]) };
  const check = new Date(Date.UTC(fields.year, fields.month - 1, fields.day, fields.hour, fields.minute));
  return check.getUTCFullYear() === fields.year && check.getUTCMonth() + 1 === fields.month && check.getUTCDate() === fields.day && check.getUTCHours() === fields.hour && check.getUTCMinutes() === fields.minute ? fields : null;
}
function fieldsAt(instant: number, zone: string) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(instant));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { year: get("year"), month: get("month"), day: get("day"), hour: get("hour"), minute: get("minute") };
}
function sameFields(a: ReturnType<typeof localFields> extends infer T ? Exclude<T, null> : never, b: ReturnType<typeof fieldsAt>) { return a.year === b.year && a.month === b.month && a.day === b.day && a.hour === b.hour && a.minute === b.minute; }
function zoneOffsetAt(instant: number, zone: string) { const f = fieldsAt(instant, zone); return Date.UTC(f.year, f.month - 1, f.day, f.hour, f.minute) - Math.floor(instant / 60000) * 60000; }
function possibleInstants(fields: NonNullable<ReturnType<typeof localFields>>, zone: string) {
  const nominal = Date.UTC(fields.year, fields.month - 1, fields.day, fields.hour, fields.minute), offsets = new Set<number>();
  for (const hours of [-36, -12, 0, 12, 36]) offsets.add(zoneOffsetAt(nominal + hours * 3600000, zone));
  return [...offsets].map((offset) => nominal - offset).filter((instant) => sameFields(fields, fieldsAt(instant, zone))).sort((a, b) => a - b);
}
function formatZone(instant: number, zone: string) { return new Intl.DateTimeFormat(undefined, { timeZone: zone, weekday: "short", year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZoneName: "short" }).format(new Date(instant)); }
function ZoneInputs({ value, onChange }: InputsProps<ZoneInput>) {
  const setZone = (zone: ZoneId) => onChange({ ...value, fromZone: zone });
  const toggle = (zone: ZoneId) => onChange({ ...value, toZones: value.toZones.includes(zone) ? value.toZones.filter((x) => x !== zone) : [...value.toZones, zone] });
  return <div className="flex flex-col gap-5"><div className="grid gap-4 sm:grid-cols-2"><label className="flex flex-col gap-2 text-sm font-medium">Local date and time<Input type="datetime-local" value={value.localDateTime} onChange={(e) => onChange({ ...value, localDateTime: e.target.value })} /></label><label className="flex flex-col gap-2 text-sm font-medium">Source time zone<select className="h-11 rounded-md border border-input bg-background px-3 text-sm" value={value.fromZone} onChange={(e) => setZone(e.target.value as ZoneId)}>{zoneOptions.map((z) => <option key={z.value} value={z.value}>{z.label}</option>)}</select></label></div><div><p className="mb-2 text-sm font-medium">Convert to</p><div className="grid gap-2 sm:grid-cols-3">{zoneOptions.filter((z) => z.value !== value.fromZone).map((z) => <label key={z.value} className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm"><input type="checkbox" checked={value.toZones.includes(z.value)} onChange={() => toggle(z.value)} />{z.label}</label>)}</div></div><div><p className="mb-2 text-sm font-medium">If the source time happens twice during a daylight-saving change</p><Segmented label="Repeated local time" value={value.dstChoice} onChange={(dstChoice) => onChange({ ...value, dstChoice })} options={[{ value: "earlier", label: "Earlier occurrence" }, { value: "later", label: "Later occurrence" }]} /></div></div>;
}
function ZoneResults({ input, result }: ResultsProps<ZoneInput, ZoneResult>) {
  if (result.status === "nonexistent") return <p className="rounded-md border border-border p-4 text-sm">That local time does not exist in the selected source zone because the clock moves forward. Choose another time.</p>;
  const chosen = result.status === "ambiguous" ? result.instants[input.dstChoice === "earlier" ? 0 : result.instants.length - 1] : result.instants[0];
  return <div className="flex flex-col gap-4">{result.status === "ambiguous" && <p className="text-sm text-muted-foreground">This local time occurs twice when clocks move back. Choose which occurrence to use above.</p>}<div className="grid gap-4 sm:grid-cols-2">{chosen?.formatted.map((item) => <Stat key={item.zone} emphasis label={item.label} value={item.value} />)}</div></div>;
}
const timeZoneCalculator: CalculatorDefinition<ZoneInput, ZoneResult> = {
  id: "time-zone-converter", slug: "time-zone-converter", category: "converters", subcategory: "Time zones & timestamps", name: "Time-zone converter", shortDescription: "Compare a local date and time across multiple time zones, including daylight-saving changes.", icon: Clock3,
  keywords: ["timezone", "time zone", "world clock", "meeting time", "daylight saving", "DST", "convert time"],
  inputSchema: z.object({ localDateTime: z.string().min(1), fromZone: z.enum(zoneOptions.map((z) => z.value) as [ZoneId, ...ZoneId[]]), toZones: z.array(z.enum(zoneOptions.map((z) => z.value) as [ZoneId, ...ZoneId[]])).min(1), dstChoice: z.enum(["earlier", "later"]) }),
  defaults: { localDateTime: "2026-12-04T09:00", fromZone: "Asia/Kolkata", toZones: ["Asia/Singapore", "Asia/Dubai", "Europe/London", "Australia/Sydney"], dstChoice: "earlier" },
  compute: (i) => { const fields = localFields(i.localDateTime); if (!fields) return { status: "nonexistent", instants: [] }; const candidates = possibleInstants(fields, i.fromZone); if (!candidates.length) return { status: "nonexistent", instants: [] }; return { status: candidates.length > 1 ? "ambiguous" : "valid", instants: candidates.map((utc) => ({ utc, formatted: i.toZones.map((zone) => ({ zone, label: zoneOptions.find((z) => z.value === zone)?.label ?? zone, value: formatZone(utc, zone) })) })) }; },
  Inputs: ZoneInputs, Results: ZoneResults,
  summary: (r) => ({ label: "Selected time zones", value: r.instants[0]?.formatted.map((x) => x.label).join(", ") || "Choose a valid local time" }), related: ["timestamp-converter", "date-difference"],
  seo: { title: "Time-Zone Converter – Compare Local Times Worldwide", description: "Convert a local date and time to several time zones, with daylight-saving handling.", explanation: "The entered wall-clock time is interpreted in the selected IANA time zone. Time-zone rules are supplied by the browser's internationalization database. During a fall-back transition a local time may map to two instants; during a spring-forward transition some local times do not exist. The earlier or later occurrence can be selected when ambiguous.", faqs: [{ q: "Why can a time occur twice?", a: "When clocks move back, the repeated hour maps to two different UTC instants." }, { q: "Why is a time sometimes invalid?", a: "When clocks move forward, some local times are skipped. Select a time that exists in that zone." }] },
};

type TimestampInput = { timestamp: string; format: "auto" | "seconds" | "milliseconds" | "iso"; timeZone: ZoneId };
type TimestampResult = { epochMs: number; epochSeconds: string; isoUtc: string; rfc1123: string; local: string; detectedFormat: string };
function TimestampInputs({ value, onChange }: InputsProps<TimestampInput>) {
  return <div className="grid gap-4 sm:grid-cols-2"><label className="flex flex-col gap-2 text-sm font-medium sm:col-span-2">Timestamp or date string<Input value={value.timestamp} onChange={(e) => onChange({ ...value, timestamp: e.target.value })} placeholder="1764864000 or 2026-12-04T00:00:00Z" /></label><label className="flex flex-col gap-2 text-sm font-medium">Input format<select className="h-11 rounded-md border border-input bg-background px-3 text-sm" value={value.format} onChange={(e) => onChange({ ...value, format: e.target.value as TimestampInput["format"] })}><option value="auto">Auto-detect</option><option value="seconds">Unix seconds</option><option value="milliseconds">Unix milliseconds</option><option value="iso">ISO 8601 / date string</option></select></label><label className="flex flex-col gap-2 text-sm font-medium">Display local time in<select className="h-11 rounded-md border border-input bg-background px-3 text-sm" value={value.timeZone} onChange={(e) => onChange({ ...value, timeZone: e.target.value as ZoneId })}>{zoneOptions.map((z) => <option key={z.value} value={z.value}>{z.label}</option>)}</select></label></div>;
}
function CopyOutput({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = React.useState(false);
  return <div className="flex flex-col gap-1 rounded-md border border-border p-3"><span className="text-xs text-muted-foreground">{label}</span><div className="flex items-center gap-2"><code className="min-w-0 flex-1 break-all text-sm">{value}</code><button type="button" onClick={() => { void navigator.clipboard?.writeText(value).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1200); }); }} className="shrink-0 rounded-md border border-border px-2 py-1 text-xs hover:bg-foreground/[0.04]">{copied ? "Copied" : "Copy"}</button></div></div>;
}
function parseTimestamp(i: TimestampInput) {
  const raw = i.timestamp.trim(); if (!raw) return null;
  const numeric = /^[-+]?\d+(?:\.\d+)?$/.test(raw), number = numeric ? Number(raw) : NaN;
  const parseIso = (value: string) => {
    const normalized = /^\d{4}-\d{2}-\d{2}$/u.test(value) ? `${value}T00:00:00Z` : value;
    if (/^\d{4}-\d{2}-\d{2}T/u.test(normalized) && !/(?:Z|[+-]\d{2}:?\d{2})$/iu.test(normalized)) return null;
    const ms = Date.parse(normalized); return Number.isFinite(ms) ? ms : null;
  };
  if (i.format === "iso") { const ms = parseIso(raw); return ms === null ? null : { ms, detectedFormat: "ISO 8601 / date string" }; }
  if (i.format === "seconds") return Number.isFinite(number) ? { ms: number * 1000, detectedFormat: "Unix seconds" } : null;
  if (i.format === "milliseconds") return Number.isFinite(number) ? { ms: number, detectedFormat: "Unix milliseconds" } : null;
  if (numeric) return { ms: Math.abs(number) >= 100_000_000_000 ? number : number * 1000, detectedFormat: Math.abs(number) >= 100_000_000_000 ? "Unix milliseconds (auto-detected)" : "Unix seconds (auto-detected)" };
  const ms = parseIso(raw); return ms === null ? null : { ms, detectedFormat: "ISO 8601 / date string (auto-detected)" };
}
const timestampSchema = z.object({ timestamp: z.string().min(1, "Enter a timestamp"), format: z.enum(["auto", "seconds", "milliseconds", "iso"]), timeZone: z.enum(zoneOptions.map((z) => z.value) as [ZoneId, ...ZoneId[]]) }).superRefine((i, c) => { const parsed = parseTimestamp(i); if (!parsed || !Number.isFinite(parsed.ms) || Math.abs(parsed.ms) > 8.64e15) c.addIssue({ code: "custom", path: ["timestamp"], message: "Enter a valid timestamp within the supported date range." }); });
function TimestampResults({ result }: ResultsProps<TimestampInput, TimestampResult>) { return <div className="flex flex-col gap-3"><p className="text-sm text-muted-foreground">Detected as {result.detectedFormat}</p><CopyOutput label="Unix seconds" value={result.epochSeconds} /><CopyOutput label="Unix milliseconds" value={String(Math.trunc(result.epochMs))} /><CopyOutput label="ISO 8601 UTC" value={result.isoUtc} /><CopyOutput label="RFC 1123 / GMT" value={result.rfc1123} /><CopyOutput label="Selected time-zone display" value={result.local} /></div>; }
const timestampConverter: CalculatorDefinition<TimestampInput, TimestampResult> = {
  id: "timestamp-converter", slug: "timestamp-converter", category: "converters", subcategory: "Time zones & timestamps", name: "Timestamp converter", shortDescription: "Convert Unix seconds, milliseconds, and ISO date strings in one place.", icon: CalendarClock,
  keywords: ["timestamp", "unix time", "epoch", "seconds", "milliseconds", "ISO 8601", "UTC", "RFC 1123", "date converter"], inputSchema: timestampSchema,
  defaults: { timestamp: "1764864000", format: "auto", timeZone: "Asia/Kolkata" },
  compute: (i) => { const parsed = parseTimestamp(i); if (!parsed) throw new Error("Enter a valid timestamp."); const date = new Date(parsed.ms); return { epochMs: parsed.ms, epochSeconds: String(parsed.ms / 1000), isoUtc: date.toISOString(), rfc1123: date.toUTCString(), local: formatZone(parsed.ms, i.timeZone), detectedFormat: parsed.detectedFormat }; },
  Inputs: TimestampInputs, Results: TimestampResults, summary: (r) => ({ label: "ISO 8601 UTC", value: r.isoUtc }), related: ["time-zone-converter", "date-difference"],
  seo: { title: "Timestamp Converter – Unix Seconds, Milliseconds & ISO 8601", description: "Convert epoch timestamps and ISO date strings to UTC and a selected local time zone.", explanation: "Auto-detection treats numeric values below 100 billion in absolute magnitude as Unix seconds and larger values as milliseconds. Use the input-format selector to override the heuristic. ISO strings with an explicit Z or UTC offset identify an instant unambiguously; strings without a time zone follow JavaScript date parsing rules.", faqs: [{ q: "How are seconds and milliseconds detected?", a: "In auto mode, values with an absolute magnitude below 100 billion are treated as seconds; larger values are treated as milliseconds. You can choose the input format manually." }, { q: "Why should ISO timestamps include Z or an offset?", a: "An explicit zone makes it clear which instant the date and time represent." }] },
};

export const utilityCalculators = [characterCounter, timeZoneCalculator, timestampConverter];
