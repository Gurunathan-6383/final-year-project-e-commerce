const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const pool = require('../config/db');
const { getInvoiceSettings } = require('./invoiceSettings');

const STORAGE_DIR = path.join(__dirname, '..', 'storage', 'invoices');
const ASSETS_DIR = path.join(__dirname, '..', 'assets');
const BACKEND_DIR = path.join(__dirname, '..');

const NAVY = '#161d27';
const ACCENT = '#f97316';
const SLATE = '#64748b';
const INK = '#1e293b';
const LIGHT = '#f1f5f9';
const LINE = '#dbe2ea';

const asNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const money = (value) => `Rs. ${asNumber(value).toLocaleString('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})}`;

const displayValue = (value, fallback = '—') => {
  const text = String(value ?? '').trim();
  return text || fallback;
};

// Snapshots are stored as JSON text. API responses parse them before sending,
// but PDF rendering reads the raw DB row, so parse here as well — otherwise
// every field would silently fall back to '—' in the generated PDF.
const parseSnapshot = (value) => {
  if (!value) return {};
  if (typeof value === 'object') return value;
  try { return JSON.parse(value); } catch { return {}; }
};

const formatDate = (value, withTime = false) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const day = date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  if (!withTime) return day;
  return `${day}, ${date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`;
};

/** Resolve the configured logo (local asset, uploads path, URL or data URI). */
const resolveLogo = async (logo) => {
  const value = String(logo || '').trim();
  if (!value) return null;
  if (/^data:image\//i.test(value)) {
    const comma = value.indexOf(',');
    return comma >= 0 ? Buffer.from(value.slice(comma + 1), 'base64') : null;
  }
  if (/^https?:\/\//i.test(value)) {
    try {
      const response = await fetch(value);
      if (!response.ok) return null;
      const bytes = Buffer.from(await response.arrayBuffer());
      return bytes.length ? bytes : null;
    } catch { return null; }
  }
  const relative = value.replace(/^\/+/, '').replace(/\.\./g, '');
  const candidates = [
    path.join(ASSETS_DIR, relative),
    path.join(BACKEND_DIR, relative),
    path.resolve(relative),
  ];
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return fs.readFileSync(candidate);
    } catch { /* keep trying */ }
  }
  return null;
};

/** Build an immutable snapshot from the stored order — never from live prices. */
const buildSnapshot = async (orderId, db = pool) => {
  const [rows] = await db.execute(
    `SELECT o.id AS order_id, o.order_number, o.amount AS paid_amount,
            o.original_amount AS original_amount, o.discount_amount AS discount_amount,
            o.discount_id AS discount_id, o.discount_name AS discount_name,
            o.discount_type AS discount_type, o.discount_value AS discount_value,
            o.discount_percent AS discount_percent,
            o.status AS order_status, o.created_at AS order_date,
            u.id AS user_id, u.name AS student_name, u.email AS student_email,
            u.phone AS student_phone, u.college AS student_college,
            u.department AS student_department, u.graduation_year,
            p.id AS project_id, p.project_code, p.title AS project_title,
            c.name AS category_name,
            pay.id AS payment_id, pay.transaction_id, pay.payment_method,
            pay.amount AS payment_amount, pay.payment_status,
            pay.verified_at AS payment_verified_at
     FROM orders o
     JOIN users u ON u.id = o.user_id
     JOIN projects p ON p.id = o.project_id
     LEFT JOIN categories c ON c.id = p.category_id
     LEFT JOIN payments pay ON pay.order_id = o.id
     WHERE o.id = ? LIMIT 1`,
    [orderId]
  );
  if (rows.length === 0) throw Object.assign(new Error('Order not found.'), { code: 'ORDER_NOT_FOUND' });
  const row = rows[0];

  if (row.order_status !== 'verified' || row.payment_status !== 'verified') {
    throw Object.assign(new Error('An invoice can only be generated for a verified and paid order.'), {
      code: 'ORDER_NOT_VERIFIED',
    });
  }

  return row;
};

