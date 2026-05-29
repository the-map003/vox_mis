import type { Response } from 'express';
import { ok } from '../utils/apiResponse.js';
import { ReportsService } from '../services/reports.service.js';
import type { AuthedRequest } from '../middleware/auth.middleware.js';

const service = new ReportsService();

export class ReportsController {
  async financialSummary(req: AuthedRequest, res: Response) {
    const { startDate, endDate } = req.query as { startDate: string; endDate: string };
    const report = await service.getFinancialSummary(startDate, endDate);
    return res.json(ok(report, 'Financial summary'));
  }

  async incomeStatement(req: AuthedRequest, res: Response) {
    const { startDate, endDate } = req.query as { startDate: string; endDate: string };
    const report = await service.getIncomeStatement(startDate, endDate);
    return res.json(ok(report, 'Income statement'));
  }

  async contributions(req: AuthedRequest, res: Response) {
    const { startDate, endDate } = req.query as { startDate: string; endDate: string };
    const filters: { startDate: string; endDate: string; contributionTypeId?: string; status?: string } = {
      startDate,
      endDate,
    };
    if (typeof req.query.contributionTypeId === 'string') filters.contributionTypeId = req.query.contributionTypeId;
    if (typeof req.query.status === 'string') filters.status = req.query.status;
    const report = await service.getContributionsReport(filters);
    return res.json(ok(report, 'Contributions report'));
  }

  async attendance(req: AuthedRequest, res: Response) {
    const { startDate, endDate } = req.query as { startDate: string; endDate: string };
    const filters: { startDate: string; endDate: string; eventType?: string } = {
      startDate,
      endDate,
    };
    if (typeof req.query.eventType === 'string') filters.eventType = req.query.eventType;
    const report = await service.getAttendanceReport(filters);
    return res.json(ok(report, 'Attendance report'));
  }

  async members(_req: AuthedRequest, res: Response) {
    const report = await service.getMemberReport();
    return res.json(ok(report, 'Member report'));
  }

  async periodTables(req: AuthedRequest, res: Response) {
    const { startDate, endDate } = req.query as { startDate: string; endDate: string };
    const report = await service.getPeriodTables(startDate, endDate);
    return res.json(ok(report, 'Period tables'));
  }

  async budgetPerformance(req: AuthedRequest, res: Response) {
    const { budgetId, startDate, endDate } = req.query as {
      budgetId?: string;
      startDate?: string;
      endDate?: string;
    };

    if (budgetId) {
      const report = await service.getBudgetPerformance(budgetId);
      if (!report) return res.status(404).json({ success: false, data: null, message: 'Budget not found' });
      return res.json(ok(report, 'Budget performance'));
    }

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Provide budgetId or startDate and endDate',
      });
    }

    const report = await service.getBudgetPerformanceList(startDate, endDate);
    return res.json(ok(report, 'Budget performance'));
  }
}
