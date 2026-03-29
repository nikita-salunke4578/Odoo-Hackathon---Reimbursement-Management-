const express = require('express');
const router = express.Router();
const approvalController = require('../controllers/approvalController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

router.use(verifyToken);

router.post('/rules', requireRole(['admin']), approvalController.saveRule);
router.get('/rules', requireRole(['admin']), approvalController.getRules);
router.get('/rules/:userId/:category', requireRole(['admin']), approvalController.getRuleByUserAndCategory);
router.get('/pending', requireRole(['manager', 'admin', 'finance', 'director']), approvalController.getPendingApprovals);
router.post('/update/:id', requireRole(['manager', 'admin', 'finance', 'director']), approvalController.updateApproval);

module.exports = router;
