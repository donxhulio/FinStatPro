export type CategoryId = 'tvm' | 'cashflow' | 'stats';

export type FormulaId =
  | 'fv'
  | 'pv'
  | 'pmt'
  | 'npv'
  | 'irr'
  | 'summary_stats'
  | 'percentile_normal';

export interface CalculationRecord {
  id: string;
  formulaId: FormulaId;
  formulaLabel: string;
  summary: string;
  result: string;
  latex: string;
  createdAt: string;
}
