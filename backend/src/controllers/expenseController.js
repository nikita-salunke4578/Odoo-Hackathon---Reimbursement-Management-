const pool = require('../config/db');
const Tesseract = require('tesseract.js');
const { getExchangeRate } = require('../utils/currency');

const parseReceipt = async (req, res) => {
    const { receipt_image, receipt_text } = req.body;
    if (!receipt_image && !receipt_text) return res.status(400).json({ error: 'Receipt image or text required' });

    try {
        let rawText = "";
        if (receipt_text) {
            console.log("Processing direct text input...");
            rawText = receipt_text;
        } else {
            console.log("Starting Tesseract OCR...");
            const { data: { text: ocrText } } = await Tesseract.recognize(receipt_image, 'eng');
            rawText = ocrText;
        }
        
        console.log("=== RAW OCR OUTPUT ===");
        console.log(rawText);
        console.log("=== END OCR OUTPUT ===");

        // --- Pre-clean: normalize whitespace, keep structure ---
        const lines = rawText.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
        console.log("Parsed lines:", lines);

        // --- Helper: find value for a label across lines ---
        const findLabel = (labelPatterns) => {
            for (const line of lines) {
                for (const pattern of labelPatterns) {
                    // Match: LABEL followed by : or = or space, then the value
                    const regex = new RegExp(pattern + '[:\\s=~\\-]+(.+)', 'i');
                    const match = line.match(regex);
                    if (match) {
                        // Clean the extracted value: remove trailing noise
                        let val = match[1].trim();
                        // Remove trailing OCR garbage (stray single chars, symbols)
                        val = val.replace(/[|\\~=]+$/, '').trim();
                        // Remove any trailing chars that are clearly noise after the real value
                        val = val.replace(/\s+[A-Z]{1,2}$/, '').trim(); // e.g. "none = TW" -> cleanup
                        return val;
                    }
                }
            }
            return '';
        };

        // --- 1. Amount & Currency ---
        let amountRaw = findLabel(['AMOUNT', 'TOTAL\\s*AMOUNT', 'TOTAL', 'AMT', 'GRAND\\s*TOTAL']);
        let amount = 0;
        let currency = '';
        
        if (amountRaw) {
            // Extract number from the amount string
            const numMatch = amountRaw.match(/([\d]+[.,]?\d*)/);
            if (numMatch) amount = parseFloat(numMatch[1].replace(',', '.'));
            // Extract currency code (3 uppercase letters like USD, INR, EUR)
            const currMatch = amountRaw.match(/([A-Z]{3})/);
            if (currMatch) currency = currMatch[1];
            // Or symbol
            if (!currency) {
                const symMatch = amountRaw.match(/([\$£€₹])/);
                if (symMatch) {
                    const map = { '$': 'USD', '€': 'EUR', '₹': 'INR', '£': 'GBP' };
                    currency = map[symMatch[1]] || 'USD';
                }
            }
        }
        
        // Fallback: find largest reasonable number in full text
        if (amount === 0) {
            const matches = [...rawText.matchAll(/(\d+[.,]\d{2})/g)];
            matches.forEach(m => {
                const val = parseFloat(m[1].replace(',', '.'));
                if (val > amount && val < 50000) amount = val;
            });
        }

        // --- 2. Date ---
        let formattedDate = new Date().toISOString().split('T')[0];
        const dateRaw = findLabel(['DATE', 'EXPENSE\\s*DATE', 'DT']);
        const dateSource = dateRaw || rawText; // search labeled value first, then full text
        
        const dateMatch = dateSource.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
        if (dateMatch) {
            let [_, p1, p2, y] = dateMatch;
            if (y.length === 2) y = "20" + y;
            const v1 = parseInt(p1);
            const v2 = parseInt(p2);
            
            let month, day;
            if (v1 > 12) {
                // Must be DD/MM/YYYY
                day = p1.padStart(2, '0');
                month = p2.padStart(2, '0');
            } else if (v2 > 12) {
                // Must be MM/DD/YYYY
                month = p1.padStart(2, '0');
                day = p2.padStart(2, '0');
            } else {
                // Ambiguous — default DD/MM/YYYY (more common internationally)
                day = p1.padStart(2, '0');
                month = p2.padStart(2, '0');
            }
            formattedDate = `${y}-${month}-${day}`;
        }

        // --- 3. Category ---
        let category = findLabel(['CATEGORY', 'CAT', 'TYPE', 'EXPENSE\\s*TYPE']);
        // Clean: keep only the first word-like token (FOOD, Travel, etc.)
        if (category) {
            const cleanCat = category.match(/^([A-Za-z]+)/);
            category = cleanCat ? cleanCat[1] : category;
        }

        // --- 4. Paid By ---
        let paidBy = findLabel(['PAID\\s*BY', 'PAID', 'PAYER']);
        if (paidBy) {
            const cleanPaid = paidBy.match(/^([A-Za-z\s]+)/);
            paidBy = cleanPaid ? cleanPaid[1].trim() : paidBy;
        }

        // --- 5. Remarks ---
        let remarks = findLabel(['REMARKS?', 'NOTES?', 'COMMENT', 'MEMO']);
        if (remarks) {
            const cleanRemarks = remarks.match(/^([A-Za-z0-9\s.,!?]+)/);
            remarks = cleanRemarks ? cleanRemarks[1].trim() : remarks;
        }

        // --- 6. Description ---
        let description = findLabel(['DESCRIPTION', 'DESC', 'DETAILS']);

        console.log("=== PARSED RESULT ===");
        console.log({ amount, currency, formattedDate, category, paidBy, remarks, description });
        console.log("=== END PARSED ===");

        res.json({
            raw_text: rawText,
            parsed_data: {
                amount: amount > 0 ? parseFloat(amount.toFixed(2)) : '',
                currency: currency || null,
                date: formattedDate,
                category: category || '',
                paid_by: paidBy || '',
                remarks: remarks || '',
                description: description || ''
            }
        });
    } catch (err) {
        console.error("Parse error:", err);
        res.status(500).json({ error: err.message || 'Processing failed' });
    }
};

