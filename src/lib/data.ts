import { Invoice, ExpenseReceipt, FinancialStats, TimeframePeriod } from "@/types";

export function calculateFinancials(
  invoices: Invoice[],
  expenses: ExpenseReceipt[],
  period: TimeframePeriod,
  referenceDate: Date = new Date()
): FinancialStats {
  const refYear = referenceDate.getFullYear();
  const refMonth = referenceDate.getMonth();

  const filteredInvoices = invoices.filter((inv) => {
    const invDate = new Date(inv.dateIssued);
    if (period === "year") return invDate.getFullYear() === refYear;
    if (period === "month")
      return (
        invDate.getFullYear() === refYear && invDate.getMonth() === refMonth
      );
    if (period === "week") {
      const diffTime = Math.abs(referenceDate.getTime() - invDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays <= 7 && invDate <= referenceDate;
    }
    return true;
  });

  const filteredExpenses = expenses.filter((exp) => {
    const expDate = new Date(exp.date);
    if (period === "year") return expDate.getFullYear() === refYear;
    if (period === "month")
      return (
        expDate.getFullYear() === refYear && expDate.getMonth() === refMonth
      );
    if (period === "week") {
      const diffTime = Math.abs(referenceDate.getTime() - expDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays <= 7 && expDate <= referenceDate;
    }
    return true;
  });

  // "Billed earnings" means money actually paid — drafts and unsent
  // invoices aren't earnings yet.
  const grossEarnings = filteredInvoices
    .filter((inv) => inv.status === "paid")
    .reduce((acc, inv) => acc + inv.total, 0);
  const totalSpendings = filteredExpenses.reduce(
    (acc, exp) => acc + exp.grossAmount,
    0
  );
  const netProfit = grossEarnings - totalSpendings;
  const profitMarginPercent =
    grossEarnings > 0 ? Math.round((netProfit / grossEarnings) * 100) : 0;

  // 19% small business Corporation Tax reserve
  const corporationTaxEstimate = netProfit > 0 ? Math.round(netProfit * 0.19) : 0;

  const outstandingAmount = filteredInvoices
    .filter((inv) => inv.status === "sent" || inv.status === "overdue")
    .reduce((acc, inv) => acc + inv.total, 0);

  const paidInvoicesCount = filteredInvoices.filter(
    (inv) => inv.status === "paid"
  ).length;
  const unpaidInvoicesCount = filteredInvoices.filter(
    (inv) => inv.status === "sent" || inv.status === "overdue"
  ).length;

  const materialSpendTotal = filteredExpenses
    .filter((exp) => exp.category === "materials")
    .reduce((acc, exp) => acc + exp.grossAmount, 0);

  const labourRevenueTotal = grossEarnings;
  const materialRatioPercent =
    labourRevenueTotal > 0
      ? Math.round((materialSpendTotal / labourRevenueTotal) * 100)
      : 0;

  return {
    grossEarnings,
    totalSpendings,
    netProfit,
    profitMarginPercent,
    corporationTaxEstimate,
    outstandingAmount,
    paidInvoicesCount,
    unpaidInvoicesCount,
    materialSpendTotal,
    labourRevenueTotal,
    materialRatioPercent,
  };
}
