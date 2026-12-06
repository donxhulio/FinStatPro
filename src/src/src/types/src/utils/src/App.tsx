import { useEffect, useMemo, useState } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { jsPDF } from 'jspdf';
import {
  Calculator,
  Copy,
  Check,
  FileDown,
  History,
  Trash2,
  TrendingUp,
  BarChart3,
  Wallet,
} from 'lucide-react';
import { CalculationRecord, CategoryId, FormulaId } from './types/calculator';
import {
  calcFV,
  calcIRR,
  calcLinearPercentile,
  calcNPV,
  calcPMT,
  calcPV,
  calcStats,
  normalCdf,
  parseNumberList,
} from './utils/mathEngine';

const STORAGE_KEY = 'finstat_pro_history_v1';

const FORMULAS: {
  id: FormulaId;
  category: CategoryId;
  name: string;
  shortDesc: string;
}[] = [
  { id: 'fv', category: 'tvm', name: 'Future Value (FV)', shortDesc: 'Vlera e ardhshme e një shume' },
  { id: 'pv', category: 'tvm', name: 'Present Value (PV)', shortDesc: 'Vlera aktuale e një shume të ardhshme' },
  { id: 'pmt', category: 'tvm', name: 'Loan / Annuity PMT', shortDesc: 'Pagesa periodike për kredi / anuitet' },
  { id: 'npv', category: 'cashflow', name: 'Net Present Value (NPV)', shortDesc: 'Vlera aktuale neto e cash flows' },
  { id: 'irr', category: 'cashflow', name: 'Internal Rate of Return (IRR)', shortDesc: 'Norma e brendshme e kthimit (%)' },
  { id: 'summary_stats', category: 'stats', name: 'Përshkruese & Kuartile', shortDesc: 'Mesatarja, mediana, varianca, dev. std, Q1/Q3' },
  { id: 'percentile_normal', category: 'stats', name: 'Percentili & Normal CDF', shortDesc: 'Percentil linear dhe probabiliteti normal' },
];

