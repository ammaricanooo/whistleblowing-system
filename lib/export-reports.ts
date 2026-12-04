import { formatBytes } from "@/lib/cloudinary";
import {
  AGENCY_INFO,
  getCategoryLabel,
  REPORT_PRIORITY_META,
  REPORT_STATUS_META,
} from "@/lib/constants";
import type { WbsReport } from "@/types/wbs";

function formatDateId(iso: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function exportReportsToExcel(reports: WbsReport[]) {
  const ExcelJS = (await import("exceljs")).default;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "WBS DP3AP2KB Kota Bogor";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Rekap Laporan WBS", {
    views: [{ state: "frozen", ySplit: 5 }],
  });

  sheet.mergeCells("A1:L1");
  sheet.getCell("A1").value = "PEMERINTAH DAERAH KOTA BOGOR";
  sheet.getCell("A1").font = { name: "Calibri", size: 11, bold: true };

  sheet.mergeCells("A2:L2");
  sheet.getCell("A2").value =
    "DP3AP2KB — REKAPITULASI PENGADUAN WHISTLEBLOWING SYSTEM (WBS)";
  sheet.getCell("A2").font = { name: "Calibri", size: 13, bold: true };

  sheet.mergeCells("A3:L3");
  sheet.getCell("A3").value = `Diekspor pada: ${formatDateId(
    new Date().toISOString()
  )} | Total: ${reports.length} laporan`;
  sheet.getCell("A3").font = {
    name: "Calibri",
    size: 10,
    color: { argb: "FF475569" },
  };

  const headers = [
    "No",
    "Nomor Tiket",
    "Tanggal Lapor",
    "Judul Laporan",
    "Kategori",
    "Unit Kerja Terkait",
    "Pihak Terlapor",
    "Jabatan Terlapor",
    "Identitas Pelapor",
    "Status",
    "Prioritas",
    "Jumlah Bukti",
  ];

  const headerRow = sheet.getRow(5);
  headerRow.values = headers;
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.font = {
      name: "Calibri",
      size: 10,
      bold: true,
      color: { argb: "FFFFFFFF" },
    };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0F172A" },
    };
    cell.alignment = { vertical: "middle", horizontal: "left" };
    cell.border = {
      top: { style: "thin", color: { argb: "FFCBD5E1" } },
      bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
      left: { style: "thin", color: { argb: "FFCBD5E1" } },
      right: { style: "thin", color: { argb: "FFCBD5E1" } },
    };
  });

  reports.forEach((report, idx) => {
    const row = sheet.addRow([
      idx + 1,
      report.ticketNumber,
      formatDateId(report.createdAt),
      report.title,
      getCategoryLabel(report.category),
      report.unitTerkait,
      report.reportedPersonName,
      report.reportedPersonPosition,
      report.isAnonymous
        ? `Anonim (${report.reporterRelation})`
        : `${report.reporterName || "-"} (${report.reporterEmail || "-"})`,
      REPORT_STATUS_META[report.status].label,
      REPORT_PRIORITY_META[report.priority].label,
      report.evidences?.length ?? 0,
    ]);

    row.eachCell((cell) => {
      cell.font = { name: "Calibri", size: 10, color: { argb: "FF0F172A" } };
      cell.alignment = { vertical: "top", wrapText: true };
      cell.border = {
        top: { style: "thin", color: { argb: "FFE2E8F0" } },
        bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
        left: { style: "thin", color: { argb: "FFE2E8F0" } },
        right: { style: "thin", color: { argb: "FFE2E8F0" } },
      };
    });
  });

  const widths = [6, 22, 20, 34, 26, 28, 22, 22, 28, 22, 14, 12];
  widths.forEach((width, i) => {
    sheet.getColumn(i + 1).width = width;
  });

  sheet.autoFilter = {
    from: { row: 5, column: 1 },
    to: { row: 5 + reports.length, column: headers.length },
  };

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  triggerDownload(blob, "Rekap-WBS-DP3AP2KB-Kota-Bogor.xlsx");
}

