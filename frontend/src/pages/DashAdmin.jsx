import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { UserPlus, Mail, Settings } from 'lucide-react';

const DashAdmin = () => {
    const [users, setUsers] = useState([]);
    const [form, setForm] = useState({ name: '', email: '', role: 'employee', manager_id: '' });
    const [rules, setRules] = useState([]);

    useEffect(() => {
        fetchUsers();
        fetchRules();
    }, []);

    const fetchUsers = async () => {
        const { data } = await api.get('/users');
        setUsers(data);
    };

    const fetchRules = async () => {
        const { data } = await api.get('/approvals/rules');
        setRules(data.rule_definition || []);
    };

    const createUser = async (e) => {
        e.preventDefault();
        try {
            await api.post('/users/create', { ...form, manager_id: form.manager_id || null });
            setForm({ name: '', email: '', role: 'employee', manager_id: '' });
            fetchUsers();
        } catch(err) {
            alert(err.response?.data?.error || 'Failed to create user');
        }
    };

    const sendEmail = async (id) => {
        try {
            await api.post(`/users/send-password-email/${id}`);
            alert('Email sent successfully!');
        } catch(err) {
            alert('Failed to send email');
        }
    };

    const saveRules = async () => {
        try {
            const standardRule = [
                { step: 1, type: 'manager' }
            ];
            await api.post('/approvals/rules', { rule_definition: standardRule });
            fetchRules();
            alert('Rules updated to standard direct-manager sequence');
        } catch(err) {
            alert('Failed to update rules');
        }
    };

    return (
        <div className="animate-fade-in">
            <div className="page-header">
                <div>
                   <h1 className="page-title">Manage Team</h1>
                   <p style={{color: 'var(--text-muted)', marginTop: 5}}>Organize employees, assigning roles and managers.</p>
                </div>
                <button onClick={saveRules} className="btn-secondary" style={{display: 'flex', gap: 8, alignItems: 'center'}}>
                    <Settings size={18}/> Reset Default Rule
                </button>
            </div>

            <div className="glass-panel" style={{marginBottom: 30}}>
                <h3 style={{marginBottom: 20}}>Add New Staff</h3>
                <form onSubmit={createUser} style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 15, alignItems: 'end' }}>
                    <div className="input-group" style={{marginBottom: 0}}>
                        <label className="input-label">Name</label>
                        <input className="glass-input" required value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} />
                    </div>
                    <div className="input-group" style={{marginBottom: 0}}>
                        <label className="input-label">Email</label>
                        <input className="glass-input" required type="email" value={form.email} onChange={(e) => setForm({...form, email: e.target.value})} />
                    </div>
                    <div className="input-group" style={{marginBottom: 0}}>
                        <label className="input-label">Role</label>
                        <select className="glass-select" value={form.role} onChange={(e) => setForm({...form, role: e.target.value})}>
                            <option value="employee">Employee</option>
                            <option value="manager">Manager</option>
                            <option value="finance">Finance</option>
                            <option value="director">Director</option>
                        </select>
                    </div>
                    <div className="input-group" style={{marginBottom: 0}}>
                        <label className="input-label">Direct Manager (ID)</label>
                        <select className="glass-select" value={form.manager_id} onChange={(e) => setForm({...form, manager_id: e.target.value})}>
                            <option value="">None</option>
                            {users.map(u => (
                                <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                            ))}
                        </select>
                    </div>
                    <button type="submit" className="btn-primary" style={{display:'flex', alignItems:'center', justifyContent:'center', gap: 10}}>
                        <UserPlus size={18} /> Add User
                    </button>
                </form>
            </div>

            <div className="glass-panel">
                <h3 style={{marginBottom: 10}}>Directory</h3>
                <table className="premium-table">
                    <thead>
                        <tr>
                            <th>Login ID</th>
                            <th>Name</th>
                            <th>Role</th>
                            <th>Email</th>
                            <th>Manager ID</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map(u => (
                            <tr key={u.id}>
                                <td><span className="badge badge-pending">{u.login_id}</span></td>
                                <td>{u.name}</td>
                                <td><span className="badge badge-approved">{u.role}</span></td>
                                <td>{u.email}</td>
                                <td>{u.manager_id || '—'}</td>
                                <td>
                                    <button onClick={() => sendEmail(u.id)} className="btn-secondary" style={{padding: '6px 12px', display:'flex', alignItems:'center', gap:5}}>
                                        <Mail size={14}/> Gen Password
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default DashAdmin;
