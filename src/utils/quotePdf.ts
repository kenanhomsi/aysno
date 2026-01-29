import * as Print from 'expo-print';
import { Company, Contact, Quote, QuoteItem } from '../types/database';

type GenerateQuotePdfParams = {
  quote: Quote;
  company: Company | null;
  contact: Contact | null;
  items: QuoteItem[];
};

type GeneratedPdf = {
  uri: string;
  fileName: string;
  html: string;
};

type QuotePdfHtmlOptions = {
  /** For web: show a preview toolbar and ensure the document has a title */
  webPreview?: boolean;
  documentTitle?: string;
  /** Watermark text to display across the PDF (e.g., "Created by: X — Exported by: Y") */
  watermarkText?: string;
};

const sanitizeFileName = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/gi, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');

const formatMoney = (value: number, currency: string) => {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currency || 'SAR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value || 0);
  } catch {
    return `${currency || 'SAR'} ${value?.toFixed?.(2) ?? '0.00'}`;
  }
};

const buildAddress = (company: Company | null) => {
  if (!company) return '';
  const parts = [company.address, company.city, company.country].filter(Boolean);
  return parts.join(', ');
};

const buildContactName = (contact: Contact | null) => {
  if (!contact) return '';
  return `${contact.first_name} ${contact.last_name || ''}`.trim();
};

