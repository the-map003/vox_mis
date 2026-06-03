import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { formatCurrency, formatDate, formatDateTime, formatPercent } from '@/lib/formatters';
import {
  MEMBER_PDF_HEAD,
  memberPdfRow,
  memberTableRow,
  sortMembersForExport,
  voicePartLabel,
} from '@/lib/memberReport';
import type {
  AttendanceReport,
  BudgetPerformance,
  ContributionsReport,
  FinancialSummary,
  IncomeStatement,
  MemberReport,
  PeriodTables,
} from '@/services/reports.service';

export type ReportExportType =
  | 'financial-summary'
  | 'income-statement'
  | 'contributions'
  | 'attendance'
  | 'members'
  | 'budget-performance';

export type ReportExportInput = {
  reportType: ReportExportType;
  reportTitle: string;
  period?: { startDate: string; endDate: string };
  data: unknown;
  periodTables?: PeriodTables | null;
};

const BRAND_RGB: [number, number, number] = [62, 83, 164];
const ORG_NAME = 'Vox Amoris Choir';

function safeFilePart(value: string): string {
  return value.replace(/[^\w-]+/g, '_').replace(/^_+|_+$/g, '') || 'report';
}

function periodLabel(period?: { startDate: string; endDate: string }): string {
  if (!period) return 'All time / snapshot';
  if (period.startDate === period.endDate) {
    return formatDate(period.startDate);
  }
  return `${formatDate(period.startDate)} – ${formatDate(period.endDate)}`;
}

function formatEnumLabel(value: string): string {
  return value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, ' ');
}

function sheetName(name: string): string {
  return name.replace(/[\\/?*[\]:]/g, '').slice(0, 31);
}

function buildFilename(reportType: ReportExportType, ext: string, period?: { startDate: string; endDate: string }) {
  const datePart = period?.endDate ?? new Date().toISOString().slice(0, 10);
  return `${safeFilePart(reportType)}_${datePart}.${ext}`;
}

/* ─── Excel helpers ─── */

function addCoverSheet(
  wb: XLSX.WorkBook,
  title: string,
  period?: { startDate: string; endDate: string },
  summaryRows: (string | number)[][] = [],
) {
  const rows: (string | number)[][] = [
    [ORG_NAME],
    [title],
    [],
    ['Report period', periodLabel(period)],
    ['Generated', formatDateTime(new Date().toISOString())],
    [],
    ...summaryRows,
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 28 }, { wch: 36 }];
  XLSX.utils.book_append_sheet(wb, ws, sheetName('Cover'));
}

function appendJsonSheet(wb: XLSX.WorkBook, name: string, rows: Record<string, unknown>[]) {
  if (rows.length === 0) return;
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, sheetName(name));
}

function appendAoaSheet(wb: XLSX.WorkBook, name: string, data: (string | number)[][]) {
  if (data.length <= 1) return;
  const ws = XLSX.utils.aoa_to_sheet(data);
  XLSX.utils.book_append_sheet(wb, ws, sheetName(name));
}

