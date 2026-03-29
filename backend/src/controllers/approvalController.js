const pool = require('../config/db');

const saveRule = async (req, res) => {
    const { target_user_id, category, description, rule_definition } = req.body;
    try {
         await pool.query('DELETE FROM approval_rules WHERE company_id = ? AND user_id = ? AND category = ?', [req.user.company_id, target_user_id, category]);
         await pool.query('INSERT INTO approval_rules (company_id, user_id, category, description, rule_definition) VALUES (?, ?, ?, ?, ?)', 
            [req.user.company_id, target_user_id, category, description, JSON.stringify(rule_definition)]
         );
         res.json({ message: 'Rules saved successfully' });
    } catch(err) {
         console.error(err);
         res.status(500).json({ error: 'Database error' });
    }
};

const getRules = async (req, res) => {
    try {
         const [rules] = await pool.query('SELECT user_id, category, description, rule_definition FROM approval_rules WHERE company_id = ?', [req.user.company_id]);
         res.json(rules);
    } catch(err) {
         res.status(500).json({ error: 'Database error' });
    }
}

const getRuleByUserAndCategory = async (req, res) => {
    const { userId, category } = req.params;
    try {
        const [rules] = await pool.query('SELECT description, rule_definition FROM approval_rules WHERE company_id = ? AND user_id = ? AND category = ?', [req.user.company_id, userId, category]);
        if (rules.length) {
            let def = rules[0].rule_definition;
            if (typeof def === 'string') def = JSON.parse(def);
            res.json({ description: rules[0].description, rule_definition: def });
        } else {
            res.status(404).json({ error: 'Rule not found' });
        }
    } catch(err) {
        res.status(500).json({ error: 'Db error' });
    }
}

const getPendingApprovals = async (req, res) => {
    try {
        let query = `
            SELECT a.id as approval_id, a.status as approval_status, a.step_number, a.comments, e.*, u.name as employee_name
            FROM approvals a 
            JOIN expenses e ON a.expense_id = e.id
            JOIN users u ON e.user_id = u.id
            WHERE e.company_id = ?
        `;
        let params = [req.user.company_id];

        if (req.user.role !== 'admin') {
            query += " AND (a.approver_id = ? OR a.approver_id IS NULL)";
            params.push(req.user.id);
        }
        
        const [approvals] = await pool.query(query, params);
        res.json(approvals);
    } catch(err) {
        console.error(err);
        res.status(500).json({ error: 'Db error' });
    }
};

const updateApproval = async (req, res) => {
    const { id } = req.params;
    const { status, comments } = req.body;
    
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        await conn.query('UPDATE approvals SET status = ?, comments = ? WHERE id = ?', [status, comments, id]);
        
        const [appr] = await conn.query('SELECT expense_id, step_number, approver_id FROM approvals WHERE id = ?', [id]);
        if (appr.length === 0) throw new Error("Approval request not found");

        const expenseId = appr[0].expense_id;
        const currentStep = appr[0].step_number;
        const currentApproverId = appr[0].approver_id;

        if (status === 'rejected') {
            await conn.query('UPDATE expenses SET status = "rejected" WHERE id = ?', [expenseId]);
            await conn.query('UPDATE approvals SET status = "rejected" WHERE expense_id = ? AND status = "pending"', [expenseId]);
        } else if (status === 'approved') {
            const [expenseData] = await conn.query('SELECT user_id, company_id, category FROM expenses WHERE id = ?', [expenseId]);
            const userId = expenseData[0].user_id;
            const expenseCategory = expenseData[0].category;

            const [rulesData] = await conn.query('SELECT rule_definition FROM approval_rules WHERE company_id = ? AND user_id = ? AND category = ?', [expenseData[0].company_id, userId, expenseCategory]);
            let rule = null;
            if (rulesData.length) {
                rule = typeof rulesData[0].rule_definition === 'string' ? JSON.parse(rulesData[0].rule_definition) : rulesData[0].rule_definition;
            }

            if (!rule) {
                await conn.query('UPDATE expenses SET status = "approved" WHERE id = ?', [expenseId]);
            } else {
                const isSequence = rule.is_sequence || false;
                const minPercentage = rule.min_percentage || 0;
                const approvers = rule.approvers || [];

                if (isSequence) {
                    let nextApproverId = null;
                    // Sequence: Manager (step 1 if isManagerApprover) -> list[0] -> list[1]...
                    const [userResult] = await conn.query('SELECT manager_id FROM users WHERE id = ?', [userId]);
                    const managerId = userResult[0].manager_id;

                    if (rule.is_manager_approver && parseInt(currentApproverId) === parseInt(managerId) && currentStep === 1) {
                         // Current was manager, next is first in list
                         if (approvers.length > 0) nextApproverId = approvers[0].user_id;
                    } else {
                         // Find in list
                         const idx = approvers.findIndex(a => parseInt(a.user_id) === parseInt(currentApproverId));
                         if (idx !== -1 && idx < approvers.length - 1) {
                             nextApproverId = approvers[idx+1].user_id;
                         }
                    }

                    if (nextApproverId) {
                        await conn.query('INSERT INTO approvals (expense_id, approver_id, step_number, status) VALUES (?, ?, ?, "pending")', 
                            [expenseId, nextApproverId, currentStep + 1, 'pending']);
                        await conn.query('UPDATE expenses SET current_step = ? WHERE id = ?', [currentStep + 1, expenseId]);
                    } else {
                        await conn.query('UPDATE expenses SET status = "approved" WHERE id = ?', [expenseId]);
                    }
                } else {
                    // Parallel: Check if threshold met
                    const [results] = await conn.query('SELECT approver_id, status FROM approvals WHERE expense_id = ?', [expenseId]);
                    const totalRules = (rule.is_manager_approver ? 1 : 0) + approvers.length;
                    const approvedCount = results.filter(r => r.status === 'approved').length;
                    
                    const requiredUserIds = approvers.filter(a => a.required).map(a => parseInt(a.user_id));
                    const allRequiredApproved = requiredUserIds.every(reqId => 
                        results.find(r => parseInt(r.approver_id) === reqId)?.status === 'approved'
                    );

                    const percentageMet = (approvedCount / totalRules) * 100 >= minPercentage;
                    const allResponded = results.length === totalRules && results.every(r => r.status !== 'pending');

                    if (allRequiredApproved && percentageMet && (allResponded || minPercentage > 0)) {
                         // If it's percentage based, we might approve early. 
                         // But if it's "Hybrid", we should be careful.
                         await conn.query('UPDATE expenses SET status = "approved" WHERE id = ?', [expenseId]);
                    }
                }
            }
        }
        
        await conn.commit();
        res.json({ message: 'Approval updated' });
    } catch(err) {
        await conn.rollback();
        console.error(err);
        res.status(500).json({ error: 'DB Error' });
    } finally {
        conn.release();
    }
};

module.exports = { saveRule, getRules, getRuleByUserAndCategory, getPendingApprovals, updateApproval };
