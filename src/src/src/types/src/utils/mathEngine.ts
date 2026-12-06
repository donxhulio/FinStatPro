import { create, all } from 'mathjs';

const math = create(all);

export function parseNumberList(raw: string): number[] {
  return raw
    .split(/[,;\s]+/)
    .map((part) => Number(part.trim()))
    .filter((val) => Number.isFinite(val));
}

export function calcFV(pv: number, ratePct: number, n: number): number {
  const r = ratePct / 100;
  return pv * Math.pow(1 + r, n);
}

export function calcPV(fv: number, ratePct: number, n: number): number {
  const r = ratePct / 100;
  if (n === 0) return fv;
  return fv / Math.pow(1 + r, n);
}

export function calcPMT(pv: number, ratePct: number, n: number): number {
  const r = ratePct / 100;
  if (n <= 0) return 0;
  if (Math.abs(r) < 1e-12) return pv / n;
  return (pv * r) / (1 - Math.pow(1 + r, -n));
}

export function calcNPV(ratePct: number, cashFlows: number[]): number {
  const r = ratePct / 100;
  return cashFlows.reduce((sum, cf, t) => sum + cf / Math.pow(1 + r, t), 0);
}

export function calcIRR(cashFlows: number[]): number | null {
  if (cashFlows.length < 2) return null;

  const npvAtRate = (rate: number): number => {
    if (rate <= -0.9999) return Number.POSITIVE_INFINITY;
    return cashFlows.reduce((sum, cf, t) => sum + cf / Math.pow(1 + rate, t), 0);
  };

  let low = -0.9;
  let high = 5.0;
  let fLow = npvAtRate(low);
  let fHigh = npvAtRate(high);

  if (!Number.isFinite(fLow) || !Number.isFinite(fHigh)) return null;
  if (fLow * fHigh > 0) return null;

  for (let i = 0; i < 200; i++) {
    const mid = (low + high) / 2;
    const fMid = npvAtRate(mid);
    if (Math.abs(fMid) < 1e-9 || (high - low) / 2 < 1e-10) {
      return mid * 100;
    }
    if (fLow * fMid <= 0) {
      high = mid;
      fHigh = fMid;
    } else {
      low = mid;
      fLow = fMid;
    }
  }

  return ((low + high) / 2) * 100;
}

export function calcLinearPercentile(sortedAsc: number[], pPct: number): number {
  if (sortedAsc.length === 0) return NaN;
  if (sortedAsc.length === 1) return sortedAsc[0];
  const p = Math.min(100, Math.max(0, pPct)) / 100;
  const pos = p * (sortedAsc.length - 1);
  const lower = Math.floor(pos);
  const upper = Math.ceil(pos);
  if (lower === upper) return sortedAsc[lower];
  const weight = pos - lower;
  return sortedAsc[lower] * (1 - weight) + sortedAsc[upper] * weight;
}

export function calcStats(values: number[], populationMode: boolean) {
  const n = values.length;
  const mean = Number(math.mean(values));
  const median = Number(math.median(values));
  const min = Math.min(...values);
  const max = Math.max(...values);

  let variance = 0;
  if (n > 0) {
    const denom = populationMode ? n : Math.max(1, n - 1);
    if (!populationMode && n < 2) {
      variance = NaN;
    } else {
      const sqDiffSum = values.reduce((acc, x) => acc + Math.pow(x - mean, 2), 0);
      variance = sqDiffSum / denom;
    }
  }

  const stdDev = Number.isFinite(variance) ? Math.sqrt(variance) : NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = calcLinearPercentile(sorted, 25);
  const q3 = calcLinearPercentile(sorted, 75);

  return { n, mean, median, variance, stdDev, min, max, q1, q3 };
}

export function normalCdf(x: number, mean = 0, stdDev = 1): number {
  if (stdDev <= 0) return NaN;
  const z = (x - mean) / (stdDev * Math.SQRT2);
  return 0.5 * (1 + Number(math.erf(z)));
}
