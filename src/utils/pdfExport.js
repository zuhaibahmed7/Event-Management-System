import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { BRAND, EVENT_STATUS } from '../config/brand.js';
import { PALETTE } from '../styles/theme.js';
import { formatDate, formatDateTime, formatTimeRange } from './formatters.js';

function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [59, 38, 33];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function getLastTableY(doc, fallbackY) {
  const meta = /** @type {{ lastAutoTable?: { finalY?: number } }} */ (doc);
  return typeof meta.lastAutoTable?.finalY === 'number' ? meta.lastAutoTable.finalY : fallbackY;
}

function toIsoDateOnly(value) {
  if (!value) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return String(value);
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return '';
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function exportAdminArchivePdf({
  data,
  includeAudit = true,
  includeEvents = true,
  statusFilter = 'all',
  dateFrom = '',
  dateTo = '',
  archiveNote = '',
}) {
  if (!data) {
    throw new Error('No archival data available to export.');
  }

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 36;
  const contentWidth = pageWidth - marginX * 2;

  const colors = {
    espressoDeep: hexToRgb(PALETTE.espressoDeep),
    espresso: hexToRgb(PALETTE.espresso),
    burntOrange: hexToRgb(PALETTE.burntOrange),
    deepTeal: hexToRgb(PALETTE.deepTeal),
    cream: hexToRgb(PALETTE.cream),
    creamBase: hexToRgb(PALETTE.creamBaseLight),
    peach: hexToRgb(PALETTE.peach),
    muted: hexToRgb(PALETTE.mauveLightSecondary),
    white: hexToRgb(PALETTE.cardLight),
    border: hexToRgb(PALETTE.mauve),
  };

  const filteredEvents = (data.events || []).filter((ev) => {
    if (statusFilter !== 'all' && ev.status !== statusFilter) return false;
    const evDate = toIsoDateOnly(ev.date);
    if (dateFrom && evDate && evDate < dateFrom) return false;
    if (dateTo && evDate && evDate > dateTo) return false;
    return true;
  });

  const filteredAudit = (data.auditLog || []).filter((entry) => {
    const entryDate = toIsoDateOnly(entry.timestamp);
    if (dateFrom && entryDate && entryDate < dateFrom) return false;
    if (dateTo && entryDate && entryDate > dateTo) return false;
    return true;
  });

  const now = new Date(data.generatedAt || Date.now());
  const dateStamp = toIsoDateOnly(now) || '2026-11-20';
  const refCode = `SIBAU-ARCH-${dateStamp.replace(/-/g, '')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;

  // Top Header Banner (Page 1)
  doc.setFillColor(...colors.espressoDeep);
  doc.rect(0, 0, pageWidth, 86, 'F');
  doc.setFillColor(...colors.burntOrange);
  doc.rect(0, 0, pageWidth, 5, 'F');

  doc.setTextColor(...colors.peach);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(
    `${BRAND.university.toUpperCase()}  ·  DIRECTORATE OF STUDENT AFFAIRS  ·  OFFICIAL ARCHIVE`,
    marginX,
    27
  );

  doc.setTextColor(...colors.cream);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(`${BRAND.name} System Audit Log & Event History`, marginX, 51);

  doc.setTextColor(...colors.cream);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    `${BRAND.university}, ${BRAND.city} · Institutional Record-Keeping Export`,
    marginX,
    69
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(`Ref: ${refCode}`, pageWidth - marginX, 42, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...colors.peach);
  doc.text(`Generated: ${formatDateTime(data.generatedAt)}`, pageWidth - marginX, 58, {
    align: 'right',
  });

  // Metadata Strip
  let cursorY = 104;
  doc.setFillColor(...colors.creamBase);
  doc.setDrawColor(...colors.border);
  doc.roundedRect(marginX, cursorY, contentWidth, archiveNote?.trim() ? 58 : 42, 4, 4, 'FD');

  const scopeParts = [];
  if (includeEvents) {
    scopeParts.push(
      `Event History (${statusFilter === 'all' ? 'All Statuses' : statusFilter})`
    );
  }
  if (includeAudit) {
    scopeParts.push('System Audit Log');
  }
  const dateRangeLabel =
    dateFrom || dateTo
      ? `${dateFrom || 'Start'} to ${dateTo || 'Present'}`
      : 'Full Historical Span';

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...colors.espresso);
  doc.text(
    `Authorized Officer: ${data.generatedBy?.name || 'Administrator'} (${data.generatedBy?.email || BRAND.supportEmail})`,
    marginX + 12,
    cursorY + 16
  );
  doc.text(`Export Scope: ${scopeParts.join(' + ')}`, marginX + 12, cursorY + 31);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...colors.muted);
  doc.text(`Date Filter: ${dateRangeLabel}`, pageWidth - marginX - 12, cursorY + 16, {
    align: 'right',
  });
  doc.text(
    `Included Records: ${includeEvents ? `${filteredEvents.length} events` : '0 events'} · ${includeAudit ? `${filteredAudit.length} audit logs` : '0 audit logs'}`,
    pageWidth - marginX - 12,
    cursorY + 31,
    { align: 'right' }
  );

  if (archiveNote?.trim()) {
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(...colors.espresso);
    doc.text(`Archival Note: ${archiveNote.trim()}`, marginX + 12, cursorY + 47, {
      maxWidth: contentWidth - 24,
    });
    cursorY += 72;
  } else {
    cursorY += 56;
  }

  // Executive Summary Ledger
  const summaryRows = [
    [
      String(filteredEvents.length),
      String(filteredEvents.filter((e) => e.status === EVENT_STATUS.PUBLISHED).length),
      String(filteredEvents.filter((e) => e.status === EVENT_STATUS.COMPLETED).length),
      String(filteredEvents.filter((e) => e.status === EVENT_STATUS.CANCELLED).length),
      String(filteredEvents.filter((e) => e.status === EVENT_STATUS.DRAFT).length),
      String(data.summary?.totalRegistrations ?? 0),
      String(data.summary?.presentCount ?? 0),
      String(filteredAudit.length),
    ],
  ];

  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX, top: 56, bottom: 48 },
    head: [
      [
        'Events in Export',
        'Published',
        'Completed',
        'Cancelled',
        'Draft',
        'Total Registrations',
        'Verified Present',
        'Audit Entries',
      ],
    ],
    body: summaryRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 9,
      cellPadding: 7,
      halign: 'center',
      textColor: colors.espresso,
      lineColor: colors.border,
      lineWidth: 0.5,
    },
    headStyles: {
      fillColor: colors.deepTeal,
      textColor: colors.white,
      fontStyle: 'bold',
      fontSize: 8,
    },
    bodyStyles: {
      fillColor: colors.white,
      fontStyle: 'bold',
      fontSize: 10,
    },
  });

  cursorY = getLastTableY(doc, cursorY + 50) + 22;

  // Section 1: Campus Event History
  if (includeEvents) {
    if (cursorY > pageHeight - 130) {
      doc.addPage();
      cursorY = 58;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...colors.espresso);
    doc.text('1. Campus Event History & Capacity Ledger', marginX, cursorY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...colors.muted);
    doc.text(
      `Showing ${filteredEvents.length} campus event record(s) across ${BRAND.university} venues`,
      marginX,
      cursorY + 14
    );

    const eventBody =
      filteredEvents.length > 0
        ? filteredEvents.map((ev, index) => [
            String(index + 1),
            ev.title || 'Untitled Event',
            ev.categoryName || 'General',
            ev.organizerName || 'Campus Society',
            ev.venueName || 'TBA',
            `${formatDate(ev.date)}\n${formatTimeRange(ev.startTime, ev.endTime)}`,
            `${ev.seatsUsed ?? 0} / ${ev.seatLimit ?? 0}`,
            String(ev.presentCount ?? 0),
            ev.status || 'Draft',
          ])
        : [['—', 'No events match the selected export filter.', '', '', '', '', '', '', '']];

    autoTable(doc, {
      startY: cursorY + 22,
      margin: { left: marginX, right: marginX, top: 56, bottom: 48 },
      head: [
        [
          '#',
          'Event Title',
          'Category',
          'Organizer / Society',
          'Campus Venue',
          'Schedule',
          'Seats Used',
          'Present',
          'Status',
        ],
      ],
      body: eventBody,
      theme: 'striped',
      styles: {
        font: 'helvetica',
        fontSize: 8.2,
        cellPadding: 6,
        textColor: colors.espresso,
        lineColor: colors.border,
        lineWidth: 0.4,
        valign: 'middle',
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: colors.espresso,
        textColor: colors.cream,
        fontStyle: 'bold',
        fontSize: 8,
      },
      alternateRowStyles: {
        fillColor: colors.creamBase,
      },
      columnStyles: {
        0: { cellWidth: 26, halign: 'center' },
        1: { cellWidth: 168, fontStyle: 'bold' },
        2: { cellWidth: 68 },
        3: { cellWidth: 118 },
        4: { cellWidth: 112 },
        5: { cellWidth: 105 },
        6: { cellWidth: 56, halign: 'center' },
        7: { cellWidth: 48, halign: 'center' },
        8: { cellWidth: 69, halign: 'center', fontStyle: 'bold' },
      },
    });

    cursorY = getLastTableY(doc, cursorY + 80) + 24;
  }

  // Section 2: System Audit Log
  if (includeAudit) {
    if (cursorY > pageHeight - 140) {
      doc.addPage();
      cursorY = 58;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...colors.espresso);
    const sectionNum = includeEvents ? '2' : '1';
    doc.text(`${sectionNum}. System Audit Log (Immutable Governance Trail)`, marginX, cursorY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...colors.muted);
    doc.text(
      `Showing ${filteredAudit.length} chronological administrative and organizer action record(s)`,
      marginX,
      cursorY + 14
    );

    const auditBody =
      filteredAudit.length > 0
        ? filteredAudit.map((entry, index) => [
            String(index + 1),
            formatDateTime(entry.timestamp),
            entry.actorName || 'System',
            entry.actorRole || 'Admin',
            entry.action || 'Action',
            entry.target || '—',
            entry.details || '—',
          ])
        : [['—', 'No audit records match the selected date filter.', '', '', '', '', '']];

    autoTable(doc, {
      startY: cursorY + 22,
      margin: { left: marginX, right: marginX, top: 56, bottom: 48 },
      head: [['#', 'Timestamp', 'Actor', 'Role', 'Action', 'Target', 'Details']],
      body: auditBody,
      theme: 'striped',
      styles: {
        font: 'helvetica',
        fontSize: 8.2,
        cellPadding: 6,
        textColor: colors.espresso,
        lineColor: colors.border,
        lineWidth: 0.4,
        valign: 'top',
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: colors.deepTeal,
        textColor: colors.white,
        fontStyle: 'bold',
        fontSize: 8,
      },
      alternateRowStyles: {
        fillColor: colors.creamBase,
      },
      columnStyles: {
        0: { cellWidth: 26, halign: 'center' },
        1: { cellWidth: 110 },
        2: { cellWidth: 100, fontStyle: 'bold' },
        3: { cellWidth: 58 },
        4: { cellWidth: 108, fontStyle: 'bold' },
        5: { cellWidth: 145 },
        6: { cellWidth: 'auto' },
      },
    });
  }

  // Add running headers (pages > 1) and footers across every page
  const totalPages = doc.getNumberOfPages();
  for (let pageNum = 1; pageNum <= totalPages; pageNum += 1) {
    doc.setPage(pageNum);

    if (pageNum > 1) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...colors.espresso);
      doc.text(
        `${BRAND.university} · ${BRAND.name} System Audit Log & Event History`,
        marginX,
        30
      );
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...colors.muted);
      doc.text(`Ref: ${refCode}`, pageWidth - marginX, 30, { align: 'right' });
      doc.setDrawColor(...colors.border);
      doc.setLineWidth(0.6);
      doc.line(marginX, 38, pageWidth - marginX, 38);
    }

    const footerY = pageHeight - 24;
    doc.setDrawColor(...colors.border);
    doc.setLineWidth(0.5);
    doc.line(marginX, footerY - 12, pageWidth - marginX, footerY - 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...colors.muted);
    doc.text(
      `Official Record-Keeping Archive · ${BRAND.university} (${BRAND.supportEmail})`,
      marginX,
      footerY
    );
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...colors.espresso);
    doc.text(`Page ${pageNum} of ${totalPages}`, pageWidth - marginX, footerY, {
      align: 'right',
    });
  }

  const scopeSlug =
    includeAudit && includeEvents
      ? 'audit-and-event-history'
      : includeAudit
        ? 'audit-log'
        : 'event-history';
  const filename = `sibau-${scopeSlug}-${dateStamp}.pdf`;
  doc.save(filename);

  return {
    filename,
    pageCount: totalPages,
    eventCount: includeEvents ? filteredEvents.length : 0,
    auditCount: includeAudit ? filteredAudit.length : 0,
  };
}