function appendPeriodTableSheets(wb: XLSX.WorkBook, reportType: ReportExportType, tables: PeriodTables) {
  const fin = tables.financial;
  const contrib = tables.contributions;
  const att = tables.attendance;

  if (reportType === 'financial-summary' || reportType === 'income-statement' || reportType === 'budget-performance') {
    appendJsonSheet(wb, 'Monthly', fin.monthly.map((r) => ({
      Period: r.label,
      Income: r.income,
      Expenses: r.expenses,
      Net: r.net,
      Transactions: r.transactionCount,
    })));
    appendJsonSheet(wb, 'Quarterly', fin.quarterly.map((r) => ({
      Period: r.label,
      Income: r.income,
      Expenses: r.expenses,
      Net: r.net,
      Transactions: r.transactionCount,
    })));
    appendJsonSheet(wb, 'Annual', fin.annual.map((r) => ({
      Period: r.label,
      Income: r.income,
      Expenses: r.expenses,
      Net: r.net,
      Transactions: r.transactionCount,
    })));
  }

  if (reportType === 'contributions') {
    appendJsonSheet(wb, 'Monthly', contrib.monthly.map((r) => ({
      Period: r.label,
      Paid: r.totalPaid,
      Due: r.totalDue,
      'Collection %': r.collectionRate,
      Count: r.contributionCount,
    })));
    appendJsonSheet(wb, 'Quarterly', contrib.quarterly.map((r) => ({
      Period: r.label,
      Paid: r.totalPaid,
      Due: r.totalDue,
      'Collection %': r.collectionRate,
      Count: r.contributionCount,
    })));
    appendJsonSheet(wb, 'Annual', contrib.annual.map((r) => ({
      Period: r.label,
      Paid: r.totalPaid,
      Due: r.totalDue,
      'Collection %': r.collectionRate,
      Count: r.contributionCount,
    })));
  }

  if (reportType === 'attendance') {
    appendJsonSheet(wb, 'Monthly', att.monthly.map((r) => ({
      Period: r.label,
      Events: r.eventCount,
      'Avg attendance %': r.attendanceRate,
    })));
    appendJsonSheet(wb, 'Quarterly', att.quarterly.map((r) => ({
      Period: r.label,
      Events: r.eventCount,
      'Avg attendance %': r.attendanceRate,
    })));
    appendJsonSheet(wb, 'Annual', att.annual.map((r) => ({
      Period: r.label,
      Events: r.eventCount,
      'Avg attendance %': r.attendanceRate,
    })));
  }
}

function buildExcelWorkbook(input: ReportExportInput): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();
  const { reportType, reportTitle, period, data, periodTables } = input;

  switch (reportType) {
    case 'financial-summary': {
      const d = data as FinancialSummary;
      addCoverSheet(wb, reportTitle, period ?? d.period, [
        ['Summary', ''],
        ['Total income', d.totalIncome],
        ['Total expenses', d.totalExpenses],
        ['Net balance', d.netBalance],
      ]);
      appendJsonSheet(
        wb,
        'Income by Category',
        (d.incomeCategories ?? []).map((c) => ({
          Category: c.category,
          Transactions: c.count,
          Total: c.total,
        })),
      );
      appendJsonSheet(
        wb,
        'Expenses by Category',
        (d.expenseCategories ?? []).map((c) => ({
          Category: c.category,
          Transactions: c.count,
          Total: c.total,
        })),
      );
      break;
    }
    case 'income-statement': {
      const d = data as IncomeStatement;
      addCoverSheet(wb, reportTitle, period ?? d.period, [
        ['Total income', d.totalIncome],
        ['Total expenses', d.totalExpenses],
        ['Net income', d.netIncome],
      ]);
      const rows: (string | number)[][] = [['Section', 'Category', 'Amount (RWF)']];
      rows.push(['Revenue', '', '']);
      for (const i of d.incomeItems ?? []) rows.push(['', i.category, i.amount]);
      rows.push(['', 'Total income', d.totalIncome]);
      rows.push(['Expenses', '', '']);
      for (const e of d.expenseItems ?? []) rows.push(['', e.category, e.amount]);
      rows.push(['', 'Total expenses', d.totalExpenses]);
      rows.push(['', 'Net income', d.netIncome]);
      appendAoaSheet(wb, 'Income Statement', rows);
      break;
    }
    case 'contributions': {
      const d = data as ContributionsReport;
      addCoverSheet(wb, reportTitle, period ?? d.period, [
        ['Total paid', d.summary?.totalPaid ?? 0],
        ['Total expected', d.summary?.totalExpected ?? 0],
        ['Collection rate %', d.summary?.collectionRate ?? 0],
      ]);
      appendJsonSheet(
        wb,
        'By Member',
        (d.items ?? []).map((m) => ({
          'Member #': m.memberNumber,
          Name: `${m.firstName} ${m.lastName}`,
          Paid: m.totalPaid,
          Expected: m.totalExpected,
          'Paid count': m.paidCount,
          Pending: m.pendingCount,
          Overdue: m.overdueCount,
        })),
      );
      break;
    }
    case 'attendance': {
      const d = data as AttendanceReport;
      addCoverSheet(wb, reportTitle, period ?? d.period, [
        ['Overall attendance rate %', d.overallRate ?? 0],
        ['Events in period', (d.items ?? []).length],
      ]);
      appendJsonSheet(
        wb,
        'By Event',
        (d.items ?? []).map((e) => ({
          Event: e.eventTitle,
          Type: formatEnumLabel(e.eventType),
          Date: formatDate(e.eventDate),
          Present: e.present,
          Absent: e.absent,
          'Rate %': e.rate,
        })),
      );
      break;
    }
    case 'members': {
      const d = data as MemberReport;
      addCoverSheet(wb, reportTitle, undefined, [
        ['Total members', d.totalMembers ?? 0],
        ['New this month', d.newThisMonth ?? 0],
      ]);
      appendJsonSheet(
        wb,
        'By Status',
        (d.byStatus ?? []).map((s) => ({ Status: formatEnumLabel(s.status), Count: s.count })),
      );
      appendJsonSheet(
        wb,
        'By Voice Part',
        (d.byVoicePart ?? []).map((v) => ({ 'Voice part': voicePartLabel(v.voicePart), Count: v.count })),
      );
      appendJsonSheet(
        wb,
        'By Department',
        (d.byDepartment ?? []).map((dep) => ({ Department: dep.department, Count: dep.count })),
      );
      const sortedAll = sortMembersForExport(d.allMembers ?? []);
      appendJsonSheet(
        wb,
        'All Members',
        sortedAll.map((m, i) => memberTableRow(m, i, m.voicePart)),
      );
      for (const group of d.membersByVoicePart ?? []) {
        appendJsonSheet(
          wb,
          voicePartLabel(group.voicePart),
          group.members.map((m, i) => memberTableRow(m, i)),
        );
      }
      break;
    }
    case 'budget-performance': {
      const d = data as BudgetPerformance;
      addCoverSheet(wb, reportTitle, period ?? d.period, [
        ['Total allocated', d.totalAllocated ?? 0],
        ['Total spent', d.totalSpent ?? 0],
      ]);
      appendJsonSheet(
        wb,
        'Budgets',
        (d.items ?? []).map((b) => ({
          Budget: b.name,
          Allocated: b.allocated,
          Spent: b.spent,
          Remaining: b.remaining,
          '% used': b.percentUsed,
        })),
      );
      break;
    }
  }

  if (periodTables && reportType !== 'members') {
    appendPeriodTableSheets(wb, reportType, periodTables);
  }

  return wb;
}