/** INV-YYYY-0001, sequential per year. The unique key is the final guard. */
const nextInvoiceNumber = async (prefix, db = pool) => {
  const year = new Date().getFullYear();
  const safePrefix = String(prefix || 'INV').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10) || 'INV';
  const pattern = `${safePrefix}-${year}-%`;
  const [rows] = await db.execute(
    `SELECT invoice_number FROM invoices WHERE invoice_number LIKE ?
     ORDER BY invoice_number DESC LIMIT 1`,
    [pattern]
  );
  let sequence = 1;
  if (rows.length) {
    const match = String(rows[0].invoice_number).match(/-(\d+)$/);
    if (match) sequence = parseInt(match[1], 10) + 1;
  }
  return `${safePrefix}-${year}-${String(sequence).padStart(4, '0')}`;
};

const compactMoney = (value) => asNumber(value).toLocaleString('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const fitFontSize = (doc, text, maxWidth, startSize, minSize, font = 'Helvetica') => {
  const value = displayValue(text);
  doc.font(font);
  let size = startSize;
  while (size > minSize && doc.fontSize(size).widthOfString(value) > maxWidth) {
    size -= 0.25;
  }
  return doc.fontSize(size);
};

/** Draw the professional invoice layout onto a PDFKit document. */
const drawInvoice = (doc, invoice, logoBuffer) => {
  // Page breaks are controlled by this layout. PDFKit's default bottom margin
  // would auto-page the footer, so disable it for this document.
  doc.options.margin = { top: 36, right: 36, bottom: 0, left: 36 };
  doc.page.margins.bottom = 0;

  const pageWidth = doc.page.width;
  const left = 38;
  const right = pageWidth - 38;
  const width = right - left;
  const contentBottom = doc.page.height - 98;
  const company = parseSnapshot(invoice.company_snapshot || invoice.company);
  const billing = parseSnapshot(invoice.billing_snapshot || invoice.billing);
  const projectData = parseSnapshot(invoice.project_snapshot || invoice.project);

  // The renderer can lay out an item array when one is present; today snapshots
  // contain one project object, so this simply resolves to a single row.
  const projectRows = Array.isArray(projectData)
    ? projectData
    : Array.isArray(projectData.items) ? projectData.items : [projectData];

  const companyName = displayValue(company.invoice_company_name, 'S3PRZ – Research & Publications');
  const companyEmail = displayValue(company.invoice_company_email, '');
  const companyPhone = displayValue(company.invoice_company_phone, '');
  const companyWebsite = displayValue(company.invoice_company_website, '');
  const companyAddress = displayValue(company.invoice_company_address, '');
  const orderNumber = displayValue(invoice.order_number || (invoice.order_id ? `#${invoice.order_id}` : null));
  const paymentStatus = displayValue(invoice.payment_status, 'PAID');

  const drawLogoChip = (x, y, chipWidth, chipHeight, logoWidth) => {
    doc.roundedRect(x, y, chipWidth, chipHeight, 5).fill('#ffffff');
    if (!logoBuffer) return x + chipWidth + 12;
    try {
      doc.image(logoBuffer, x + (chipWidth - logoWidth) / 2, y + (chipHeight - logoWidth * 128 / 367) / 2, {
        width: logoWidth,
      });
    } catch { /* logo is optional */ }
    return x + chipWidth + 12;
  };

  const drawFullHeader = () => {
    doc.rect(0, 0, pageWidth, 96).fill(NAVY);
    doc.rect(0, 94, pageWidth, 3).fill(ACCENT);

    const textX = drawLogoChip(left, 17, 82, 34, 66);
    const badgeWidth = 116;
    const textWidth = right - badgeWidth - textX - 16;

    fitFontSize(doc, companyName, textWidth, 13.5, 10, 'Helvetica-Bold');
    doc.fillColor('#ffffff').text(companyName, textX, 18, { width: textWidth, height: 18 });

    const contact = [companyEmail, companyPhone, companyWebsite].filter(Boolean).join('  •  ');
    doc.font('Helvetica').fontSize(7.5).fillColor('#d5dde8')
      .text(contact, textX, 39, { width: textWidth, height: 12 });
    if (companyAddress) {
      doc.font('Helvetica').fontSize(7.2).fillColor('#b8c4d4')
        .text(companyAddress, textX, 53, { width: textWidth, height: 30, lineGap: 1 });
    }

    doc.roundedRect(right - badgeWidth, 18, badgeWidth, 48, 6).fill('#ffffff');
    doc.fillColor(ACCENT).font('Helvetica-Bold').fontSize(7)
      .text('TAX INVOICE', right - badgeWidth + 8, 28, { width: badgeWidth - 16, align: 'center' });
    fitFontSize(doc, invoice.invoice_number, badgeWidth - 16, 9.5, 7.5, 'Helvetica-Bold');
    doc.fillColor(NAVY).text(invoice.invoice_number, right - badgeWidth + 8, 45, {
      width: badgeWidth - 16, align: 'center',
    });
  };

  const drawCompactHeader = () => {
    doc.rect(0, 0, pageWidth, 64).fill(NAVY);
    doc.rect(0, 62, pageWidth, 3).fill(ACCENT);

    const textX = drawLogoChip(left, 14, 60, 28, 48);
    fitFontSize(doc, companyName, 300, 10.5, 8.5, 'Helvetica-Bold');
    doc.fillColor('#ffffff').text(companyName, textX, 16, { width: 300, height: 14 });
    doc.font('Helvetica').fontSize(7.2).fillColor('#cbd5e1')
      .text('INVOICE  •  CONTINUED', textX, 36, { width: 260 });

    fitFontSize(doc, invoice.invoice_number, 160, 9, 7, 'Helvetica-Bold');
    doc.fillColor('#ffffff').text(invoice.invoice_number, right - 160, 26, {
      width: 160, align: 'right',
    });
  };

  const drawFooter = (pageNumber) => {
    const footerY = doc.page.height - 78;
    doc.moveTo(left, footerY).lineTo(right, footerY).strokeColor(LINE).lineWidth(0.8).stroke();

    doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(8.5)
      .text('Thank you for choosing S3PRZ – Research & Publications.', left, footerY + 11, {
        width, align: 'center',
      });

    const footerContact = [companyName, companyEmail, companyPhone, companyWebsite]
      .filter(Boolean).join('   |   ');
    fitFontSize(doc, footerContact, width - 80, 7.4, 6.2, 'Helvetica');
    doc.fillColor(SLATE).text(footerContact, left + 40, footerY + 27, {
      width: width - 80, align: 'center',
    });

    doc.font('Helvetica').fontSize(6.4).fillColor('#94a3b8')
      .text('This is a computer-generated invoice for a verified payment.', left, footerY + 43, {
        width: width - 90, align: 'center',
      });
    doc.font('Helvetica').fontSize(6.4).fillColor('#94a3b8')
      .text(`Page ${pageNumber}`, right - 70, footerY + 43, { width: 70, align: 'right' });
  };

  const drawSectionLabel = (label, y) => {
    doc.rect(left, y + 1, 3, 10).fill(ACCENT);
    doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(9)
      .text(label.toUpperCase(), left + 10, y, { width: width - 10 });
    return y + 17;
  };

  const drawInfoCell = (label, value, x, y, cellWidth) => {
    doc.font('Helvetica-Bold').fontSize(6.7).fillColor(SLATE)
      .text(label.toUpperCase(), x, y, { width: cellWidth, lineGap: 1 });
    fitFontSize(doc, value, cellWidth, 8.8, 7, 'Helvetica-Bold');
    doc.fillColor(label === 'Payment status' ? ACCENT : NAVY)
      .text(displayValue(value), x, y + 12, { width: cellWidth, height: 30, lineGap: 1 });
  };

  const drawInfoCard = (y) => {
    const cardHeight = 82;
    const innerX = left + 14;
    const innerWidth = width - 28;
    doc.roundedRect(left, y, width, cardHeight, 7).fill(LIGHT);
    doc.rect(left, y, 4, cardHeight).fill(ACCENT);

    const topRow = [
      { label: 'Invoice number', value: invoice.invoice_number, weight: 1 },
      { label: 'Invoice date', value: formatDate(invoice.invoice_date), weight: 1 },
      { label: 'Order number', value: orderNumber, weight: 1.25 },
      { label: 'Order date', value: formatDate(invoice.order_date), weight: 1 },
    ];
    const bottomRow = [
      { label: 'Payment method', value: displayValue(invoice.payment_method), weight: 1 },
      { label: 'Transaction / payment reference', value: displayValue(invoice.transaction_id), weight: 1.85 },
      { label: 'Payment status', value: paymentStatus, weight: 1 },
    ];

    const drawRow = (cells, rowY) => {
      const totalWeight = cells.reduce((sum, cell) => sum + cell.weight, 0);
      let cellX = innerX;
      cells.forEach((cell, index) => {
        const cellWidth = innerWidth * cell.weight / totalWeight;
        drawInfoCell(cell.label, cell.value, cellX, rowY, cellWidth - 12);
        if (index < cells.length - 1) {
          doc.moveTo(cellX + cellWidth, rowY - 4).lineTo(cellX + cellWidth, rowY + 38)
            .strokeColor(LINE).lineWidth(0.6).stroke();
        }
        cellX += cellWidth;
      });
    };

    drawRow(topRow, y + 14);
    doc.moveTo(innerX, y + 44).lineTo(innerX + innerWidth, y + 44)
      .strokeColor(LINE).lineWidth(0.6).stroke();
    drawRow(bottomRow, y + 53);
    return y + cardHeight;
  };

  const drawLabeledLine = (label, value, x, y, valueWidth) => {
    doc.font('Helvetica-Bold').fontSize(6.7).fillColor(SLATE)
      .text(label.toUpperCase(), x, y, { width: 58, lineGap: 1 });
    fitFontSize(doc, value, valueWidth - 66, 8.2, 6.8, 'Helvetica');
    doc.fillColor(INK).text(displayValue(value), x + 66, y, {
      width: valueWidth - 66, lineGap: 1,
    });
    return Math.max(12, doc.heightOfString(displayValue(value), {
      width: valueWidth - 66, lineGap: 1,
    })) + 5;
  };

  const drawBillingPanels = (y) => {
    const gap = 14;
    const panelWidth = (width - gap) / 2;
    const valueWidth = panelWidth - 30;

    const billLines = [
      ['Email', billing.student_email],
      ['Phone', billing.student_phone],
      billing.student_college ? ['College', billing.student_college] : null,
      (billing.student_department || billing.graduation_year)
        ? ['Department', [billing.student_department, billing.graduation_year].filter(Boolean).join(' · ')]
        : null,
      billing.billing_address ? ['Address', billing.billing_address] : null,
    ].filter(Boolean);

    const paymentLines = [
      ['Order no.', orderNumber],
      ['Order date', formatDate(invoice.order_date)],
      ['Status', paymentStatus],
      ['Method', displayValue(invoice.payment_method)],
      ['Reference', displayValue(invoice.transaction_id)],
    ];

    const measureLines = (lines) => lines.reduce((sum, [, value]) => (
      sum + Math.max(13, doc.font('Helvetica').fontSize(8.2).heightOfString(displayValue(value), {
        width: valueWidth - 66, lineGap: 1,
      })) + 5
    ), 0);
    const panelHeight = Math.max(
      150,
      60 + measureLines(billLines),
      44 + measureLines(paymentLines)
    );

    const drawPanel = (x, title, lines) => {
      doc.roundedRect(x, y, panelWidth, panelHeight, 7).fill('#ffffff');
      doc.roundedRect(x, y, panelWidth, panelHeight, 7).stroke(LINE);
      doc.rect(x, y, 4, panelHeight).fill(ACCENT);

      doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(9.5)
        .text(title, x + 16, y + 14, { width: panelWidth - 32 });

      if (title === 'BILL TO') {
        doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(11)
          .text(displayValue(billing.student_name), x + 16, y + 31, {
            width: panelWidth - 32,
          });
      }

      let lineY = y + (title === 'BILL TO' ? 50 : 34);
      lines.forEach(([label, value]) => {
        lineY += drawLabeledLine(label, value, x + 14, lineY, valueWidth);
      });
    };

    drawPanel(left, 'BILL TO', billLines);
    drawPanel(right - panelWidth, 'PAYMENT DETAILS', paymentLines);
    return y + panelHeight;
  };

  const columns = [
    { label: 'S.No.', width: 24, align: 'left' },
    { label: 'Project Name', width: 124, align: 'left' },
    { label: 'Project ID', width: 54, align: 'left' },
    { label: 'Category / Domain', width: 68, align: 'left' },
    { label: 'Qty', width: 28, align: 'center' },
    { label: 'Unit Price', width: 66, align: 'right' },
    { label: 'Discount', width: 54, align: 'right' },
    { label: 'Tax', width: 48, align: 'right' },
    { label: 'Amount', width: 53, align: 'right' },
  ];
  let columnX = left;
  columns.forEach((column) => {
    column.x = columnX;
    columnX += column.width;
  });

  const tableCells = (project, index) => {
    const single = projectRows.length === 1;
    const zeroAsDash = (value) => (asNumber(value) > 0 ? compactMoney(value) : '—');
    return [
      String(index + 1),
      displayValue(project.project_title),
      displayValue(project.project_code || (project.project_id ? `#${project.project_id}` : null)),
      displayValue(project.category_name || project.domain_name),
      displayValue(project.quantity ?? 1),
      compactMoney(project.unit_price ?? (single ? invoice.subtotal : 0)),
      zeroAsDash(project.discount ?? (single ? invoice.discount : 0)),
      zeroAsDash(project.tax_amount ?? (single ? invoice.tax_amount : 0)),
      compactMoney(project.line_total ?? (single ? invoice.total_amount : 0)),
    ];
  };

  const measureRow = (cells) => {
    doc.font('Helvetica').fontSize(8);
    const cellHeights = columns.map((column, index) => doc.heightOfString(cells[index], {
      width: column.width - 8, lineGap: 2,
    }));
    return Math.max(58, Math.max(...cellHeights) + 18);
  };

  const drawTableHeader = (y) => {
    doc.rect(left, y, width, 26).fill(NAVY);
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(7.1);
    columns.forEach((column) => {
      doc.text(column.label, column.x + 4, y + 8, {
        width: column.width - 8, align: column.align, lineGap: 1,
      });
    });
    return y + 26;
  };

  const drawTableRow = (cells, y, rowHeight, index) => {
    doc.rect(left, y, width, rowHeight).fill(index % 2 === 0 ? '#ffffff' : '#f8fafc');

    columns.forEach((column, cellIndex) => {
      const isName = cellIndex === 1;
      doc.font(isName ? 'Helvetica-Bold' : 'Helvetica').fontSize(isName ? 8.2 : 7.8);
      const textHeight = doc.heightOfString(cells[cellIndex], {
        width: column.width - 8, lineGap: 2,
      });
      doc.fillColor(isName ? NAVY : INK).text(cells[cellIndex], column.x + 4,
        y + Math.max(7, (rowHeight - textHeight) / 2), {
          width: column.width - 8, align: column.align, lineGap: 2,
        });
    });

    const bottom = y + rowHeight;
    doc.strokeColor(LINE).lineWidth(0.6);
    doc.moveTo(left, bottom).lineTo(right, bottom).stroke();
    doc.moveTo(left, y).lineTo(left, bottom).stroke();
    doc.moveTo(right, y).lineTo(right, bottom).stroke();
    columns.slice(1).forEach((column) => {
      doc.moveTo(column.x, y).lineTo(column.x, bottom).stroke();
    });
  };

  const drawSummary = (y) => {
    const summaryWidth = 252;
    const summaryHeight = 176;
    const gap = 16;
    const confirmWidth = width - summaryWidth - gap;
    const summaryX = right - summaryWidth;

    // Payment confirmation panel -------------------------------------------
    doc.roundedRect(left, y, confirmWidth, summaryHeight, 7).fill(LIGHT);
    doc.rect(left, y, 4, summaryHeight).fill(ACCENT);
    doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(9.5)
      .text('PAYMENT CONFIRMATION', left + 18, y + 19, { width: confirmWidth - 36 });

    doc.roundedRect(left + 18, y + 40, 62, 23, 5).fill(NAVY);
    doc.fillColor(ACCENT).font('Helvetica-Bold').fontSize(9)
      .text(paymentStatus, left + 18, y + 47, { width: 62, align: 'center' });

    let confirmY = y + 79;
    [
      ['Verified on', formatDate(invoice.payment_verified_at, true)],
      ['Reference', displayValue(invoice.transaction_id)],
      ['Order number', orderNumber],
    ].forEach(([label, value]) => {
      const height = drawLabeledLine(label, value, left + 18, confirmY, confirmWidth - 36);
      confirmY += Math.max(height, 17) + 5;
    });

    // Totals panel ----------------------------------------------------------
    doc.roundedRect(summaryX, y, summaryWidth, summaryHeight, 7).fill('#ffffff');
    doc.roundedRect(summaryX, y, summaryWidth, summaryHeight, 7).stroke(LINE);

    doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(9.5)
      .text('INVOICE SUMMARY', summaryX + 16, y + 15, { width: summaryWidth - 32 });

    let summaryY = y + 36;
    const summaryLines = [
      ['Subtotal', money(invoice.subtotal)],
      ['Discount', asNumber(invoice.discount) > 0 ? money(invoice.discount) : '—'],
      asNumber(invoice.tax_amount) > 0
        ? [`${displayValue(invoice.tax_name, 'Tax')} (${asNumber(invoice.tax_percent)}%)`, money(invoice.tax_amount)]
        : ['Tax / GST', 'Not applicable'],
    ];
    summaryLines.forEach(([label, value]) => {
      doc.font('Helvetica').fontSize(8.2).fillColor(SLATE)
        .text(label, summaryX + 16, summaryY, { width: summaryWidth - 120 });
      doc.font('Helvetica').fontSize(8.2).fillColor(INK)
        .text(value, summaryX + 16, summaryY, { width: summaryWidth - 32, align: 'right' });
      summaryY += 17;
    });

    summaryY += 3;
    doc.rect(summaryX + 12, summaryY, summaryWidth - 24, 34).fill(NAVY);
    doc.rect(summaryX + 12, summaryY, 3, 34).fill(ACCENT);
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(9.5)
      .text('GRAND TOTAL', summaryX + 22, summaryY + 11, { width: summaryWidth - 130 });
    fitFontSize(doc, money(invoice.total_amount), 110, 12, 9.5, 'Helvetica-Bold');
    doc.fillColor('#fb923c').text(money(invoice.total_amount), summaryX + summaryWidth - 120,
      summaryY + 9, { width: 108, align: 'right' });

    summaryY += 48;
    [
      ['Amount paid', money(invoice.total_amount)],
      ['Balance due', money(0)],
    ].forEach(([label, value]) => {
      doc.font('Helvetica').fontSize(8.2).fillColor(SLATE)
        .text(label, summaryX + 16, summaryY, { width: summaryWidth - 120 });
      doc.font('Helvetica-Bold').fontSize(8.2).fillColor(NAVY)
        .text(value, summaryX + 16, summaryY, { width: summaryWidth - 32, align: 'right' });
      summaryY += 17;
    });

    return y + summaryHeight;
  };

  let pageNumber = 1;
  let y;

  const addContinuationPage = (sectionLabel) => {
    drawFooter(pageNumber);
    doc.addPage();
    pageNumber += 1;
    drawCompactHeader();
    y = drawSectionLabel(sectionLabel, 86);
  };

  // First page --------------------------------------------------------------
  drawFullHeader();
  y = drawSectionLabel('Invoice details', 110);
  y = drawInfoCard(y) + 24;
  y = drawSectionLabel('Billing & payment', y);
  y = drawBillingPanels(y) + 25;
  y = drawSectionLabel('Project details', y);
  y = drawTableHeader(y) + 6;

  projectRows.forEach((project, index) => {
    const cells = tableCells(project, index);
    const rowHeight = measureRow(cells);
    if (y + rowHeight > contentBottom) {
      addContinuationPage('Project details (continued)');
      y = drawTableHeader(y) + 6;
    }
    drawTableRow(cells, y, rowHeight, index);
    y += rowHeight;
  });

  const appliedCampaign = projectRows.find((item) => item.discount_name)?.discount_name;
  if (appliedCampaign) {
    if (y + 24 + 38 + 176 > contentBottom) {
      addContinuationPage('Invoice summary');
    } else {
      y += 10;
    }
    doc.roundedRect(left, y, width, 24, 6).fill('#fff7ed');
    doc.rect(left, y, 3, 24).fill(ACCENT);
    doc.fillColor('#9a3412').font('Helvetica-Bold').fontSize(8)
      .text(`APPLIED OFFER: ${appliedCampaign}`, left + 12, y + 8, { width: width - 24 });
    y += 38;
  }

  if (y + 176 > contentBottom) {
    addContinuationPage('Invoice summary');
  } else {
    y += 24;
  }
  drawSummary(y);
  drawFooter(pageNumber);
};