const submitExpense = async (req, res) => {
    const { amount, currency, category, description, date, receipt_url, paid_by, remarks, status } = req.body;
    const user_id = req.user.id;
    const company_id = req.user.company_id;

    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        // Get company currency
        const [companies] = await conn.query('SELECT currency FROM companies WHERE id = ?', [company_id]);
        const companyCurrency = companies[0].currency;

        // Dynamic Conversion
        const rate = await getExchangeRate(currency, companyCurrency);
        const converted_amount = amount * rate;

        const expenseStatus = status || 'draft';

        const [expenseResult] = await conn.query(
            'INSERT INTO expenses (company_id, user_id, amount, currency, converted_amount, category, description, date, receipt_url, status, current_step, paid_by, remarks) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [company_id, user_id, amount, currency, converted_amount, category, description, date, receipt_url || null, expenseStatus, 1, paid_by || null, remarks || null]
        );
        const expenseId = expenseResult.insertId;

        if (expenseStatus === 'pending') {
            // Fetch Rule for this user and category
            const [rulesData] = await conn.query('SELECT rule_definition FROM approval_rules WHERE company_id = ? AND user_id = ? AND category = ?', [company_id, user_id, category]);
            
            let rule = null;
            if (rulesData.length) {
                rule = typeof rulesData[0].rule_definition === 'string' ? JSON.parse(rulesData[0].rule_definition) : rulesData[0].rule_definition;
            }

            if (!rule) {
                // Fallback to direct manager or auto-approve if no manager
                const [users] = await conn.query('SELECT manager_id FROM users WHERE id = ?', [user_id]);
                const managerId = users[0].manager_id;
                if (managerId) {
                    await conn.query('INSERT INTO approvals (expense_id, approver_id, step_number, status) VALUES (?, ?, ?, ?)', [expenseId, managerId, 1, 'pending']);
                } else {
                    await conn.query('UPDATE expenses SET status = "approved" WHERE id = ?', [expenseId]);
                }
            } else {
                const isSequence = rule.is_sequence || false;
                const approvers = rule.approvers || [];
                const isManagerApprover = rule.is_manager_approver || false;

                if (isSequence) {
                    // Sequential: Start with Step 1
                    let firstApproverId = null;
                    if (isManagerApprover) {
                        const [users] = await conn.query('SELECT manager_id FROM users WHERE id = ?', [user_id]);
                        firstApproverId = users[0].manager_id;
                    }
                    
                    if (!firstApproverId && approvers.length > 0) {
                        firstApproverId = approvers[0].user_id;
                    }

                    if (firstApproverId) {
                        await conn.query('INSERT INTO approvals (expense_id, approver_id, step_number, status) VALUES (?, ?, ?, "pending")', [expenseId, firstApproverId, 1, 'pending']);
                    } else {
                        await conn.query('UPDATE expenses SET status = "approved" WHERE id = ?', [expenseId]);
                    }
                } else {
                    // Parallel: Create all approvals at once
                    let createdAny = false;
                    if (isManagerApprover) {
                        const [users] = await conn.query('SELECT manager_id FROM users WHERE id = ?', [user_id]);
                        const managerId = users[0].manager_id;
                        if (managerId) {
                            await conn.query('INSERT INTO approvals (expense_id, approver_id, step_number, status) VALUES (?, ?, 1, "pending")', [expenseId, managerId]);
                            createdAny = true;
                        }
                    }
                    
                    for (const app of approvers) {
                        await conn.query('INSERT INTO approvals (expense_id, approver_id, step_number, status) VALUES (?, ?, 1, "pending")', [expenseId, app.user_id]);
                        createdAny = true;
                    }

                    if (!createdAny) {
                        await conn.query('UPDATE expenses SET status = "approved" WHERE id = ?', [expenseId]);
                    }
                }
            }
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

const updateExpense = async (req, res) => {
    const { id } = req.params;
    const { amount, currency, category, description, date, receipt_url, paid_by, remarks, status } = req.body;
    const user_id = req.user.id;

    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        // Check if expense exists and is in draft status
        const [existing] = await conn.query('SELECT status, company_id FROM expenses WHERE id = ? AND user_id = ?', [id, user_id]);
        if (existing.length === 0) {
            await conn.rollback();
            return res.status(404).json({ error: 'Expense not found or not authorized' });
        }
        
        if (existing[0].status !== 'draft') {
            await conn.rollback();
            return res.status(400).json({ error: 'Only draft expenses can be edited' });
        }

        const company_id = existing[0].company_id;
        const [companies] = await conn.query('SELECT currency FROM companies WHERE id = ?', [company_id]);
        const companyCurrency = companies[0].currency;

        const rate = await getExchangeRate(currency, companyCurrency);
        const converted_amount = amount * rate;
        const expenseStatus = status || 'draft';

        await conn.query(
            'UPDATE expenses SET amount = ?, currency = ?, converted_amount = ?, category = ?, description = ?, date = ?, receipt_url = ?, status = ?, paid_by = ?, remarks = ? WHERE id = ?',
            [amount, currency, converted_amount, category, description, date, receipt_url || null, expenseStatus, paid_by || null, remarks || null, id]
        );

        if (expenseStatus === 'pending') {
            // Trigger multi-level rules logic (same as submitExpense)
            const [rulesData] = await conn.query('SELECT rule_definition FROM approval_rules WHERE company_id = ? AND user_id = ? AND category = ?', [company_id, user_id, category]);
            
            let rule = null;
            if (rulesData.length) {
                rule = typeof rulesData[0].rule_definition === 'string' ? JSON.parse(rulesData[0].rule_definition) : rulesData[0].rule_definition;
            }

            if (!rule) {
                const [users] = await conn.query('SELECT manager_id FROM users WHERE id = ?', [user_id]);
                const managerId = users[0].manager_id;
                if (managerId) {
                    await conn.query('INSERT INTO approvals (expense_id, approver_id, step_number, status) VALUES (?, ?, ?, ?)', [id, managerId, 1, 'pending']);
                } else {
                    await conn.query('UPDATE expenses SET status = "approved" WHERE id = ?', [id]);
                }
            } else {
                const isSequence = rule.is_sequence || false;
                const approvers = rule.approvers || [];
                const isManagerApprover = rule.is_manager_approver || false;

                if (isSequence) {
                    let firstApproverId = null;
                    if (isManagerApprover) {
                        const [users] = await conn.query('SELECT manager_id FROM users WHERE id = ?', [user_id]);
                        firstApproverId = users[0].manager_id;
                    }
                    if (!firstApproverId && approvers.length > 0) firstApproverId = approvers[0].user_id;

                    if (firstApproverId) {
                        await conn.query('INSERT INTO approvals (expense_id, approver_id, step_number, status) VALUES (?, ?, ?, "pending")', [id, firstApproverId, 1, 'pending']);
                    } else {
                        await conn.query('UPDATE expenses SET status = "approved" WHERE id = ?', [id]);
                    }
                } else {
                    let createdAny = false;
                    if (isManagerApprover) {
                        const [users] = await conn.query('SELECT manager_id FROM users WHERE id = ?', [user_id]);
                        const managerId = users[0].manager_id;
                        if (managerId) {
                            await conn.query('INSERT INTO approvals (expense_id, approver_id, step_number, status) VALUES (?, ?, 1, "pending")', [id, managerId]);
                            createdAny = true;
                        }
                    }
                    for (const app of approvers) {
                        await conn.query('INSERT INTO approvals (expense_id, approver_id, step_number, status) VALUES (?, ?, 1, "pending")', [id, app.user_id]);
                        createdAny = true;
                    }
                    if (!createdAny) await conn.query('UPDATE expenses SET status = "approved" WHERE id = ?', [id]);
                }
            }
        }

        await conn.commit();
        res.json({ message: 'Expense updated' });
    } catch (err) {
        await conn.rollback();
        console.error(err);
        res.status(500).json({ error: 'Db error' });
    } finally {
        conn.release();
    }
};

module.exports = { parseReceipt, submitExpense, getMyExpenses, getAllExpenses, updateExpense };
