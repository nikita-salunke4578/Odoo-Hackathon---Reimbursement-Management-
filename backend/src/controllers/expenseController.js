const pool = require('../config/db');
const Tesseract = require('tesseract.js');

const parseReceipt = async (req, res) => {
    const { receipt_image } = req.body;
    if (!receipt_image) return res.status(400).json({ error: 'Receipt image required' });

    try {
        const { data: { text } } = await Tesseract.recognize(receipt_image, 'eng');
        
        const amountMatch = text.match(/[\$£€₹]?\s*(\d+[.,]\d{2})/);
        const amount = amountMatch ? parseFloat(amountMatch[1].replace(',', '.')) : 0;
        
        const dateMatch = text.match(/(\d{2}\/\d{2}\/\d{4}|\d{4}-\d{2}-\d{2})/);
        const date = dateMatch ? dateMatch[1] : new Date().toISOString().split('T')[0];

        res.json({
            raw_text: text,
            parsed_data: {
                amount,
                date,
                category: 'General',
                description: 'Generated via OCR'
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'OCR Processing failed' });
    }
};

const submitExpense = async (req, res) => {
    const { amount, currency, category, description, date, receipt_url } = req.body;
    const user_id = req.user.id;
    const company_id = req.user.company_id;

    // Convert amount to company currency, logic placeholder
    const converted_amount = amount; // 1:1 fallback

    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        const [expenseResult] = await conn.query(
            'INSERT INTO expenses (company_id, user_id, amount, currency, converted_amount, category, description, date, receipt_url, status, current_step) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [company_id, user_id, amount, currency, converted_amount, category, description, date, receipt_url || null, 'pending', 1]
        );
        const expenseId = expenseResult.insertId;

        const [users] = await conn.query('SELECT manager_id FROM users WHERE id = ?', [user_id]);
        const managerId = users[0].manager_id;
        
        if (managerId) {
            await conn.query(
                'INSERT INTO approvals (expense_id, approver_id, step_number, status) VALUES (?, ?, ?, ?)',
                [expenseId, managerId, 1, 'pending']
            );
        } else {
            // Auto approve or error if no manager? Let's stay pending and let Admin assign an approver.
        }

        await conn.commit();
        res.status(201).json({ message: 'Expense submitted', expense_id: expenseId });
    } catch (err) {
        await conn.rollback();
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    } finally {
        conn.release();
    }
};

const getMyExpenses = async (req, res) => {
    try {
        const [expenses] = await pool.query('SELECT * FROM expenses WHERE user_id = ?', [req.user.id]);
        res.json(expenses);
    } catch (err) {
        res.status(500).json({ error: 'Database error' });
    }
};

const getAllExpenses = async (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Requires admin role' });
    try {
        const [expenses] = await pool.query('SELECT * FROM expenses WHERE company_id = ?', [req.user.company_id]);
        res.json(expenses);
    } catch (err) {
        res.status(500).json({ error: 'Database error' });
    }
};

module.exports = { parseReceipt, submitExpense, getMyExpenses, getAllExpenses };