/** Render an invoice record to a PDF buffer using its stored snapshots. */
const renderInvoicePdf = async (invoice) => {
  const logoBuffer = await resolveLogo(parseSnapshot(invoice.company_snapshot || invoice.company).invoice_company_logo);
  const doc = new PDFDocument({
    size: 'A4',
    margin: 36,
    info: {
      Title: `Invoice ${invoice.invoice_number}`,
      Author: (invoice.company_snapshot || {}).invoice_company_name || 'S3PRZ',
      Subject: 'Paid invoice for verified project purchase',
    },
  });
  const chunks = [];
  const finished = new Promise((resolve, reject) => {
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });
  drawInvoice(doc, invoice, logoBuffer);
  doc.end();
  return finished;
};

/** PDF buffer for an existing invoice, regenerating from its snapshot if needed. */
const getInvoicePdf = async (invoice, db = pool) => {
  if (invoice.pdf_path) {
    try {
      if (fs.existsSync(invoice.pdf_path)) return fs.readFileSync(invoice.pdf_path);
    } catch { /* regenerate below */ }
  }
  const pdf = await renderInvoicePdf(invoice);
  fs.mkdirSync(STORAGE_DIR, { recursive: true });
  const filePath = path.join(STORAGE_DIR, `${invoice.invoice_number}.pdf`);
  fs.writeFileSync(filePath, pdf);
  await db.execute('UPDATE invoices SET pdf_path = ? WHERE id = ?', [filePath, invoice.id]);
  return pdf;
};

