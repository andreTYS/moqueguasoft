const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();
const db = require('../../db');

router.get('/', (req, res) => {
    res.render('admin/profile', { pageTitle: 'Mi cuenta', error: null, success: null });
});

router.post('/', (req, res) => {
    const { current_password, new_password, confirm_password } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.userId);

    const fail = (error) => res.status(400).render('admin/profile', { pageTitle: 'Mi cuenta', error, success: null });

    if (!user || !bcrypt.compareSync(current_password || '', user.password_hash)) {
        return fail('La contraseña actual no es correcta.');
    }
    if (!new_password || new_password.length < 8) {
        return fail('La nueva contraseña debe tener al menos 8 caracteres.');
    }
    if (new_password !== confirm_password) {
        return fail('La confirmación no coincide con la nueva contraseña.');
    }

    const hash = bcrypt.hashSync(new_password, 10);
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, user.id);
    res.render('admin/profile', { pageTitle: 'Mi cuenta', error: null, success: 'Contraseña actualizada correctamente.' });
});

module.exports = router;
