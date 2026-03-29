const express = require('express');
const router = express.Router();
const expenseController = require('../controllers/expenseController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

router.use(verifyToken);

router.post('/ocr', expenseController.parseReceipt);
router.post('/create', requireRole(['employee', 'manager']), expenseController.submitExpense);
router.get('/me', requireRole(['employee', 'manager']), expenseController.getMyExpenses);
router.put('/update/:id', requireRole(['employee', 'manager']), expenseController.updateExpense);
router.get('/all', requireRole(['admin']), expenseController.getAllExpenses);

module.exports = router;
