// Exportación simple de reportes a CSV (sin dependencias externas).

function csvEscape(value) {
    if (value === null || value === undefined) return '';
    const str = String(value);
    if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
    return str;
}

function sendCsv(res, filename, columns, rows) {
    const header = columns.map(c => csvEscape(c.label)).join(',');
    const lines = rows.map(row => columns.map(c => csvEscape(row[c.key])).join(','));
    const csv = '\uFEFF' + [header, ...lines].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
}

module.exports = { sendCsv };