export function buildQuotePdfHtml(
  { quote, company, contact, items }: GenerateQuotePdfParams,
  options: QuotePdfHtmlOptions = {}
): { html: string; fileName: string } {
  const clientName = company?.name || 'Client';
  const dateLabel = quote.quote_date || new Date().toISOString().split('T')[0];
  const fileName = `${sanitizeFileName(clientName)}-${sanitizeFileName(dateLabel)}.pdf`;
  const contactName = buildContactName(contact);
  const contactLine =
    contactName ||
    contact?.email ||
    contact?.phone ||
    contact?.mobile ||
    '';

  const itemsRows =
    items.length === 0
      ? `<tr><td colspan="5" style="text-align:center;color:#6b7280;padding:12px;">No items</td></tr>`
      : items
          .map((item) => {
            const lineTotal =
              item.line_total ??
              item.quantity * item.unit_price * (1 - (item.discount_percent || 0) / 100);
            return `
              <tr>
                <td>${item.description || 'Item'}</td>
                <td style="text-align:right;">${item.quantity}</td>
                <td style="text-align:right;">${formatMoney(item.unit_price, quote.currency)}</td>
                <td style="text-align:right;">${item.discount_percent || 0}%</td>
                <td style="text-align:right;">${formatMoney(lineTotal, quote.currency)}</td>
              </tr>
            `;
          })
          .join('');

  const itemsTotal =
    items.length === 0
      ? quote.total_amount || 0
      : items.reduce(
          (sum, item) =>
            sum +
            (item.line_total ??
              item.quantity * item.unit_price * (1 - (item.discount_percent || 0) / 100)),
          0
        );

  const title = options.documentTitle || fileName;

  const toolbar = options.webPreview
    ? `
      <div class="no-print toolbar">
        <div class="toolbarTitle">${title}</div>
        <button class="toolbarBtn" onclick="window.print()">Print / Save as PDF</button>
      </div>
    `
    : '';

  // Build watermark overlay if watermark text is provided
  const watermarkOverlay = options.watermarkText
    ? `
      <div class="watermark-overlay">
        ${Array(20).fill(0).map((_, i) => `
          <div class="watermark-line" style="transform: rotate(-45deg); position: absolute; left: ${(i % 4) * 25}%; top: ${Math.floor(i / 4) * 15}%; opacity: 0.15; font-size: 24px; color: #ef4444; font-weight: 700; white-space: nowrap; pointer-events: none;">
            ${options.watermarkText}
          </div>
        `).join('')}
      </div>
    `
    : '';

  const html = `
    <html>
      <head>
        <title>${title}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style>
          @media print { .no-print { display: none !important; } body { padding: 0; } .page { box-shadow: none !important; margin: 0 !important; } }
          body { margin: 0; background: #e5e7eb; }
          .page { background: #ffffff; width: 210mm; min-height: 297mm; margin: 24px auto; padding: 18mm 16mm; box-shadow: 0 10px 30px rgba(0,0,0,0.12); position: relative; }
          .watermark-overlay { position: absolute; top: 0; left: 0; right: 0; bottom: 0; overflow: hidden; pointer-events: none; z-index: 1; }
          .watermark-line { user-select: none; }
          .toolbar { position: sticky; top: 0; z-index: 10; display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 16px; background: #111827; color: #f9fafb; }
          .toolbarTitle { font-size: 13px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
          .toolbarBtn { border: 0; background: #4f46e5; color: #fff; padding: 8px 12px; border-radius: 10px; font-weight: 700; cursor: pointer; }
          .content { font-family: Arial, sans-serif; color: #111827; position: relative; z-index: 2; }
          h1 { margin: 0 0 8px 0; font-size: 26px; }
          .topBar { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
          .brandBlock { font-size: 12px; color: #6b7280; }
          .brandTitle { font-weight: 700; font-size: 16px; color: #111827; margin-bottom: 4px; }
          .quoteMeta { text-align: right; font-size: 12px; color: #6b7280; }
          .quoteMeta div { margin-bottom: 2px; }
          .quoteMeta strong { color: #111827; }
          .section { margin-top: 18px; }
          .section h2 { font-size: 16px; margin: 0 0 8px 0; }
          .twoCol { display: flex; justify-content: space-between; gap: 24px; }
          .card { padding: 12px; background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 12px; flex: 1; min-width: 200px; }
          .label { color: #6b7280; font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 4px; }
          .value { font-size: 13px; font-weight: 600; color: #111827; }
          table { width: 100%; border-collapse: collapse; margin-top: 4px; }
          th { text-align: left; font-size: 12px; color: #6b7280; border-bottom: 1px solid #e5e7eb; padding: 8px 4px; }
          td { font-size: 12px; padding: 8px 4px; border-bottom: 1px solid #f3f4f6; }
          .total-row td { font-weight: 700; font-size: 13px; }
          .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; background: #eef2ff; color: #4338ca; font-weight: 600; font-size: 11px; }
        </style>
      </head>
      <body>
        ${toolbar}
        <div class="page">
        ${watermarkOverlay}
        <div class="content">
        <div class="topBar">
          <div class="brandBlock">
            <div class="brandTitle">Quote #${quote.id}</div>
            <div>${clientName}</div>
            ${buildAddress(company) ? `<div>${buildAddress(company)}</div>` : ''}
          </div>
          <div class="quoteMeta">
            <div><strong>Date:</strong> ${quote.quote_date || dateLabel}</div>
            <div><strong>Valid until:</strong> ${quote.expiry_date || '—'}</div>
            <div><strong>Status:</strong> ${quote.status || 'draft'}</div>
            <div><strong>Currency:</strong> ${quote.currency || 'SAR'}</div>
          </div>
        </div>

        <div class="section twoCol">
          <div class="card">
            <div class="label">Bill To</div>
            <div class="value">${clientName}</div>
            ${contactLine ? `<div style="margin-top:4px;font-size:12px;">${contactLine}</div>` : ''}
            ${company?.email ? `<div style="font-size:12px;">${company.email}</div>` : ''}
            ${company?.phone ? `<div style="font-size:12px;">${company.phone}</div>` : ''}
          </div>
          ${quote.lost_reason ? `
          <div class="card">
            <div class="label">Lost Reason</div>
            <div class="value">${quote.lost_reason}</div>
          </div>
          ` : ''}
        </div>

        <div class="section">
          <h2>Quote Details</h2>
          <table>
            <tbody>
              <tr>
                <td class="label">Quote Date</td>
                <td class="value">${quote.quote_date || dateLabel}</td>
              </tr>
              <tr>
                <td class="label">Expiry Date</td>
                <td class="value">${quote.expiry_date || '—'}</td>
              </tr>
              <tr>
                <td class="label">Status</td>
                <td><span class="badge">${quote.status || 'draft'}</span></td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="section">
          <h2>Items</h2>
          <table>
            <thead>
              <tr>
                <th>Description</th>
                <th style="text-align:right;">Qty</th>
                <th style="text-align:right;">Unit Price</th>
                <th style="text-align:right;">Discount</th>
                <th style="text-align:right;">Line Total</th>
              </tr>
            </thead>
            <tbody>
              ${itemsRows}
              <tr class="total-row">
                <td colspan="4" style="text-align:right;">Total</td>
                <td style="text-align:right;">${formatMoney(
                  itemsTotal || quote.total_amount || 0,
                  quote.currency
                )}</td>
              </tr>
            </tbody>
          </table>
        </div>
        </div>
      </div>
      </body>
    </html>
  `;

  return { html, fileName };
}

export async function generateQuotePdf(
  params: GenerateQuotePdfParams,
  options: QuotePdfHtmlOptions = {}
): Promise<GeneratedPdf> {
  const { html, fileName } = buildQuotePdfHtml(params, options);

  const { uri } = await Print.printToFileAsync({
    html,
    base64: false,
  });

  return { uri, fileName, html };
}
