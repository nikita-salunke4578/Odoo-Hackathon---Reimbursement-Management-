const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

router.use(verifyToken);

// Admin only routes
router.post('/create', requireRole(['admin']), userController.createUser);
router.post('/send-password-email/:id', requireRole(['admin']), userController.sendPasswordEmail);
router.get('/', requireRole(['admin']), userController.getUsers);

module.exports = router;
