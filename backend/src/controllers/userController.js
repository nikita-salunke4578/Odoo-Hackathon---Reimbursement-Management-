const bcrypt = require('bcrypt');
const pool = require('../config/db');
const { sendEmail } = require('../utils/mailer');

const createUser = async (req, res) => {
    // only admin can do this
    const { name, email, role, manager_id } = req.body;
    const company_id = req.user.company_id;

    if (!name || !email || !role) {
        return res.status(400).json({ error: 'Name, email, and role are required' });
    }

    try {
        const passwordPlain = Math.random().toString(36).slice(-8);
        const hashedPw = await bcrypt.hash(passwordPlain, 10);
        const loginId = `EMP_${company_id}_${Math.floor(Math.random() * 10000)}`;

        const [result] = await pool.query(
            'INSERT INTO users (company_id, login_id, name, email, password, role, manager_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [company_id, loginId, name, email, hashedPw, role, manager_id || null]
        );

        const emailSent = await sendEmail(
            email,
            'Your Reimbursement System Credentials',
            `<h1>Welcome, ${name}!</h1>
             <p>Your account has been created by your employer.</p>
             <p><strong>Login ID:</strong> ${loginId} or ${email}</p>
             <p><strong>Password:</strong> ${passwordPlain}</p>
             <p>Please log in to submit your expenses or approve requests if you are a manager.</p>`
        );

        res.status(201).json({
            message: 'User created successfully',
            user: { id: result.insertId, login_id: loginId, name, email, role, manager_id },
            emailStatus: emailSent ? 'Sent' : 'Failed'
        });

    } catch (err) {
        console.error(err);
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Email already exists' });
        }
        res.status(500).json({ error: 'Database error' });
    }
};

const getUsers = async (req, res) => {
    try {
        const [users] = await pool.query(
            'SELECT id, login_id, name, email, role, manager_id FROM users WHERE company_id = ?',
            [req.user.company_id]
        );
        res.json(users);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
};

const sendPasswordEmail = async (req, res) => {
    const { id } = req.params;
    try {
        const [users] = await pool.query('SELECT * FROM users WHERE id = ? AND company_id = ?', [id, req.user.company_id]);
        if (users.length === 0) return res.status(404).json({ error: 'User not found' });

        const user = users[0];
        const newPasswordPlain = Math.random().toString(36).slice(-8);
        const hashedPw = await bcrypt.hash(newPasswordPlain, 10);

        await pool.query('UPDATE users SET password = ? WHERE id = ?', [hashedPw, id]);

        const emailSent = await sendEmail(
            user.email,
            'New Credentials for Reimbursement System',
            `<h1>Hello, ${user.name}</h1>
             <p>Your password has been reset securely.</p>
             <p><strong>Login ID:</strong> ${user.login_id} or ${user.email}</p>
             <p><strong>New Password:</strong> ${newPasswordPlain}</p>`
        );

        res.json({ message: 'Credentials generated and email sent', emailStatus: emailSent ? 'Sent' : 'Failed' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
};


const getMyProfile = async (req, res) => {
    try {
        const [profileRows] = await pool.query(
            `SELECT u.id, u.login_id, u.name, u.email, u.role, u.company_id, u.manager_id, u.created_at,
                    m.name as manager_name, m.email as manager_email,
                    c.name AS company_name, c.currency AS company_currency
             FROM users u
             LEFT JOIN users m ON u.manager_id = m.id
             LEFT JOIN companies c ON u.company_id = c.id
             WHERE u.id = ?`,
            [req.user.id]
        );

        if (profileRows.length === 0) {
            return res.status(404).json({ error: 'Profile not found' });
        }

        const profile = profileRows[0];

        // For manager-like roles, fetch their direct reports
        let reports = [];
        if (['manager', 'admin', 'director', 'finance'].includes(profile.role)) {
            const [rows] = await pool.query(
                'SELECT id, login_id, name, email, role FROM users WHERE manager_id = ? AND company_id = ?',
                [profile.id, profile.company_id]
            );
            reports = rows;
        }

        res.json({ ...profile, reports });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
};


module.exports = { createUser, getUsers, getMyProfile, sendPasswordEmail };