export async function exportRecapToPdf(reports: WbsReport[]) {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;

  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("PEMERINTAH DAERAH KOTA BOGOR", 14, 15);
  doc.setFontSize(13);
  doc.text(
    "DP3AP2KB — REKAPITULASI PENGADUAN WHISTLEBLOWING SYSTEM (WBS)",
    14,
    21
  );

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Tanggal Cetak: ${formatDateId(new Date().toISOString())}   |   Jumlah Laporan: ${reports.length}`,
    14,
    27
  );
  doc.setTextColor(15, 23, 42);

  autoTable(doc, {
    startY: 32,
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: 8,
      cellPadding: 2.5,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    head: [
      [
        "No",
        "Nomor Tiket",
        "Tanggal",
        "Judul Laporan",
        "Kategori",
        "Unit Terkait",
        "Terlapor",
        "Status",
        "Prioritas",
      ],
    ],
    body: reports.map((r, i) => [
      String(i + 1),
      r.ticketNumber,
      formatDateId(r.createdAt),
      r.title,
      getCategoryLabel(r.category),
      r.unitTerkait,
      `${r.reportedPersonName} (${r.reportedPersonPosition})`,
      REPORT_STATUS_META[r.status].label,
      REPORT_PRIORITY_META[r.priority].label,
    ]),
    didDrawPage: (data) => {
      const pageCount = doc.getNumberOfPages();
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `Dokumen Rahasia — WBS ${AGENCY_INFO.shortName}`,
        14,
        doc.internal.pageSize.getHeight() - 8
      );
      doc.text(
        `Halaman ${data.pageNumber} dari ${pageCount}`,
        doc.internal.pageSize.getWidth() - 40,
        doc.internal.pageSize.getHeight() - 8
      );
    },
  });

  doc.save("Rekap-WBS-DP3AP2KB-Kota-Bogor.pdf");
}

export async function exportSingleReportToPdf(report: WbsReport) {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("PEMERINTAH DAERAH KOTA BOGOR", 14, 15);
  doc.setFontSize(12);
  doc.text(
    "LEMBAR VERIFIKASI LAPORAN WHISTLEBLOWING SYSTEM (WBS)",
    14,
    21
  );
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(AGENCY_INFO.fullName, 14, 26, { maxWidth: pageWidth - 28 });

  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(14, 33, pageWidth - 14, 33);
  doc.setTextColor(15, 23, 42);

  autoTable(doc, {
    startY: 37,
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: 9,
      cellPadding: 2.8,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    columnStyles: {
      0: { cellWidth: 48, fontStyle: "bold", fillColor: [248, 250, 252] },
    },
    body: [
      ["Nomor Tiket", report.ticketNumber],
      ["Tanggal Masuk", formatDateId(report.createdAt)],
      ["Status Penanganan", REPORT_STATUS_META[report.status].label],
      ["Tingkat Prioritas", REPORT_PRIORITY_META[report.priority].label],
      ["Judul Laporan", report.title],
      ["Kategori Pelanggaran", getCategoryLabel(report.category)],
      ["Bidang / Unit Terkait", report.unitTerkait],
      [
        "Identitas Pelapor",
        report.isAnonymous
          ? `Anonim (${report.reporterRelation})`
          : `${report.reporterName || "-"} | ${report.reporterEmail || "-"} ${report.reporterPhone ? `| ${report.reporterPhone}` : ""}`,
      ],
      [
        "Pihak Terlapor",
        `${report.reportedPersonName} (${report.reportedPersonPosition})`,
      ],
      [
        "Waktu & Lokasi",
        `${report.incidentDate} — ${report.incidentLocation}`,
      ],
      ["Estimasi Kerugian", report.estimatedLoss || "Tidak disebutkan"],
    ],
  });

  const afterMetaY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable
      ?.finalY ?? 130;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("URAIAN KRONOLOGI KEJADIAN", 14, afterMetaY + 8);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const splitDesc = doc.splitTextToSize(
    report.description || "-",
    pageWidth - 28
  );
  doc.text(splitDesc, 14, afterMetaY + 14);

  const afterDescY = afterMetaY + 14 + splitDesc.length * 4.5 + 6;

  autoTable(doc, {
    startY: Math.min(afterDescY, 240),
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: 8.5,
      cellPadding: 2.5,
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    head: [["Lampiran Bukti Digital", "Format", "Ukuran"]],
    body:
      report.evidences && report.evidences.length > 0
        ? report.evidences.map((ev) => [
            ev.originalFilename,
            ev.format.toUpperCase(),
            formatBytes(ev.bytes),
          ])
        : [["Tidak ada lampiran bukti digital", "-", "-"]],
  });

  const afterEvidenceY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable
      ?.finalY ?? 200;

  autoTable(doc, {
    startY: afterEvidenceY + 6,
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: 8.5,
      cellPadding: 2.5,
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    head: [["Waktu", "Tahapan / Judul", "Keterangan", "Oleh"]],
    body: report.timeline.map((t) => [
      formatDateId(t.createdAt),
      t.title,
      t.message,
      t.actorLabel,
    ]),
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `RAHASIA — Dokumen Internal Tim Verifikator WBS ${AGENCY_INFO.shortName}`,
      14,
      doc.internal.pageSize.getHeight() - 8
    );
    doc.text(
      `Halaman ${i} dari ${pageCount}`,
      pageWidth - 36,
      doc.internal.pageSize.getHeight() - 8
    );
  }

  doc.save(`Laporan-${report.ticketNumber}.pdf`);
}

export async function exportReceiptToPdf(receipt: {
  ticketNumber: string;
  accessPin: string;
  createdAt: string;
}) {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("PEMERINTAH DAERAH KOTA BOGOR", 14, 16);
  doc.setFontSize(13);
  doc.text("TANDA TERIMA PENGADUAN WHISTLEBLOWING SYSTEM (WBS)", 14, 22);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(AGENCY_INFO.fullName, 14, 28, { maxWidth: pageWidth - 28 });

  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(14, 35, pageWidth - 14, 35);
  doc.setTextColor(15, 23, 42);

  autoTable(doc, {
    startY: 42,
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: 10,
      cellPadding: 4,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
      lineWidth: 0.25,
    },
    columnStyles: {
      0: { cellWidth: 55, fontStyle: "bold", fillColor: [248, 250, 252] },
    },
    body: [
      ["Nomor Tiket Laporan", receipt.ticketNumber],
      ["PIN Akses Rahasia", receipt.accessPin],
      ["Waktu Diterima", formatDateId(receipt.createdAt)],
      ["Status Awal", "Menunggu Verifikasi"],
    ],
  });

  const finalY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable
      ?.finalY ?? 100;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text("CATATAN KERAHASIAAN:", 14, finalY + 12);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const noteLines = doc.splitTextToSize(
    "Simpan Nomor Tiket dan PIN Akses Rahasia ini di tempat yang aman. Demi keamanan, PIN hanya disimpan dalam bentuk hash SHA-256 dan tidak dapat dipulihkan jika hilang. Gunakan kedua kode tersebut pada halaman Lacak Tiket untuk memantau perkembangan pengaduan Anda.",
    pageWidth - 28
  );
  doc.text(noteLines, 14, finalY + 18);

  doc.save(`Tanda-Terima-${receipt.ticketNumber}.pdf`);
}
