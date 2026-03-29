const pool = require('../config/db');

const saveRule = async (req, res) => {
    const { rule_definition } = req.body;
    try {
         await pool.query('DELETE FROM approval_rules WHERE company_id = ?', [req.user.company_id]);
         await pool.query('INSERT INTO approval_rules (company_id, rule_definition) VALUES (?, ?)', 
            [req.user.company_id, JSON.stringify(rule_definition)]
         );
         res.json({ message: 'Rules saved successfully' });
    } catch(err) {
         res.status(500).json({ error: 'Database error' });
    }
};

const getRules = async (req, res) => {
    try {
         const [rules] = await pool.query('SELECT rule_definition FROM approval_rules WHERE company_id = ?', [req.user.company_id]);
         // Parse JSON if necessary, though if it was saved properly, some sql libraries return an object automatically.
         let definition = rules.length ? rules[0].rule_definition : [];
         if (typeof definition === 'string') {
			try { definition = JSON.parse(definition); } catch(e){}
         }
         res.json({ rule_definition: definition });
    } catch(err) {
         res.status(500).json({ error: 'Database error' });
    }
}

const getPendingApprovals = async (req, res) => {
    try {
        const [approvals] = await pool.query(`
            SELECT a.id as approval_id, a.step_number, e.*, u.name as employee_name
            FROM approvals a 
            JOIN expenses e ON a.expense_id = e.id
            JOIN users u ON e.user_id = u.id
            WHERE a.status = 'pending' AND e.company_id = ?
            AND (a.approver_id = ? OR a.approver_id IS NULL)
        `, [req.user.company_id, req.user.id]);
        
        res.json(approvals);
    } catch(err) {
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
        
        const [appr] = await conn.query('SELECT expense_id, step_number FROM approvals WHERE id = ?', [id]);
        if (appr.length === 0) throw new Error("Approval request not found");

        const expenseId = appr[0].expense_id;
        const currentStep = appr[0].step_number;

        if (status === 'rejected') {
            await conn.query('UPDATE expenses SET status = "rejected" WHERE id = ?', [expenseId]);
        } else if (status === 'approved') {
            const [rulesData] = await conn.query('SELECT rule_definition FROM approval_rules WHERE company_id = ?', [req.user.company_id]);
            
            let rules = [];
            if (rulesData.length) {
                let def = rulesData[0].rule_definition;
                rules = typeof def === 'string' ? JSON.parse(def) : def;
            }
            
            const nextStepRule = rules.find(r => r.step === currentStep + 1);

            if (!nextStepRule) {
                // Path fully approved
                await conn.query('UPDATE expenses SET status = "approved" WHERE id = ?', [expenseId]);
            } else {
                await conn.query('UPDATE expenses SET current_step = ? WHERE id = ?', [currentStep + 1, expenseId]);
                
                if (nextStepRule.type === 'specific_role') {
                    await conn.query('INSERT INTO approvals (expense_id, step_number, status) VALUES (?, ?, "pending")', [expenseId, currentStep + 1]);
                } else if (nextStepRule.type === 'specific_user') {
                    await conn.query('INSERT INTO approvals (expense_id, approver_id, step_number, status) VALUES (?, ?, ?, "pending")', [expenseId, nextStepRule.approver_id, currentStep + 1]);
                } else {
                     // fallback or direct manager assumption bypassed 
                     await conn.query('INSERT INTO approvals (expense_id, step_number, status) VALUES (?, ?, "pending")', [expenseId, currentStep + 1]);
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

module.exports = { saveRule, getRules, getPendingApprovals, updateApproval };
