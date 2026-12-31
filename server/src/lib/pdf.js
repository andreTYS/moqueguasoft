const PDFDocument = require('pdfkit');

function renderDocumentPdf(res, { docLabel, record, client, project, settings, extraLines = [] }) {
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${record.number}.pdf"`);

    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    doc.pipe(res);

    doc.fillColor('#0a2a52').fontSize(20).text(settings.site_name || 'Moquegua Soft', { continued: false });
    doc.fillColor('#6c7a89').fontSize(10)
        .text(settings.address || '')
        .text(settings.phone || '')
        .text(settings.email || '');

    doc.moveDown(1.5);
    doc.fillColor('#0a2a52').fontSize(16).text(`${docLabel} ${record.number}`, { align: 'right' });
    doc.fillColor('#6c7a89').fontSize(10).text(`Fecha de emisión: ${record.issue_date}`, { align: 'right' });
    doc.text(`Estado: ${record.status}`, { align: 'right' });
    extraLines.forEach(line => doc.text(line, { align: 'right' }));

    doc.moveDown(1.5);
    doc.strokeColor('#e2e6ea').moveTo(50, doc.y).lineTo(545, doc.y).stroke();
    doc.moveDown(0.8);

    doc.fillColor('#0a2a52').fontSize(12).text('Cliente', { underline: true });
    doc.fillColor('#333').fontSize(11)
        .text(client ? client.name : 'Cliente no especificado')
        .text(client && client.company ? client.company : '')
        .text(client && client.email ? client.email : '')
        .text(client && client.phone ? client.phone : '');

    if (project) {
        doc.moveDown(0.5);
        doc.fillColor('#0a2a52').fontSize(12).text('Proyecto', { underline: true });
        doc.fillColor('#333').fontSize(11).text(project.name);
    }

    doc.moveDown(1.2);
    doc.strokeColor('#e2e6ea').moveTo(50, doc.y).lineTo(545, doc.y).stroke();
    doc.moveDown(0.8);

    const tableTop = doc.y;
    doc.fillColor('#0a2a52').fontSize(11)
        .text('Concepto', 50, tableTop, { width: 350 })
        .text('Monto', 420, tableTop, { width: 125, align: 'right' });
    doc.moveDown(0.5);
    doc.strokeColor('#e2e6ea').moveTo(50, doc.y).lineTo(545, doc.y).stroke();
    doc.moveDown(0.5);

    const rowY = doc.y;
    doc.fillColor('#333').fontSize(11).text(record.concept, 50, rowY, { width: 350 });
    doc.fillColor('#333').fontSize(11).text(`${record.currency} ${record.amount.toFixed(2)}`, 420, rowY, { width: 125, align: 'right' });

    doc.moveDown(1.5);
    doc.strokeColor('#e2e6ea').moveTo(50, doc.y).lineTo(545, doc.y).stroke();
    doc.moveDown(0.5);

    doc.fillColor('#0a2a52').fontSize(13)
        .text(`Total: ${record.currency} ${record.amount.toFixed(2)}`, { align: 'right' });

    doc.moveDown(3);
    doc.fillColor('#6c7a89').fontSize(9)
        .text(`Este documento fue generado automáticamente por el panel administrativo de ${settings.site_name || 'Moquegua Soft'}.`, { align: 'center' });

    doc.end();
}

function renderInvoicePdf(res, { invoice, client, project, settings }) {
    renderDocumentPdf(res, { docLabel: 'Comprobante', record: invoice, client, project, settings });
}

function renderQuotePdf(res, { quote, client, project, settings }) {
    const extraLines = quote.valid_until ? [`Válida hasta: ${quote.valid_until}`] : [];
    renderDocumentPdf(res, { docLabel: 'Cotización', record: quote, client, project, settings, extraLines });
}

module.exports = { renderInvoicePdf, renderQuotePdf };