export function exportReportToExcel(input: ReportExportInput) {
  const wb = buildExcelWorkbook(input);
  const filename = buildFilename(input.reportType, 'xlsx', input.period);
  XLSX.writeFile(wb, filename);
}

/* ─── PDF helpers ─── */

type PdfTable = {
  title: string;
  head: string[];
  body: (string | number)[][];
};

function drawPdfHeader(doc: jsPDF, title: string, period?: { startDate: string; endDate: string }) {
  doc.setFillColor(...BRAND_RGB);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 32, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(ORG_NAME, 14, 14);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(title, 14, 22);
  doc.setFontSize(9);
  doc.text(`Period: ${periodLabel(period)}`, 14, 28);
  doc.setTextColor(40, 40, 40);
}

function drawSummaryBlock(doc: jsPDF, startY: number, rows: [string, string][]) {
  autoTable(doc, {
    startY,
    head: [['Metric', 'Value']],
    body: rows,
    theme: 'plain',
    styles: { fontSize: 9, cellPadding: 2.5 },
    headStyles: { fillColor: BRAND_RGB, textColor: 255, fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 70 }, 1: { halign: 'right' } },
    margin: { left: 14, right: 14 },
  });
  return (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? startY + 20;
}

function drawDataTable(doc: jsPDF, table: PdfTable, startY: number) {
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...BRAND_RGB);
  doc.text(table.title, 14, startY);
  doc.setTextColor(40, 40, 40);

  autoTable(doc, {
    startY: startY + 4,
    head: [table.head],
    body: table.body,
    theme: 'striped',
    styles: { fontSize: 8.5, cellPadding: 2.5, overflow: 'linebreak' },
    headStyles: { fillColor: BRAND_RGB, textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [238, 240, 249] },
    margin: { left: 14, right: 14 },
  });

  return (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? startY + 20;
}

