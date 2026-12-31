const express = require('express');
const router = express.Router();
const db = require('../../db');
const { sendCsv } = require('../../lib/csv');

const STAGES = ['nuevo', 'contactado', 'propuesta', 'ganado', 'perdido'];

router.get('/', (req, res) => {
    const rows = db.prepare('SELECT * FROM leads ORDER BY created_at DESC').all();
    const byStage = {};
    STAGES.forEach(s => { byStage[s] = rows.filter(r => r.stage === s); });
    res.render('admin/leads/list', { pageTitle: 'Leads', byStage, stages: STAGES, total: rows.length });
});

router.get('/export.csv', (req, res) => {
    const rows = db.prepare('SELECT * FROM leads ORDER BY created_at DESC').all();
    sendCsv(res, 'leads.csv', [
        { key: 'name', label: 'Nombre' },
        { key: 'company', label: 'Empresa' },
        { key: 'email', label: 'Correo' },
        { key: 'phone', label: 'Teléfono' },
        { key: 'source', label: 'Origen' },
        { key: 'stage', label: 'Etapa' },
        { key: 'created_at', label: 'Fecha' },
    ], rows);
});

router.get('/nuevo', (req, res) => {
    res.render('admin/leads/form', { pageTitle: 'Nuevo lead', row: {}, stages: STAGES });
});

router.post('/nuevo', (req, res) => {
    const { name, company, email, phone, source, stage, notes } = req.body;
    if (!name) return res.redirect('/admin/leads/nuevo');
    db.prepare(`INSERT INTO leads (name, company, email, phone, source, stage, notes) VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .run(name, company || '', email || '', phone || '', source || '', STAGES.includes(stage) ? stage : 'nuevo', notes || '');
    res.redirect('/admin/leads');
});

router.get('/:id/editar', (req, res) => {
    const row = db.prepare('SELECT * FROM leads WHERE id = ?').get(req.params.id);
    if (!row) return res.redirect('/admin/leads');
    res.render('admin/leads/form', { pageTitle: 'Editar lead', row, stages: STAGES });
});

router.post('/:id/editar', (req, res) => {
    const { name, company, email, phone, source, stage, notes } = req.body;
    db.prepare(`UPDATE leads SET name=?, company=?, email=?, phone=?, source=?, stage=?, notes=? WHERE id=?`)
        .run(name, company || '', email || '', phone || '', source || '', STAGES.includes(stage) ? stage : 'nuevo', notes || '', req.params.id);
    res.redirect('/admin/leads');
});

router.post('/:id/etapa', (req, res) => {
    const { stage } = req.body;
    if (STAGES.includes(stage)) {
        db.prepare('UPDATE leads SET stage = ? WHERE id = ?').run(stage, req.params.id);
    }
    res.redirect('/admin/leads');
});

router.post('/:id/eliminar', (req, res) => {
    db.prepare('DELETE FROM leads WHERE id = ?').run(req.params.id);
    res.redirect('/admin/leads');
});

module.exports = router;
