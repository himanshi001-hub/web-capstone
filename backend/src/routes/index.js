const router = require('express').Router();
const { authenticate, requireRole, clientDate } = require('../middleware/auth');
const auth = require('../controllers/auth');
const habits = require('../controllers/habits');
const checkins = require('../controllers/checkins');
const reports = require('../controllers/reports');
const admin = require('../controllers/admin');

router.use(clientDate);

router.get('/health', (req, res) => res.json({ status: 'ok', today: req.today }));

// ── Auth ───────────────────────────────────────────────
router.post('/auth/register', auth.register);
router.post('/auth/login', auth.login);
router.post('/auth/refresh', auth.refresh);
router.post('/auth/logout', auth.logout);
router.get('/auth/me', authenticate, auth.me);

// ── Habits & check-ins (user must be signed in) ────────
router.use('/habits', authenticate);
router.route('/habits').get(habits.list).post(habits.create);
router.route('/habits/:id').get(habits.getOne).put(habits.update).delete(habits.remove);
router.post('/habits/:id/checkins', checkins.create);
router.delete('/habits/:id/checkins/:date', checkins.remove);

// ── Reports ────────────────────────────────────────────
router.get('/reports/weekly', authenticate, reports.weekly);
router.get('/reports/monthly', authenticate, reports.monthly);

// ── Admin ──────────────────────────────────────────────
router.use('/admin', authenticate, requireRole('admin'));
router.get('/admin/overview', admin.overview);
router.get('/admin/users', admin.users);
router.patch('/admin/users/:id/role', admin.setRole);
router.delete('/admin/users/:id', admin.removeUser);

module.exports = router;