function buildPdfTables(input: ReportExportInput): { summary: [string, string][]; tables: PdfTable[] } {
  const { reportType, data } = input;
  const summary: [string, string][] = [];
  const tables: PdfTable[] = [];

  switch (reportType) {
    case 'financial-summary': {
      const d = data as FinancialSummary;
      summary.push(
        ['Total income', formatCurrency(d.totalIncome)],
        ['Total expenses', formatCurrency(d.totalExpenses)],
        ['Net balance', formatCurrency(d.netBalance)],
      );
      tables.push({
        title: 'Income by category',
        head: ['Category', 'Count', 'Total'],
        body: (d.incomeCategories ?? []).map((c) => [c.category, c.count, formatCurrency(c.total)]),
      });
      tables.push({
        title: 'Expenses by category',
        head: ['Category', 'Count', 'Total'],
        body: (d.expenseCategories ?? []).map((c) => [c.category, c.count, formatCurrency(c.total)]),
      });
      break;
    }
    case 'income-statement': {
      const d = data as IncomeStatement;
      summary.push(
        ['Total income', formatCurrency(d.totalIncome)],
        ['Total expenses', formatCurrency(d.totalExpenses)],
        ['Net income', formatCurrency(d.netIncome)],
      );
      const body: (string | number)[][] = [];
      for (const i of d.incomeItems ?? []) body.push([i.category, formatCurrency(i.amount)]);
      body.push(['Total income', formatCurrency(d.totalIncome)]);
      for (const e of d.expenseItems ?? []) body.push([e.category, formatCurrency(e.amount)]);
      body.push(['Total expenses', formatCurrency(d.totalExpenses)]);
      body.push(['Net income', formatCurrency(d.netIncome)]);
      tables.push({ title: 'Income statement', head: ['Item', 'Amount'], body });
      break;
    }
    case 'contributions': {
      const d = data as ContributionsReport;
      summary.push(
        ['Total paid', formatCurrency(d.summary?.totalPaid ?? 0)],
        ['Total expected', formatCurrency(d.summary?.totalExpected ?? 0)],
        ['Collection rate', formatPercent(d.summary?.collectionRate ?? 0)],
      );
      tables.push({
        title: 'Contributions by member',
        head: ['Member #', 'Name', 'Paid', 'Expected', 'Paid #', 'Pending', 'Overdue'],
        body: (d.items ?? []).map((m) => [
          m.memberNumber,
          `${m.firstName} ${m.lastName}`,
          formatCurrency(m.totalPaid),
          formatCurrency(m.totalExpected),
          m.paidCount,
          m.pendingCount,
          m.overdueCount,
        ]),
      });
      break;
    }
    case 'attendance': {
      const d = data as AttendanceReport;
      summary.push(
        ['Overall rate', formatPercent(d.overallRate ?? 0)],
        ['Events', String((d.items ?? []).length)],
      );
      tables.push({
        title: 'Attendance by event',
        head: ['Event', 'Type', 'Date', 'Present', 'Absent', 'Rate'],
        body: (d.items ?? []).map((e) => [
          e.eventTitle,
          formatEnumLabel(e.eventType),
          formatDate(e.eventDate),
          e.present,
          e.absent,
          formatPercent(e.rate),
        ]),
      });
      break;
    }
    case 'members': {
      const d = data as MemberReport;
      summary.push(
        ['Total members', String(d.totalMembers ?? 0)],
        ['New this month', String(d.newThisMonth ?? 0)],
      );
      tables.push({
        title: 'By status',
        head: ['Status', 'Count'],
        body: (d.byStatus ?? []).map((s) => [formatEnumLabel(s.status), s.count]),
      });
      tables.push({
        title: 'By voice part (counts)',
        head: ['Voice part', 'Count'],
        body: (d.byVoicePart ?? []).map((v) => [voicePartLabel(v.voicePart), v.count]),
      });
      tables.push({
        title: 'By department',
        head: ['Department', 'Count'],
        body: (d.byDepartment ?? []).map((dep) => [dep.department, dep.count]),
      });
      for (const group of d.membersByVoicePart ?? []) {
        tables.push({
          title: `${voicePartLabel(group.voicePart)} (${group.count})`,
          head: MEMBER_PDF_HEAD,
          body: group.members.map((m, i) => memberPdfRow(m, i)),
        });
      }
      break;
    }
    case 'budget-performance': {
      const d = data as BudgetPerformance;
      summary.push(
        ['Total allocated', formatCurrency(d.totalAllocated ?? 0)],
        ['Total spent', formatCurrency(d.totalSpent ?? 0)],
      );
      tables.push({
        title: 'Budget performance',
        head: ['Budget', 'Allocated', 'Spent', 'Remaining', '% used'],
        body: (d.items ?? []).map((b) => [
          b.name,
          formatCurrency(b.allocated),
          formatCurrency(b.spent),
          formatCurrency(b.remaining),
          formatPercent(b.percentUsed),
        ]),
      });
      break;
    }
  }

  if (input.periodTables && reportType !== 'members') {
    const pt = input.periodTables;
    if (reportType === 'financial-summary' || reportType === 'income-statement' || reportType === 'budget-performance') {
      tables.push({
        title: 'Monthly breakdown',
        head: ['Period', 'Income', 'Expenses', 'Net'],
        body: pt.financial.monthly.map((r) => [
          r.label,
          formatCurrency(r.income),
          formatCurrency(r.expenses),
          formatCurrency(r.net),
        ]),
      });
      tables.push({
        title: 'Quarterly breakdown',
        head: ['Period', 'Income', 'Expenses', 'Net'],
        body: pt.financial.quarterly.map((r) => [
          r.label,
          formatCurrency(r.income),
          formatCurrency(r.expenses),
          formatCurrency(r.net),
        ]),
      });
      tables.push({
        title: 'Annual breakdown',
        head: ['Period', 'Income', 'Expenses', 'Net'],
        body: pt.financial.annual.map((r) => [
          r.label,
          formatCurrency(r.income),
          formatCurrency(r.expenses),
          formatCurrency(r.net),
        ]),
      });
    }
    if (reportType === 'contributions') {
      tables.push({
        title: 'Monthly contributions',
        head: ['Period', 'Paid', 'Due', 'Rate'],
        body: pt.contributions.monthly.map((r) => [
          r.label,
          formatCurrency(r.totalPaid),
          formatCurrency(r.totalDue),
          formatPercent(r.collectionRate),
        ]),
      });
    }
    if (reportType === 'attendance') {
      tables.push({
        title: 'Monthly attendance',
        head: ['Period', 'Events', 'Avg rate'],
        body: pt.attendance.monthly.map((r) => [r.label, r.eventCount, formatPercent(r.attendanceRate)]),
      });
    }
  }

  return { summary, tables };
}

export function exportReportToPdf(input: ReportExportInput) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  drawPdfHeader(doc, input.reportTitle, input.period);

  const { summary, tables } = buildPdfTables(input);
  let y = drawSummaryBlock(doc, 38, summary);

  for (const table of tables) {
    const pageHeight = doc.internal.pageSize.getHeight();
    if (y > pageHeight - 40) {
      doc.addPage();
      drawPdfHeader(doc, input.reportTitle, input.period);
      y = 38;
    }
    y = drawDataTable(doc, table, y + 8);
  }

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text(
      `Generated ${formatDateTime(new Date().toISOString())} · Page ${i} of ${pageCount}`,
      14,
      doc.internal.pageSize.getHeight() - 8,
    );
  }

  doc.save(buildFilename(input.reportType, 'pdf', input.period));
}

export function exportReport(format: 'pdf' | 'excel', input: ReportExportInput) {
  if (format === 'pdf') exportReportToPdf(input);
  else exportReportToExcel(input);
}