/**
 * Idempotently create the invoice for one verified order. Safe to call on
 * every verification/re-verify or page load: an existing invoice is returned
 * unchanged and no second PDF is ever generated.
 */
const ensureInvoiceForOrder = async (orderId, db = pool) => {
  const [existing] = await db.execute('SELECT * FROM invoices WHERE order_id = ? LIMIT 1', [orderId]);
  if (existing.length) return existing[0];

  const snapshot = await buildSnapshot(orderId, db);
  const settings = await getInvoiceSettings(db);

  const total = asNumber(snapshot.paid_amount);
  const discountAmount = Math.max(0, asNumber(snapshot.discount_amount));
  const originalAmount = asNumber(snapshot.original_amount) || total;
  const rate = asNumber(settings.invoice_tax_percent);
  const taxEnabled = String(settings.invoice_tax_enabled) === '1' && rate > 0;
  const taxAmount = taxEnabled ? Math.round((total * rate / (100 + rate)) * 100) / 100 : 0;
  // Subtotal + (-discount) + tax always reconciles to the amount actually
  // paid. For older orders (discount = 0) this is identical to the old formula.
  const subtotal = Math.round((total - taxAmount + discountAmount) * 100) / 100;

  const billingSnapshot = {
    user_id: snapshot.user_id,
    student_name: snapshot.student_name,
    student_email: snapshot.student_email,
    student_phone: snapshot.student_phone,
    student_college: snapshot.student_college,
    student_department: snapshot.student_department,
    graduation_year: snapshot.graduation_year,
    billing_address: null, // No address column exists on users; never invent one.
  };
  const projectSnapshot = {
    project_id: snapshot.project_id,
    project_code: snapshot.project_code,
    project_title: snapshot.project_title,
    category_name: snapshot.category_name,
    quantity: 1,
    unit_price: subtotal,
    original_price: originalAmount,
    discount: discountAmount,
    discount_id: snapshot.discount_id || null,
    discount_name: snapshot.discount_name || null,
    discount_type: snapshot.discount_type || null,
    discount_value: snapshot.discount_value || null,
    discount_percent: snapshot.discount_percent || null,
    line_total: total,
  };
  const companySnapshot = { ...settings };

  let created = null;
  for (let attempt = 0; attempt < 5 && !created; attempt += 1) {
    const invoiceNumber = await nextInvoiceNumber(settings.invoice_number_prefix, db);
    try {
      const [result] = await db.execute(
        `INSERT INTO invoices (
           invoice_number, order_id, user_id, project_id, invoice_date, order_number,
           order_date, payment_verified_at, payment_status, payment_method, transaction_id,
           subtotal, discount, tax_name, tax_percent, tax_amount, total_amount,
           billing_snapshot, project_snapshot, company_snapshot
         ) VALUES (?, ?, ?, ?, NOW(), ?, ?, ?, 'PAID', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          invoiceNumber, snapshot.order_id, snapshot.user_id, snapshot.project_id,
          snapshot.order_number, snapshot.order_date, snapshot.payment_verified_at,
          snapshot.payment_method, snapshot.transaction_id,
          subtotal, discountAmount, taxEnabled ? settings.invoice_tax_name : 'Tax',
          taxEnabled ? rate : 0, taxAmount, total,
          JSON.stringify(billingSnapshot), JSON.stringify(projectSnapshot), JSON.stringify(companySnapshot),
        ]
      );
      const [rows] = await db.execute('SELECT * FROM invoices WHERE id = ?', [result.insertId]);
      created = rows[0];
    } catch (error) {
      if (error?.code === 'ER_DUP_ENTRY') {
        const [raced] = await db.execute('SELECT * FROM invoices WHERE order_id = ? LIMIT 1', [orderId]);
        if (raced.length) return raced[0];
        continue;
      }
      throw error;
    }
  }
  if (!created) throw new Error('Unable to allocate a unique invoice number.');

  try {
    const pdf = await renderInvoicePdf(created);
    fs.mkdirSync(STORAGE_DIR, { recursive: true });
    const filePath = path.join(STORAGE_DIR, `${created.invoice_number}.pdf`);
    fs.writeFileSync(filePath, pdf);
    await db.execute('UPDATE invoices SET pdf_path = ? WHERE id = ?', [filePath, created.id]);
    created.pdf_path = filePath;
  } catch (error) {
    // The DB record remains authoritative and the PDF is regenerated on demand.
    console.error('Invoice PDF generation warning:', error.message);
  }
  return created;
};

/** Generate any missing invoices for orders already verified by an admin. */
const backfillVerifiedOrders = async (db = pool) => {
  const [rows] = await db.execute(
    `SELECT o.id FROM orders o
     LEFT JOIN invoices i ON i.order_id = o.id
     WHERE o.status = 'verified' AND i.id IS NULL ORDER BY o.id ASC`
  );
  for (const row of rows) {
    try { await ensureInvoiceForOrder(row.id, db); }
    catch (error) { console.error(`Invoice backfill skipped for order ${row.id}:`, error.message); }
  }
  return rows.length;
};

module.exports = {
  ensureInvoiceForOrder,
  backfillVerifiedOrders,
  getInvoicePdf,
  renderInvoicePdf,
  buildSnapshot,
  nextInvoiceNumber,
  STORAGE_DIR,
};
