const express = require('express');
const router = express.Router();
const db = require('../../db');
const { renderQuotePdf } = require('../../lib/pdf');
const { getSettings } = require('../../lib/content');
const { sendCsv } = require('../../lib/csv');

function nextQuoteNumber() {
    const last = db.prepare("SELECT number FROM quotes ORDER BY id DESC LIMIT 1").get();
    let n = 1;
    if (last && /^C-(\d+)$/.test(last.number)) {
        n = parseInt(last.number.slice(2), 10) + 1;
    }
    return `C-${String(n).padStart(6, '0')}`;
}

router.get('/', (req, res) => {
    const rows = db.prepare(`
        SELECT quotes.*, clients.name AS client_name FROM quotes
        LEFT JOIN clients ON clients.id = quotes.client_id
        ORDER BY quotes.id DESC
    `).all();
    res.render('admin/quotes/list', { pageTitle: 'Cotizaciones', rows });
});

router.get('/export.csv', (req, res) => {
    const rows = db.prepare(`
        SELECT quotes.*, clients.name AS client_name FROM quotes
        LEFT JOIN clients ON clients.id = quotes.client_id
        ORDER BY quotes.issue_date DESC
    `).all();
    sendCsv(res, 'cotizaciones.csv', [
        { key: 'number', label: 'Número' },
        { key: 'issue_date', label: 'Fecha' },
        { key: 'client_name', label: 'Cliente' },
        { key: 'concept', label: 'Concepto' },
        { key: 'currency', label: 'Moneda' },
        { key: 'amount', label: 'Monto' },
        { key: 'status', label: 'Estado' },
        { key: 'valid_until', label: 'Válida hasta' },
    ], rows);
});

router.get('/nueva', (req, res) => {
    const clients = db.prepare('SELECT * FROM clients ORDER BY name').all();
    const projects = db.prepare('SELECT * FROM projects ORDER BY name').all();
    res.render('admin/quotes/form', { pageTitle: 'Nueva cotización', clients, projects });
});

router.post('/nueva', (req, res) => {
    const { client_id, project_id, concept, amount, currency, issue_date, valid_until, notes } = req.body;
    if (!concept || !amount) return res.redirect('/admin/cotizaciones/nueva');
    const number = nextQuoteNumber();
    db.prepare(`INSERT INTO quotes (number, client_id, project_id, concept, amount, currency, issue_date, valid_until, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(number, client_id || null, project_id || null, concept, parseFloat(amount), currency || 'PEN', issue_date || new Date().toISOString().slice(0, 10), valid_until || null, notes || '');
    res.redirect('/admin/cotizaciones');
});

router.post('/:id/estado', (req, res) => {
    const quote = db.prepare('SELECT * FROM quotes WHERE id = ?').get(req.params.id);
    if (!quote) return res.redirect('/admin/cotizaciones');
    const { status } = req.body;
    if (!['enviada', 'aceptada', 'rechazada'].includes(status)) return res.redirect('/admin/cotizaciones');
    db.prepare('UPDATE quotes SET status = ? WHERE id = ?').run(status, quote.id);
    res.redirect('/admin/cotizaciones');
});

router.post('/:id/convertir', (req, res) => {
    const quote = db.prepare('SELECT * FROM quotes WHERE id = ?').get(req.params.id);
    if (!quote) return res.redirect('/admin/cotizaciones');
    if (!quote.income_id) {
        const result = db.prepare(`INSERT INTO income (client_id, project_id, concept, amount, currency, method, income_date, notes)
            VALUES (?, ?, ?, ?, ?, 'transferencia', date('now'), ?)`)
            .run(quote.client_id, quote.project_id, quote.concept, quote.amount, quote.currency, `Generado desde cotización ${quote.number}`);
        db.prepare('UPDATE quotes SET status = ?, income_id = ? WHERE id = ?').run('aceptada', result.lastInsertRowid, quote.id);
    }
    res.redirect('/admin/ingresos');
});

router.post('/:id/eliminar', (req, res) => {
    db.prepare('DELETE FROM quotes WHERE id = ?').run(req.params.id);
    res.redirect('/admin/cotizaciones');
});

router.get('/:id/pdf', (req, res) => {
    const quote = db.prepare('SELECT * FROM quotes WHERE id = ?').get(req.params.id);
    if (!quote) return res.redirect('/admin/cotizaciones');
    const client = quote.client_id ? db.prepare('SELECT * FROM clients WHERE id = ?').get(quote.client_id) : null;
    const project = quote.project_id ? db.prepare('SELECT * FROM projects WHERE id = ?').get(quote.project_id) : null;
    renderQuotePdf(res, { quote, client, project, settings: getSettings() });
});

module.exports = router;