export default function App() {
  const [category, setCategory] = useState<CategoryId>('tvm');
  const [formulaId, setFormulaId] = useState<FormulaId>('fv');

  const [amountInput, setAmountInput] = useState('1000');
  const [rateInput, setRateInput] = useState('8');
  const [periodsInput, setPeriodsInput] = useState('5');

  const [seriesInput, setSeriesInput] = useState('-1000, 300, 400, 500, 600');
  const [populationMode, setPopulationMode] = useState(false);
  const [percentileInput, setPercentileInput] = useState('75');
  const [xValueInput, setXValueInput] = useState('105');
  const [normMeanInput, setNormMeanInput] = useState('100');
  const [normStdInput, setNormStdInput] = useState('15');

  const [copied, setCopied] = useState(false);

  const [history, setHistory] = useState<CalculationRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CalculationRecord[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch {
      // ignoro nëse storage është i bllokuar
    }
  }, [history]);

  const handleSelectCategory = (cat: CategoryId) => {
    setCategory(cat);
    const firstInCat = FORMULAS.find((f) => f.category === cat);
    if (firstInCat) {
      setFormulaId(firstInCat.id);
    }
  };

  const activeFormula = FORMULAS.find((f) => f.id === formulaId) ?? FORMULAS[0];

  const output = useMemo(() => {
    const amt = Number(amountInput) || 0;
    const rate = Number(rateInput) || 0;
    const n = Number(periodsInput) || 0;
    const nums = parseNumberList(seriesInput);

    if (formulaId === 'fv') {
      const res = calcFV(amt, rate, n);
      return {
        resultText: res.toFixed(4),
        summaryText: `FV | PV=${amt}, r=${rate}%, n=${n}`,
        latex: `FV = ${amt}\\left(1 + \\frac{${rate}}{100}\\right)^{${n}} = ${res.toFixed(4)}`,
      };
    }

    if (formulaId === 'pv') {
      const res = calcPV(amt, rate, n);
      return {
        resultText: res.toFixed(4),
        summaryText: `PV | FV=${amt}, r=${rate}%, n=${n}`,
        latex: `PV = \\frac{${amt}}{\\left(1 + \\frac{${rate}}{100}\\right)^{${n}}} = ${res.toFixed(4)}`,
      };
    }

    if (formulaId === 'pmt') {
      const res = calcPMT(amt, rate, n);
      return {
        resultText: res.toFixed(4),
        summaryText: `PMT | PV=${amt}, r=${rate}%, n=${n}`,
        latex: `PMT = ${res.toFixed(4)}`,
      };
    }

    if (formulaId === 'npv') {
      const res = calcNPV(rate, nums);
      return {
        resultText: res.toFixed(4),
        summaryText: `NPV | r=${rate}%, CF=[${nums.join(', ')}]`,
        latex: `NPV = \\sum_{t=0}^{${Math.max(0, nums.length - 1)}} \\frac{CF_t}{(1 + ${(rate / 100).toFixed(4)})^t} = ${res.toFixed(4)}`,
      };
    }

    if (formulaId === 'irr') {
      const irrVal = calcIRR(nums);
      const formatted = irrVal === null ? 'Nuk u gjet IRR në interval' : `${irrVal.toFixed(4)}%`;
      return {
        resultText: formatted,
        summaryText: `IRR | CF=[${nums.join(', ')}]`,
        latex: irrVal === null ? `IRR \\text{ (pa zgjidhje në [-90%, 500%])}` : `IRR \\approx ${irrVal.toFixed(4)}\\%`,
      };
    }

    if (formulaId === 'summary_stats') {
      if (nums.length === 0) {
        return {
          resultText: 'Fut të paktën një vlerë numerike',
          summaryText: 'Statistika | Pa të dhëna',
          latex: `\\bar{x},\\; s^2,\\; s`,
        };
      }
      const st = calcStats(nums, populationMode);
      const varLabel = Number.isFinite(st.variance) ? st.variance.toFixed(4) : 'N/A';
      const stdLabel = Number.isFinite(st.stdDev) ? st.stdDev.toFixed(4) : 'N/A';
      return {
        resultText: `Mes: ${st.mean.toFixed(4)} | Med: ${st.median.toFixed(4)} | ${populationMode ? 'σ' : 's'}: ${stdLabel} | Var: ${varLabel} | Q1: ${st.q1.toFixed(4)} | Q3: ${st.q3.toFixed(4)}`,
        summaryText: `Stats (${populationMode ? 'Pop' : 'Kamp'}, n=${st.n})`,
        latex: `\\bar{x} = ${st.mean.toFixed(4)},\\; \\text{Med} = ${st.median.toFixed(4)},\\; ${populationMode ? '\\sigma' : 's'} = ${stdLabel}`,
      };
    }

    const sorted = [...nums].sort((a, b) => a - b);
    const pVal = Number(percentileInput) || 0;
    const pctRes = sorted.length > 0 ? calcLinearPercentile(sorted, pVal) : NaN;
    const xVal = Number(xValueInput) || 0;
    const mu = Number(normMeanInput) || 0;
    const sigma = Number(normStdInput) || 1;
    const cdf = normalCdf(xVal, mu, sigma);

    const pctStr = Number.isFinite(pctRes) ? pctRes.toFixed(4) : 'N/A';
    const cdfStr = Number.isFinite(cdf) ? `${cdf.toFixed(6)} (${(cdf * 100).toFixed(2)}%)` : 'σ > 0 kërkohet';

    return {
      resultText: `P${pVal}: ${pctStr} | P(X ≤ ${xVal}): ${cdfStr}`,
      summaryText: `P${pVal}=${pctStr}, CDF(${xVal})=${Number.isFinite(cdf) ? cdf.toFixed(4) : 'N/A'}`,
      latex: `P_{${pVal}} = ${pctStr},\\; \\Phi\\left(\\frac{${xVal} - ${mu}}{${sigma}}\\right) = ${Number.isFinite(cdf) ? cdf.toFixed(4) : '\\text{err}'}`,
    };
  }, [
    formulaId,
    amountInput,
    rateInput,
    periodsInput,
    seriesInput,
    populationMode,
    percentileInput,
    xValueInput,
    normMeanInput,
    normStdInput,
  ]);

  const renderedLatex = useMemo(() => {
    try {
      return katex.renderToString(output.latex, { throwOnError: false });
    } catch {
      return output.latex;
    }
  }, [output.latex]);

  const saveCurrentToHistory = () => {
    const entry: CalculationRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      formulaId,
      formulaLabel: activeFormula.name,
      summary: output.summaryText,
      result: output.resultText,
      latex: output.latex,
      createdAt: new Date().toLocaleString(),
    };
    setHistory((prev) => [entry, ...prev].slice(0, 50));
  };

  const copyResult = async () => {
    try {
      await navigator.clipboard.writeText(`${output.summaryText} -> ${output.resultText}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignoro nëse clipboard nuk lejohet
    }
  };

  const exportPdf = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('FinStat Pro - Raport Rezultati', 14, 20);
    doc.setFontSize(11);
    doc.text(`Formula: ${activeFormula.name}`, 14, 34);
    doc.text(`Të dhënat: ${output.summaryText}`, 14, 44);
    doc.text(`Rezultati: ${output.resultText}`, 14, 54);
    doc.text(`Data: ${new Date().toLocaleString()}`, 14, 64);
    doc.save('finstat-pro-raport.pdf');
  };

  const visibleFormulas = FORMULAS.filter((f) => f.category === category);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
              <Calculator className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">FinStat Pro</h1>
              <p className="text-xs sm:text-sm text-slate-400">
                Kalkulator Financiar &amp; Statistikor • Llogaritje lokale
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={copyResult}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-sm"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'U kopjua' : 'Kopjo'}</span>
            </button>
            <button
              onClick={exportPdf}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm"
            >
              <FileDown className="w-4 h-4" />
              <span>Eksporto PDF</span>
            </button>
          </div>
        </header>

        <div className="grid lg:grid-cols-12 gap-6">
          <aside className="lg:col-span-4 space-y-4">
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 space-y-1.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-2 pb-1">
                Kategoritë
              </div>
              <button
                onClick={() => handleSelectCategory('tvm')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-left ${
                  category === 'tvm' ? 'bg-emerald-500 text-slate-950' : 'hover:bg-slate-800 text-slate-300'
                }`}
              >
                <Wallet className="w-4 h-4" />
                <span>Time Value of Money</span>
              </button>
              <button
                onClick={() => handleSelectCategory('cashflow')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-left ${
                  category === 'cashflow'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'hover:bg-slate-800 text-slate-300'
                }`}
              >
                <TrendingUp className="w-4 h-4" />
                <span>
