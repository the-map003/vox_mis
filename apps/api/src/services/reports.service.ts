import { Decimal } from '@prisma/client/runtime/library';
import { prisma } from '../config/database.js';
import {
  buildDateRangeFilter,
  parseDateStart,
  parseDateEnd,
  monthKeyLocal,
  quarterKeyLocal,
  yearKeyLocal,
  formatMonthLabel,
  formatQuarterLabel,
  RECORDED_TRANSACTION_FILTER,
} from '../utils/dateRange.js';

const ZERO = new Decimal(0);

function toDecimal(v: Decimal | null | undefined): Decimal {
  return v ?? ZERO;
}

function toAmount(v: Decimal): number {
  return v.toNumber();
}

function serializeMoneyReport<T extends { total: Decimal }>(items: T[]) {
  return items.map((item) => ({
    ...item,
    total: toAmount(item.total),
  }));
}

export class ReportsService {
  async getFinancialSummary(startDate: string, endDate: string) {
    const dateFilter = { date: buildDateRangeFilter(startDate, endDate) };
    const txBase = { ...dateFilter, ...RECORDED_TRANSACTION_FILTER };

    const [incomeByCategory, expenseByCategory] = await Promise.all([
      prisma.transaction.groupBy({
        by: ['incomeCategoryId'],
        where: { ...txBase, type: 'INCOME' },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      prisma.transaction.groupBy({
        by: ['expenseCategoryId'],
        where: { ...txBase, type: 'EXPENSE' },
        _sum: { amount: true },
        _count: { _all: true },
      }),
    ]);

    const incomeCategoryIds = incomeByCategory
      .map((r) => r.incomeCategoryId)
      .filter(Boolean) as string[];
    const expenseCategoryIds = expenseByCategory
      .map((r) => r.expenseCategoryId)
      .filter(Boolean) as string[];

    const [incomeCategories, expenseCategories] = await Promise.all([
      incomeCategoryIds.length > 0
        ? prisma.incomeCategory.findMany({ where: { id: { in: incomeCategoryIds } } })
        : Promise.resolve([]),
      expenseCategoryIds.length > 0
        ? prisma.expenseCategory.findMany({ where: { id: { in: expenseCategoryIds } } })
        : Promise.resolve([]),
    ]);

    const incomeCatMap = new Map(incomeCategories.map((c) => [c.id, c.name]));
    const expenseCatMap = new Map(expenseCategories.map((c) => [c.id, c.name]));

    const incomeBreakdown = incomeByCategory.map((r) => ({
      categoryId: r.incomeCategoryId,
      categoryName: r.incomeCategoryId ? incomeCatMap.get(r.incomeCategoryId) ?? 'Unknown' : 'Uncategorized',
      total: toDecimal(r._sum.amount),
      transactionCount: r._count._all,
    }));

    const expenseBreakdown = expenseByCategory.map((r) => ({
      categoryId: r.expenseCategoryId,
      categoryName: r.expenseCategoryId ? expenseCatMap.get(r.expenseCategoryId) ?? 'Unknown' : 'Uncategorized',
      total: toDecimal(r._sum.amount),
      transactionCount: r._count._all,
    }));

    const totalIncome = incomeBreakdown.reduce((sum, r) => sum.plus(r.total), ZERO);
    const totalExpenses = expenseBreakdown.reduce((sum, r) => sum.plus(r.total), ZERO);

    return {
      period: { startDate, endDate },
      income: {
        items: serializeMoneyReport(incomeBreakdown),
        total: toAmount(totalIncome),
      },
      expenses: {
        items: serializeMoneyReport(expenseBreakdown),
        total: toAmount(totalExpenses),
      },
      netIncome: toAmount(totalIncome.minus(totalExpenses)),
    };
  }

  async getIncomeStatement(startDate: string, endDate: string) {
    const dateFilter = { date: buildDateRangeFilter(startDate, endDate) };
    const txBase = { ...dateFilter, ...RECORDED_TRANSACTION_FILTER };

    const [incomeTransactions, expenseTransactions] = await Promise.all([
      prisma.transaction.findMany({
        where: { ...txBase, type: 'INCOME' },
        include: { incomeCategory: true },
        orderBy: { date: 'asc' },
      }),
      prisma.transaction.findMany({
        where: { ...txBase, type: 'EXPENSE' },
        include: { expenseCategory: true },
        orderBy: { date: 'asc' },
      }),
    ]);

    const incomeByCategory = new Map<string, { name: string; total: Decimal; count: number }>();
    for (const tx of incomeTransactions) {
      const key = tx.incomeCategoryId ?? '__uncategorized';
      const name = tx.incomeCategory?.name ?? 'Uncategorized';
      const existing = incomeByCategory.get(key) ?? { name, total: ZERO, count: 0 };
      existing.total = existing.total.plus(tx.amount);
      existing.count += 1;
      incomeByCategory.set(key, existing);
    }

    const expenseByCategory = new Map<string, { name: string; total: Decimal; count: number }>();
    for (const tx of expenseTransactions) {
      const key = tx.expenseCategoryId ?? '__uncategorized';
      const name = tx.expenseCategory?.name ?? 'Uncategorized';
      const existing = expenseByCategory.get(key) ?? { name, total: ZERO, count: 0 };
      existing.total = existing.total.plus(tx.amount);
      existing.count += 1;
      expenseByCategory.set(key, existing);
    }

    const incomeItems = [...incomeByCategory.entries()].map(([categoryId, data]) => ({
      categoryId: categoryId === '__uncategorized' ? null : categoryId,
      categoryName: data.name,
      total: data.total,
      transactionCount: data.count,
    }));

    const expenseItems = [...expenseByCategory.entries()].map(([categoryId, data]) => ({
      categoryId: categoryId === '__uncategorized' ? null : categoryId,
      categoryName: data.name,
      total: data.total,
      transactionCount: data.count,
    }));

    const totalIncome = incomeItems.reduce((sum, i) => sum.plus(i.total), ZERO);
    const totalExpenses = expenseItems.reduce((sum, i) => sum.plus(i.total), ZERO);

    return {
      period: { startDate, endDate },
      income: {
        items: incomeItems.map((i) => ({
          ...i,
          total: toAmount(i.total),
        })),
        total: toAmount(totalIncome),
      },
      expenses: {
        items: expenseItems.map((i) => ({
          ...i,
          total: toAmount(i.total),
        })),
        total: toAmount(totalExpenses),
      },
      netIncome: toAmount(totalIncome.minus(totalExpenses)),
    };
  }

  async getContributionsReport(filters: {
    startDate: string;
    endDate: string;
    contributionTypeId?: string;
    status?: string;
  }) {
    const where: Record<string, unknown> = {
      dueDate: buildDateRangeFilter(filters.startDate, filters.endDate),
    };
    if (filters.contributionTypeId) where.contributionTypeId = filters.contributionTypeId;
    if (filters.status) where.status = filters.status;

    const contributions = await prisma.contribution.findMany({
      where,
      include: {
        member: { select: { id: true, firstName: true, lastName: true, memberNumber: true, voicePart: true } },
        contributionType: { select: { id: true, name: true } },
      },
      orderBy: { dueDate: 'desc' },
    });

    const byMember = new Map<
      string,
      {
        member: { id: string; firstName: string; lastName: string; memberNumber: string; voicePart: string | null };
        paid: Decimal;
        pending: Decimal;
        overdue: Decimal;
        waived: Decimal;
        total: Decimal;
        count: number;
        paidCount: number;
        pendingCount: number;
        overdueCount: number;
      }
    >();

    for (const c of contributions) {
      const key = c.memberId;
      const existing = byMember.get(key) ?? {
        member: c.member,
        paid: ZERO,
        pending: ZERO,
        overdue: ZERO,
        waived: ZERO,
        total: ZERO,
        count: 0,
        paidCount: 0,
        pendingCount: 0,
        overdueCount: 0,
      };
      existing.total = existing.total.plus(c.amount);
      existing.count += 1;
      if (c.status === 'PAID') {
        existing.paid = existing.paid.plus(c.amount);
        existing.paidCount += 1;
      } else if (c.status === 'PENDING') {
        existing.pending = existing.pending.plus(c.amount);
        existing.pendingCount += 1;
      } else if (c.status === 'OVERDUE') {
        existing.overdue = existing.overdue.plus(c.amount);
        existing.overdueCount += 1;
      } else if (c.status === 'WAIVED') {
        existing.waived = existing.waived.plus(c.amount);
      }
      byMember.set(key, existing);
    }

    const byType = new Map<string, { name: string; paid: Decimal; total: Decimal; count: number }>();
    for (const c of contributions) {
      const key = c.contributionTypeId;
      const existing = byType.get(key) ?? { name: c.contributionType.name, paid: ZERO, total: ZERO, count: 0 };
      existing.total = existing.total.plus(c.amount);
      existing.count += 1;
      if (c.status === 'PAID') existing.paid = existing.paid.plus(c.amount);
      byType.set(key, existing);
    }

    const totalDue = contributions.reduce((sum, c) => sum.plus(c.amount), ZERO);
    const totalPaid = contributions
      .filter((c) => c.status === 'PAID')
      .reduce((sum, c) => sum.plus(c.amount), ZERO);
    const collectionRate = totalDue.isZero()
      ? new Decimal(0)
      : totalPaid.div(totalDue).times(100).toDecimalPlaces(2);

    return {
      period: { startDate: filters.startDate, endDate: filters.endDate },
      memberBreakdown: [...byMember.values()].map((m) => ({
        member: m.member,
        paid: toAmount(m.paid),
        pending: toAmount(m.pending),
        overdue: toAmount(m.overdue),
        waived: toAmount(m.waived),
        total: toAmount(m.total),
        count: m.count,
        paidCount: m.paidCount,
        pendingCount: m.pendingCount,
        overdueCount: m.overdueCount,
      })),
      typeBreakdown: [...byType.entries()].map(([typeId, data]) => ({
        typeId,
        typeName: data.name,
        paid: toAmount(data.paid),
        total: toAmount(data.total),
        count: data.count,
        collectionRate: toAmount(
          data.total.isZero()
            ? new Decimal(0)
            : data.paid.div(data.total).times(100).toDecimalPlaces(2),
        ),
      })),
      summary: {
        totalDue: toAmount(totalDue),
        totalPaid: toAmount(totalPaid),
        collectionRate: toAmount(collectionRate),
        totalContributions: contributions.length,
      },
    };
  }

  async getAttendanceReport(filters: { startDate: string; endDate: string; eventType?: string }) {
    const eventWhere: Record<string, unknown> = {
      eventDate: buildDateRangeFilter(filters.startDate, filters.endDate),
    };
    if (filters.eventType) eventWhere.type = filters.eventType;

    const events = await prisma.event.findMany({
      where: eventWhere,
      include: {
        attendances: {
          include: {
            member: {
              select: { id: true, firstName: true, lastName: true, memberNumber: true, voicePart: true },
            },
          },
        },
      },
      orderBy: { eventDate: 'desc' },
    });

    const byMember = new Map<
      string,
      {
        member: { id: string; firstName: string; lastName: string; memberNumber: string; voicePart: string | null };
        totalEvents: number;
        attended: number;
      }
    >();

    const byEvent = events.map((evt) => {
      const total = evt.attendances.length;
      const present = evt.attendances.filter((a) => a.present).length;
      return {
        eventId: evt.id,
        title: evt.title,
        type: evt.type,
        date: evt.eventDate,
        totalMembers: total,
        present,
        absent: total - present,
        attendanceRate: total === 0 ? 0 : Math.round((present / total) * 100),
      };
    });

    for (const evt of events) {
      for (const att of evt.attendances) {
        const key = att.memberId;
        const existing = byMember.get(key) ?? { member: att.member, totalEvents: 0, attended: 0 };
        existing.totalEvents += 1;
        if (att.present) existing.attended += 1;
        byMember.set(key, existing);
      }
    }

    const memberBreakdown = [...byMember.values()].map((m) => ({
      ...m,
      attendanceRate: m.totalEvents === 0 ? 0 : Math.round((m.attended / m.totalEvents) * 100),
    }));

    const byVoicePart = new Map<string, { totalEvents: number; attended: number }>();
    for (const m of memberBreakdown) {
      const vp = m.member.voicePart ?? 'UNASSIGNED';
      const existing = byVoicePart.get(vp) ?? { totalEvents: 0, attended: 0 };
      existing.totalEvents += m.totalEvents;
      existing.attended += m.attended;
      byVoicePart.set(vp, existing);
    }

    const voicePartBreakdown = [...byVoicePart.entries()].map(([voicePart, data]) => ({
      voicePart,
      totalEvents: data.totalEvents,
      attended: data.attended,
      attendanceRate: data.totalEvents === 0 ? 0 : Math.round((data.attended / data.totalEvents) * 100),
    }));

    return {
      period: { startDate: filters.startDate, endDate: filters.endDate },
      eventBreakdown: byEvent,
      memberBreakdown,
      voicePartBreakdown,
      summary: {
        totalEvents: events.length,
        averageAttendanceRate:
          byEvent.length === 0
            ? 0
            : Math.round(byEvent.reduce((sum, e) => sum + e.attendanceRate, 0) / byEvent.length),
      },
    };
  }

  async getMemberReport() {
    const voicePartOrder = ['SOPRANO', 'MEZZO_SOPRANO', 'ALTO', 'TENOR', 'BARITONE', 'BASS', 'UNASSIGNED'] as const;

    const [byStatus, byVoicePart, byDepartment, totalMembers, membersRaw] = await Promise.all([
      prisma.member.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.member.groupBy({ by: ['voicePart'], _count: { _all: true } }),
      prisma.member.groupBy({ by: ['departmentId'], _count: { _all: true } }),
      prisma.member.count(),
      prisma.member.findMany({
        select: {
          memberNumber: true,
          firstName: true,
          lastName: true,
          voicePart: true,
          status: true,
          phone: true,
          email: true,
          department: { select: { name: true } },
        },
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      }),
    ]);

    const departmentIds = byDepartment.map((d) => d.departmentId).filter(Boolean) as string[];
    const departments =
      departmentIds.length > 0
        ? await prisma.department.findMany({ where: { id: { in: departmentIds } } })
        : [];
    const deptMap = new Map(departments.map((d) => [d.id, d.name]));

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    const newThisMonth = await prisma.member.count({
      where: { createdAt: { gte: monthStart, lte: monthEnd } },
    });

    const monthsBack = 12;
    const monthlyNew: { month: string; count: number }[] = [];
    for (let i = monthsBack - 1; i >= 0; i--) {
      const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59, 999);
      const count = await prisma.member.count({
        where: { createdAt: { gte: start, lte: end } },
      });
      const label = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}`;
      monthlyNew.push({ month: label, count });
    }

    type MemberListItem = {
      memberNumber: string;
      firstName: string;
      lastName: string;
      voicePart: string;
      status: string;
      phone: string | null;
      email: string | null;
      department: string | null;
    };

    const mapMember = (m: (typeof membersRaw)[number]): MemberListItem => ({
      memberNumber: m.memberNumber,
      firstName: m.firstName,
      lastName: m.lastName,
      voicePart: m.voicePart ?? 'UNASSIGNED',
      status: m.status,
      phone: m.phone,
      email: m.email,
      department: m.department?.name ?? null,
    });

    const byVoiceMap = new Map<string, MemberListItem[]>();
    for (const m of membersRaw) {
      const key = m.voicePart ?? 'UNASSIGNED';
      const row = mapMember(m);
      const list = byVoiceMap.get(key) ?? [];
      list.push(row);
      byVoiceMap.set(key, list);
    }

    const membersByVoicePart = voicePartOrder
      .filter((vp) => byVoiceMap.has(vp))
      .map((voicePart) => ({
        voicePart,
        count: byVoiceMap.get(voicePart)!.length,
        members: byVoiceMap.get(voicePart)!,
      }));

    const allMembers = voicePartOrder.flatMap((vp) => byVoiceMap.get(vp) ?? []);

    return {
      totalMembers,
      newThisMonth,
      byStatus: byStatus.map((s) => ({ status: s.status, count: s._count._all })),
      byVoicePart: byVoicePart.map((v) => ({ voicePart: v.voicePart ?? 'UNASSIGNED', count: v._count._all })),
      byDepartment: byDepartment.map((d) => ({
        departmentId: d.departmentId,
        departmentName: d.departmentId ? deptMap.get(d.departmentId) ?? 'Unknown' : 'Unassigned',
        count: d._count._all,
      })),
      newMembersPerMonth: monthlyNew,
      membersByVoicePart,
      allMembers,
    };
  }

  async getBudgetPerformanceList(startDate: string, endDate: string) {
    const rangeStart = parseDateStart(startDate);
    const rangeEnd = parseDateEnd(endDate);

    const budgets = await prisma.budget.findMany({
      where: {
        startDate: { lte: rangeEnd },
        endDate: { gte: rangeStart },
      },
      include: {
        lines: {
          include: {
            expenseCategory: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { fiscalYear: 'desc' },
    });

    const items = budgets.map((budget) => {
      const allocated = budget.lines.reduce(
        (sum, line) => sum.plus(line.allocatedAmount),
        ZERO,
      );
      const spent = budget.lines.reduce(
        (sum, line) => sum.plus(line.spentAmount),
        ZERO,
      );
      const remaining = allocated.minus(spent);
      const percentUsed = allocated.isZero()
        ? new Decimal(0)
        : spent.div(allocated).times(100).toDecimalPlaces(2);

      return {
        budgetId: budget.id,
        name: budget.name,
        fiscalYear: budget.fiscalYear,
        status: budget.status,
        allocated: toAmount(allocated),
        spent: toAmount(spent),
        remaining: toAmount(remaining),
        percentUsed: toAmount(percentUsed),
      };
    });

    const totalAllocated = items.reduce((sum, b) => sum + b.allocated, 0);
    const totalSpent = items.reduce((sum, b) => sum + b.spent, 0);

    return {
      period: { startDate, endDate },
      items,
      totalAllocated,
      totalSpent,
    };
  }

  async getBudgetPerformance(budgetId: string) {
    const budget = await prisma.budget.findUnique({
      where: { id: budgetId },
      include: {
        lines: {
          include: {
            expenseCategory: { select: { id: true, name: true } },
            transactions: {
              where: { isApproved: true },
              select: { amount: true },
            },
          },
        },
      },
    });

    if (!budget) return null;

    const linePerformance = budget.lines.map((line) => {
      const actualSpent = line.transactions.reduce((sum, tx) => sum.plus(tx.amount), ZERO);
      const allocated = line.allocatedAmount;
      const variance = allocated.minus(actualSpent);
      const utilizationRate = allocated.isZero()
        ? new Decimal(0)
        : actualSpent.div(allocated).times(100).toDecimalPlaces(2);

      return {
        lineId: line.id,
        categoryId: line.expenseCategoryId,
        categoryName: line.expenseCategory.name,
        description: line.description,
        allocated,
        actualSpent,
        variance,
        utilizationRate,
        isOverBudget: actualSpent.greaterThan(allocated),
      };
    });

    const totalAllocated = linePerformance.reduce((sum, l) => sum.plus(l.allocated), ZERO);
    const totalSpent = linePerformance.reduce((sum, l) => sum.plus(l.actualSpent), ZERO);
    const totalVariance = totalAllocated.minus(totalSpent);
    const overallUtilization = totalAllocated.isZero()
      ? new Decimal(0)
      : totalSpent.div(totalAllocated).times(100).toDecimalPlaces(2);

    return {
      budget: {
        id: budget.id,
        name: budget.name,
        fiscalYear: budget.fiscalYear,
        status: budget.status,
        startDate: budget.startDate,
        endDate: budget.endDate,
        totalAmount: budget.totalAmount,
      },
      lines: linePerformance,
      summary: {
        totalAllocated,
        totalSpent,
        totalVariance,
        overallUtilization,
        linesOverBudget: linePerformance.filter((l) => l.isOverBudget).length,
        totalLines: linePerformance.length,
      },
    };
  }

  async getPeriodTables(startDate: string, endDate: string) {
    const dateFilter = buildDateRangeFilter(startDate, endDate);

    const [transactions, contributions, events] = await Promise.all([
      prisma.transaction.findMany({
        where: { date: dateFilter, ...RECORDED_TRANSACTION_FILTER },
        select: { date: true, type: true, amount: true },
      }),
      prisma.contribution.findMany({
        where: { dueDate: dateFilter },
        select: { dueDate: true, amount: true, status: true },
      }),
      prisma.event.findMany({
        where: { eventDate: dateFilter },
        include: { attendances: { select: { present: true } } },
      }),
    ]);

    type FinBucket = { income: Decimal; expenses: Decimal; count: number };
    const finMonthly = new Map<string, FinBucket>();
    const finQuarterly = new Map<string, FinBucket>();
    const finAnnual = new Map<string, FinBucket>();

    const ensureFin = (map: Map<string, FinBucket>, key: string) => {
      if (!map.has(key)) map.set(key, { income: ZERO, expenses: ZERO, count: 0 });
      return map.get(key)!;
    };

    for (const tx of transactions) {
      const d = new Date(tx.date);
      for (const [map, key] of [
        [finMonthly, monthKeyLocal(d)],
        [finQuarterly, quarterKeyLocal(d)],
        [finAnnual, yearKeyLocal(d)],
      ] as const) {
        const b = ensureFin(map, key);
        b.count += 1;
        if (tx.type === 'INCOME') b.income = b.income.plus(tx.amount);
        else b.expenses = b.expenses.plus(tx.amount);
      }
    }

    type ContribBucket = { total: Decimal; paid: Decimal; count: number };
    const contribMonthly = new Map<string, ContribBucket>();
    const contribQuarterly = new Map<string, ContribBucket>();
    const contribAnnual = new Map<string, ContribBucket>();

    const ensureContrib = (map: Map<string, ContribBucket>, key: string) => {
      if (!map.has(key)) map.set(key, { total: ZERO, paid: ZERO, count: 0 });
      return map.get(key)!;
    };

    for (const c of contributions) {
      const d = new Date(c.dueDate);
      for (const map of [contribMonthly, contribQuarterly, contribAnnual]) {
        const key =
          map === contribMonthly
            ? monthKeyLocal(d)
            : map === contribQuarterly
              ? quarterKeyLocal(d)
              : yearKeyLocal(d);
        const b = ensureContrib(map, key);
        b.count += 1;
        b.total = b.total.plus(c.amount);
        if (c.status === 'PAID') b.paid = b.paid.plus(c.amount);
      }
    }

    type AttBucket = { events: number; present: number; slots: number };
    const attMonthly = new Map<string, AttBucket>();
    const attQuarterly = new Map<string, AttBucket>();
    const attAnnual = new Map<string, AttBucket>();

    const ensureAtt = (map: Map<string, AttBucket>, key: string) => {
      if (!map.has(key)) map.set(key, { events: 0, present: 0, slots: 0 });
      return map.get(key)!;
    };

    for (const evt of events) {
      const d = new Date(evt.eventDate);
      const present = evt.attendances.filter((a) => a.present).length;
      const slots = evt.attendances.length;
      for (const map of [attMonthly, attQuarterly, attAnnual]) {
        const key =
          map === attMonthly
            ? monthKeyLocal(d)
            : map === attQuarterly
              ? quarterKeyLocal(d)
              : yearKeyLocal(d);
        const b = ensureAtt(map, key);
        b.events += 1;
        b.present += present;
        b.slots += slots;
      }
    }

    const serializeFin = (map: Map<string, FinBucket>, labelFn: (k: string) => string) =>
      [...map.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, b]) => ({
          periodKey: key,
          label: labelFn(key),
          income: toAmount(b.income),
          expenses: toAmount(b.expenses),
          net: toAmount(b.income.minus(b.expenses)),
          transactionCount: b.count,
        }));

    const serializeContrib = (map: Map<string, ContribBucket>, labelFn: (k: string) => string) =>
      [...map.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, b]) => ({
          periodKey: key,
          label: labelFn(key),
          totalDue: toAmount(b.total),
          totalPaid: toAmount(b.paid),
          collectionRate: b.total.isZero()
            ? 0
            : toAmount(b.paid.div(b.total).times(100).toDecimalPlaces(2)),
          contributionCount: b.count,
        }));

    const serializeAtt = (map: Map<string, AttBucket>, labelFn: (k: string) => string) =>
      [...map.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, b]) => ({
          periodKey: key,
          label: labelFn(key),
          eventCount: b.events,
          attendanceRate: b.slots === 0 ? 0 : Math.round((b.present / b.slots) * 100),
        }));

    return {
      period: { startDate, endDate },
      financial: {
        monthly: serializeFin(finMonthly, formatMonthLabel),
        quarterly: serializeFin(finQuarterly, formatQuarterLabel),
        annual: serializeFin(finAnnual, (k) => k),
      },
      contributions: {
        monthly: serializeContrib(contribMonthly, formatMonthLabel),
        quarterly: serializeContrib(contribQuarterly, formatQuarterLabel),
        annual: serializeContrib(contribAnnual, (k) => k),
      },
      attendance: {
        monthly: serializeAtt(attMonthly, formatMonthLabel),
        quarterly: serializeAtt(attQuarterly, formatQuarterLabel),
        annual: serializeAtt(attAnnual, (k) => k),
      },
    };
  }
}
