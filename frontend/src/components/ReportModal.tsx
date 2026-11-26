import React, { useState } from 'react';
import { X, FileDown, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import { fetchReport, getExportCsvUrl } from '../services/api';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedZoneName?: string;
}

export const ReportModal: React.FC<ReportModalProps> = ({
  isOpen,
  onClose,
  selectedZoneName
}) => {
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleDownloadCsv = (domain: string = 'all') => {
    window.open(getExportCsvUrl(domain, 1500), '_blank');
  };

  const handleGeneratePdf = async () => {
    try {
      setIsGeneratingPdf(true);
      const report = await fetchReport();
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();

      doc.setFillColor(17, 24, 39);
      doc.rect(0, 0, pageWidth, 28, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(15);
      doc.setFont('helvetica', 'bold');
      doc.text('EcoPulse · Bengaluru Sustainability Audit', 14, 14);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text('Bruhat Bengaluru Mahanagara Palike (BBMP) · ISO 37120 / UN SDG Aligned', 14, 21);

      doc.setTextColor(51, 65, 85);
      doc.setFontSize(9);
      doc.text(`Generated: ${new Date(report.generatedAt).toLocaleString()}`, 14, 36);
      doc.text(`Scope: ${selectedZoneName ? `Ward (${selectedZoneName})` : 'Bengaluru Citywide'}`, 14, 42);

      const kpis = report.citywideKPIs;
      autoTable(doc, {
        startY: 50,
        head: [['Metric', 'Observed Value', 'Benchmark Standard', 'Status']],
        body: [
          ['Overall Sustainability Score', `${kpis.overallScore} / 100`, 'Target >= 80 pts', kpis.overallScore >= 80 ? 'Optimal' : 'Moderate'],
          ['Air Quality Index', `${kpis.airScore} / 100`, 'WHO PM2.5 < 15 µg/m³', 'Monitored'],
          ['Acoustic Compliance', `${kpis.noiseScore} / 100`, 'CPCB Day/Night Limits', 'Monitored'],
          ['Clean Energy & Solar', `${kpis.energyScore} / 100`, 'BESCOM + Rooftop PV', `${kpis.renewableSharePct}% Solar`],
          ['Waste Diversion', `${kpis.wasteScore} / 100`, 'BBMP Segregation Target', `${kpis.wasteDiversionRatePct}% Diverted`]
        ],
        theme: 'striped',
        headStyles: { fillColor: [17, 24, 39], fontSize: 9 },
        styles: { fontSize: 8.5 }
      });

      const currentY = (doc as any).lastAutoTable.finalY + 12;
      const zoneRows = report.zonesSummary.map((z: any) => [
        z.name,
        z.code,
        z.type.toUpperCase(),
        z.population.toLocaleString(),
        z.airCompliance,
        z.noiseThresholds
      ]);

      autoTable(doc, {
        startY: currentY,
        head: [['Ward Name', 'Code', 'Type', 'Population', 'AQI Target', 'CPCB Noise Limits']],
        body: zoneRows,
        theme: 'grid',
        headStyles: { fillColor: [34, 197, 94], fontSize: 8.5 },
        styles: { fontSize: 8 }
      });

      doc.save(`bengaluru_sustainability_report_${Date.now()}.pdf`);
    } catch (e) {
      console.error('Failed to generate PDF:', e);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-white rounded-[24px] border border-slate-200/80 shadow-2xl overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#f4f5f7] text-slate-900 flex items-center justify-center">
              <FileDown className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-semibold text-sm text-slate-900">Export Bengaluru Audit Report</h3>
              <p className="text-[11px] text-slate-400">Executive PDF summary or raw CSV telemetry</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          <div className="p-4 rounded-2xl bg-[#f8f9fb] border border-slate-100 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <FileText className="w-5 h-5 text-slate-700" />
              <div>
                <span className="font-semibold text-xs text-slate-900 block">Executive Audit PDF</span>
                <span className="text-[11px] text-slate-400">Bengaluru ward metrics, SDGs & compliance</span>
              </div>
            </div>
            <button
              onClick={handleGeneratePdf}
              disabled={isGeneratingPdf}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-xl transition-colors flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{isGeneratingPdf ? 'Generating...' : 'Download PDF'}</span>
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-[#f8f9fb] border border-slate-100 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
              <div>
                <span className="font-semibold text-xs text-slate-900 block">Raw Sensor Telemetry (CSV)</span>
                <span className="text-[11px] text-slate-400">Time-series readings across all 4 domains</span>
              </div>
            </div>
            <button
              onClick={() => handleDownloadCsv('all')}
              className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-900 text-xs font-medium rounded-xl border border-slate-200 transition-colors flex items-center gap-1.5"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Download CSV</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
