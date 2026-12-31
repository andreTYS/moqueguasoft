const express = require('express');
const router = express.Router();
const db = require('../../db');
const { sendCsv } = require('../../lib/csv');

function currentPeriod() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

router.get('/', (req, res) => {
    const period = currentPeriod();
    const rows = db.prepare(`
        SELECT subscriptions.*, clients.name AS client_name, projects.name AS project_name FROM subscriptions
        LEFT JOIN clients ON clients.id = subscriptions.client_id
        LEFT JOIN projects ON projects.id = subscriptions.project_id
        ORDER BY subscriptions.status DESC, subscriptions.billing_day
    `).all();
    const withStatus = rows.map(r => ({
        ...r,
        overdue: r.status === 'activa' && (!r.last_paid_period || r.last_paid_period < period),
    }));
    const overdueCount = withStatus.filter(r => r.overdue).length;
    res.render('admin/subscriptions/list', { pageTitle: 'Suscripciones', rows: withStatus, period, overdueCount });
});

router.get('/export.csv', (req, res) => {
    const rows = db.prepare(`
        SELECT subscriptions.*, clients.name AS client_name FROM subscriptions
        LEFT JOIN clients ON clients.id = subscriptions.client_id
        ORDER BY subscriptions.id DESC
    `).all();
    sendCsv(res, 'suscripciones.csv', [
        { key: 'client_name', label: 'Cliente' },
        { key: 'concept', label: 'Concepto' },
        { key: 'currency', label: 'Moneda' },
        { key: 'amount', label: 'Monto' },
        { key: 'billing_day', label: 'Día de cobro' },
        { key: 'status', label: 'Estado' },
        { key: 'last_paid_period', label: 'Último periodo pagado' },
    ], rows);
});

router.get('/nueva', (req, res) => {
    const clients = db.prepare('SELECT * FROM clients ORDER BY name').all();
    const projects = db.prepare('SELECT * FROM projects ORDER BY name').all();
    res.render('admin/subscriptions/form', { pageTitle: 'Nueva suscripción', row: {}, clients, projects });
});

router.post('/nueva', (req, res) => {
    const { client_id, project_id, concept, amount, currency, billing_day, notes } = req.body;
    if (!concept || !amount) return res.redirect('/admin/suscripciones/nueva');
    db.prepare(`INSERT INTO subscriptions (client_id, project_id, concept, amount, currency, billing_day, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .run(client_id || null, project_id || null, concept, parseFloat(amount), currency || 'PEN', parseInt(billing_day, 10) || 1, notes || '');
    res.redirect('/admin/suscripciones');
});

router.get('/:id/editar', (req, res) => {
    const row = db.prepare('SELECT * FROM subscriptions WHERE id = ?').get(req.params.id);
    if (!row) return res.redirect('/admin/suscripciones');
    const clients = db.prepare('SELECT * FROM clients ORDER BY name').all();
    const projects = db.prepare('SELECT * FROM projects ORDER BY name').all();
    res.render('admin/subscriptions/form', { pageTitle: 'Editar suscripción', row, clients, projects });
});

router.post('/:id/editar', (req, res) => {
    const { client_id, project_id, concept, amount, currency, billing_day, status, notes } = req.body;
    db.prepare(`UPDATE subscriptions SET client_id=?, project_id=?, concept=?, amount=?, currency=?, billing_day=?, status=?, notes=? WHERE id=?`)
        .run(client_id || null, project_id || null, concept, parseFloat(amount), currency || 'PEN', parseInt(billing_day, 10) || 1, status || 'activa', notes || '', req.params.id);
    res.redirect('/admin/suscripciones');
});

router.post('/:id/marcar-pagado', (req, res) => {
    const sub = db.prepare('SELECT * FROM subscriptions WHERE id = ?').get(req.params.id);
    if (!sub) return res.redirect('/admin/suscripciones');
    const period = currentPeriod();
    db.prepare(`INSERT INTO income (client_id, project_id, concept, amount, currency, method, income_date, notes)
        VALUES (?, ?, ?, ?, ?, 'transferencia', date('now'), ?)`)
        .run(sub.client_id, sub.project_id, sub.concept, sub.amount, sub.currency, `Mantenimiento ${period}`);
    db.prepare('UPDATE subscriptions SET last_paid_period = ? WHERE id = ?').run(period, sub.id);
    res.redirect('/admin/suscripciones');
});

router.post('/:id/eliminar', (req, res) => {
    db.prepare('DELETE FROM subscriptions WHERE id = ?').run(req.params.id);
    res.redirect('/admin/suscripciones');
});

module.exports = router;
