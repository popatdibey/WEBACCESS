import { generateScanPdf } from '../services/reports/pdfGenerator.js';

export const ReportController = {
  async downloadPdf(req, res, next) {
    try {
      const { buffer, filename } = await generateScanPdf(req.params.scanId);
      const disposition = req.query.inline === '1' ? 'inline' : 'attachment';
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `${disposition}; filename="${filename}"`);
      res.setHeader('Content-Length', String(buffer.length));
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).send(buffer);
    } catch (err) {
      next(err);
    }
  },
};
