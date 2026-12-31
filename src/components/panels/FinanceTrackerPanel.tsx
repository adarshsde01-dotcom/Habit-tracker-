import React, { useMemo, useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Plus, SlidersHorizontal, Trash2, Maximize2, Wallet } from 'lucide-react';
import { BentoPanel } from '../BentoPanel';
import { Modal } from '../Modal';
import { useHabitStore } from '../../context/HabitContext';
import {
  CURRENCY_CODES,
  CurrencyCode,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  SAVING_CATEGORIES,
  TransactionType,
} from '../../types/habit';
import { computeFinanceSummary, formatCurrency, validateTransactionInput } from '../../utils/metrics';
import { formatShortDate, getMonthKey } from '../../utils/dateUtils';

interface FinanceTrackerPanelProps {
  expanded?: boolean;
  onExpand?: () => void;
  className?: string;
}

const DONUT_COLORS = ['#C69367', '#9B6B44', '#70492E', '#4F3222', '#8E7866', '#D9B694'];

export function FinanceTrackerPanel({
  expanded = false,
  onExpand,
  className = '',
}: FinanceTrackerPanelProps) {
  const {
    data,
    selectedDateKey,
    addTransaction,
    deleteTransaction,
    updateSettings,
  } = useHabitStore();

  const monthKey = getMonthKey(selectedDateKey);
  const currency = data.settings.currency;
  const budget = data.settings.monthlyBudget;

  const summary = useMemo(
    () => computeFinanceSummary(data.transactions, monthKey, budget),
    [data.transactions, monthKey, budget]
  );

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);

  const [txType, setTxType] = useState<TransactionType>('expense');
  const [txCategory, setTxCategory] = useState<string>('Dining');
  const [txTitle, setTxTitle] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txDate, setTxDate] = useState(selectedDateKey);
  const [formError, setFormError] = useState<string | null>(null);

  const [budgetDraft, setBudgetDraft] = useState(String(budget));
  const [currencyDraft, setCurrencyDraft] = useState<CurrencyCode>(currency);

  const categoriesForType = (type: TransactionType) => {
    if (type === 'income') return INCOME_CATEGORIES;
    if (type === 'saving') return SAVING_CATEGORIES;
    return EXPENSE_CATEGORIES;
  };

  const openTxModal = () => {
    setTxType('expense');
    setTxCategory(EXPENSE_CATEGORIES[0]);
    setTxTitle('');
    setTxAmount('');
    setTxDate(selectedDateKey);
    setFormError(null);
    setTxModalOpen(true);
  };

  const handleTypeChange = (nextType: TransactionType) => {
    setTxType(nextType);
    setTxCategory(categoriesForType(nextType)[0]);
  };

  const handleSaveTx = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateTransactionInput({
      dateKey: txDate,
      type: txType,
      category: txCategory,
      title: txTitle,
      amount: Number(txAmount),
    });
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    await addTransaction(res.value);
    setTxModalOpen(false);
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(budgetDraft);
    if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 1000000) {
      await updateSettings({ monthlyBudget: parsed, currency: currencyDraft });
      setBudgetModalOpen(false);
    }
  };

  const visibleTx = summary.monthTransactions.slice(0, expanded ? 30 : 3);

  return (
    <BentoPanel
      id="section-finance-tracker"
      ariaLabel="Finance Tracker"
      className={`p-5 sm:p-6 ${className}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-4">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-wide text-[#F5EDE5] leading-tight">
            Finance Ledger
          </h2>
          <p className="text-xs text-[#A99A8D] mt-1 tabular-nums">
            {budget === 0
              ? 'No monthly budget set'
              : summary.overBudget
                ? `Over budget by ${formatCurrency(Math.abs(summary.remainingBudget), currency)}`
                : `${formatCurrency(summary.remainingBudget, currency)} left of ${formatCurrency(budget, currency)} budget`}
          </p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              setBudgetDraft(String(budget));
              setCurrencyDraft(currency);
              setBudgetModalOpen(true);
            }}
            aria-label="Edit monthly budget"
            className="btn-subtle w-8 h-8 rounded-lg flex items-center justify-center"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>
          {!expanded && onExpand && (
            <button
              type="button"
              onClick={onExpand}
              aria-label="Open full Finance view"
              className="btn-subtle w-8 h-8 rounded-lg flex items-center justify-center"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={openTxModal}
            aria-label="Add transaction"
            className="btn-bronze inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </button>
        </div>
      </div>

      {/* Income / Expenses / Savings summary */}
      <div className="grid grid-cols-3 gap-2 mb-3.5">
        <div className="inset-well px-3 py-2.5">
          <p className="text-[10px] text-[#A99A8D]">Income</p>
          <p className="font-mono-num text-sm font-semibold text-[#F5EDE5] mt-0.5 truncate">
            {formatCurrency(summary.income, currency)}
          </p>
        </div>
        <div className="inset-well px-3 py-2.5">
          <p className="text-[10px] text-[#A99A8D]">Expenses</p>
          <p className="font-mono-num text-sm font-semibold text-[#D6A276] mt-0.5 truncate">
            {formatCurrency(summary.expenses, currency)}
          </p>
        </div>
        <div className="inset-well px-3 py-2.5">
          <p className="text-[10px] text-[#A99A8D]">Savings</p>
          <p className="font-mono-num text-sm font-semibold text-[#9BC0C4] mt-0.5 truncate">
            {formatCurrency(summary.savings, currency)}
          </p>
        </div>
      </div>

      {/* Budget Progress Bar */}
      <div className="mb-4">
        <div className="flex items-center justify-between text-[11px] text-[#A99A8D] mb-1.5">
          <span>Monthly budget usage</span>
          <span className="font-mono-num text-[#F5EDE5]">{summary.budgetUsedPercent}%</span>
        </div>
        <div
          className="progress-track h-2 rounded-full w-full"
          role="progressbar"
          aria-valuenow={summary.budgetUsedPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Monthly budget progress"
        >
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${summary.budgetUsedPercent}%`,
              background: summary.overBudget
                ? 'linear-gradient(90deg, #8F3F32, #D06C59)'
                : 'linear-gradient(90deg, #6E442A, #CFA074)',
            }}
          />
        </div>
      </div>

      {/* Expense Breakdown */}
      {expanded ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 my-4">
          <div className="inset-well p-4 lg:col-span-5 h-64 flex flex-col">
            <p className="text-xs text-[#A99A8D] mb-2">Expense breakdown</p>
            {summary.breakdown.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-xs text-[#A99A8D]">
                No expenses this month.
              </div>
            ) : (
              <div className="flex-1 min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={summary.breakdown}
                      dataKey="amount"
                      nameKey="category"
                      innerRadius="55%"
                      outerRadius="85%"
                      paddingAngle={3}
                      stroke="none"
                    >
                      {summary.breakdown.map((entry, idx) => (
                        <Cell key={entry.category} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1E1510',
                        borderColor: '#6E4B38',
                        borderRadius: 10,
                        color: '#F5EDE5',
                        fontSize: 12,
                      }}
                      formatter={(val: unknown) => [formatCurrency(Number(val), currency), 'Spent']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
          <div className="inset-well p-4 lg:col-span-7 flex flex-col">
            <p className="text-xs text-[#A99A8D] mb-3">Top categories</p>
            <div className="space-y-2.5 flex-1">
              {summary.breakdown.length === 0 ? (
                <p className="text-xs text-[#A99A8D]">Add an expense to see category shares.</p>
              ) : (
                summary.breakdown.map((item, idx) => (
                  <div key={item.category}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-[#F5EDE5]">{item.category}</span>
                      <span className="font-mono-num text-[#A99A8D]">
                        {formatCurrency(item.amount, currency)} · {item.percent}%
                      </span>
                    </div>
                    <div className="progress-track h-1.5 rounded-full">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${item.percent}%`,
                          backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length],
                        }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        summary.breakdown.length > 0 && (
          <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 mb-3 text-[11px] text-[#A99A8D]">
            {summary.breakdown.slice(0, 3).map((b, idx) => (
              <React.Fragment key={b.category}>
                {idx > 0 && <span aria-hidden="true">·</span>}
                <span className="whitespace-nowrap">
                  <span className="text-[#E5D8CC]">{b.category}</span> {b.percent}%
                </span>
              </React.Fragment>
            ))}
          </div>
        )
      )}

      {/* Recent Transactions */}
      <div className="space-y-2 overflow-y-auto custom-scroll flex-1">
        {visibleTx.length === 0 ? (
          <div className="inset-well p-5 text-center flex flex-col items-center justify-center">
            <div className="w-9 h-9 rounded-xl bg-[#1E1510] border border-[#49352B] flex items-center justify-center mb-2.5 text-[#C69367]">
              <Wallet className="w-4 h-4" />
            </div>
            <p className="text-xs font-medium text-[#F5EDE5]">No transactions yet</p>
            <p className="text-[11px] text-[#A99A8D] mt-1 max-w-[220px]">
              Add your first transaction to track your finances.
            </p>
          </div>
        ) : (
          visibleTx.map((tx) => (
            <div
              key={tx.id}
              className="task-plank rounded-xl px-3 py-2 flex items-center justify-between gap-2.5"
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-[#F5EDE5] truncate">{tx.title}</p>
                <p className="text-[11px] text-[#A99A8D] truncate">
                  {tx.category} · {tx.type === 'income' ? 'Income' : tx.type === 'saving' ? 'Saving' : 'Expense'} · {formatShortDate(tx.dateKey)}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  className={`font-mono-num text-xs font-semibold ${
                    tx.type === 'income'
                      ? 'text-[#E9D7C4]'
                      : tx.type === 'saving'
                        ? 'text-[#9BC0C4]'
                        : 'text-[#D6A276]'
                  }`}
                >
                  {tx.type === 'income' ? '+' : '-'}
                  {formatCurrency(tx.amount, currency)}
                </span>
                <button
                  type="button"
                  onClick={() => void deleteTransaction(tx.id)}
                  aria-label={`Delete transaction "${tx.title}"`}
                  className="btn-subtle w-6 h-6 rounded-md flex items-center justify-center hover:text-[#E28A78]"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add Transaction Modal */}
      <Modal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        title="Add transaction"
        subtitle="Track income, daily expenses, and savings allocations."
      >
        <form onSubmit={(e) => void handleSaveTx(e)} className="space-y-4">
          {formError && (
            <p className="text-xs text-[#F2B1A4] bg-[#4A221A]/60 border border-[#8B4739]/60 rounded-lg px-3 py-2">
              {formError}
            </p>
          )}
          <div className="inset-well grid grid-cols-3 gap-1 p-1 rounded-xl">
            {(['expense', 'income', 'saving'] as TransactionType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => handleTypeChange(t)}
                className={`py-2 rounded-lg text-xs font-medium capitalize transition-colors ${
                  txType === t ? 'bg-[#4B2E23] text-[#F5EDE5]' : 'text-[#A99A8D] hover:text-[#F5EDE5]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <div>
            <label htmlFor="tx-title" className="block text-xs text-[#A99A8D] mb-1.5">
              Description
            </label>
            <input
              id="tx-title"
              type="text"
              value={txTitle}
              onChange={(e) => setTxTitle(e.target.value)}
              placeholder="e.g., Artisanal coffee & lunch"
              maxLength={80}
              className="espresso-input px-3.5 py-2.5 text-sm"
              autoFocus
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="tx-amount" className="block text-xs text-[#A99A8D] mb-1.5">
                Amount ({currency})
              </label>
              <input
                id="tx-amount"
                type="number"
                step="0.01"
                min="0.01"
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                placeholder="0.00"
                className="espresso-input px-3 py-2 text-sm font-mono-num"
              />
            </div>
            <div>
              <label htmlFor="tx-category" className="block text-xs text-[#A99A8D] mb-1.5">
                Category
              </label>
              <select
                id="tx-category"
                value={txCategory}
                onChange={(e) => setTxCategory(e.target.value)}
                className="espresso-input px-3 py-2 text-xs"
              >
                {categoriesForType(txType).map((c) => (
                  <option key={c} value={c} className="bg-[#1A120E]">
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="tx-date" className="block text-xs text-[#A99A8D] mb-1.5">
                Date
              </label>
              <input
                id="tx-date"
                type="date"
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="espresso-input px-3 py-2 text-xs font-mono-num"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTxModalOpen(false)}
              className="btn-espresso px-4 py-2 rounded-xl text-xs font-medium"
            >
              Cancel
            </button>
            <button type="submit" className="btn-bronze px-5 py-2 rounded-xl text-xs font-medium">
              Save transaction
            </button>
          </div>
        </form>
      </Modal>

      {/* Budget & Currency Modal */}
      <Modal
        open={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
        title="Monthly budget & currency"
        subtitle="Adjust your spending limit and preferred display currency."
      >
        <form onSubmit={(e) => void handleSaveBudget(e)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="budget-input" className="block text-xs text-[#A99A8D] mb-1.5">
                Monthly budget
              </label>
              <input
                id="budget-input"
                type="number"
                min={0}
                max={1000000}
                value={budgetDraft}
                onChange={(e) => setBudgetDraft(e.target.value)}
                className="espresso-input px-3.5 py-2.5 text-sm font-mono-num"
              />
            </div>
            <div>
              <label htmlFor="currency-input" className="block text-xs text-[#A99A8D] mb-1.5">
                Currency
              </label>
              <select
                id="currency-input"
                value={currencyDraft}
                onChange={(e) => setCurrencyDraft(e.target.value as CurrencyCode)}
                className="espresso-input px-3.5 py-2.5 text-sm"
              >
                {CURRENCY_CODES.map((code) => (
                  <option key={code} value={code} className="bg-[#1A120E]">
                    {code}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setBudgetModalOpen(false)}
              className="btn-espresso px-4 py-2 rounded-xl text-xs font-medium"
            >
              Cancel
            </button>
            <button type="submit" className="btn-bronze px-5 py-2 rounded-xl text-xs font-medium">
              Save settings
            </button>
          </div>
        </form>
      </Modal>
    </BentoPanel>
  );
}
