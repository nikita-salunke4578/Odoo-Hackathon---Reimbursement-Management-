import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Settings, Users, Plus, Trash2, Check, X, ShieldCheck, Tag } from 'lucide-react';

const DashApprovalRules = () => {
    const [users, setUsers] = useState([]);
    const [targetUser, setTargetUser] = useState('');
    const [category, setCategory] = useState('General');
    const [description, setDescription] = useState('');
    const [managerId, setManagerId] = useState('');
    const [isManagerApprover, setIsManagerApprover] = useState(false);
    const [isSequence, setIsSequence] = useState(false);
    const [minPercentage, setMinPercentage] = useState(0);
    const [approvers, setApprovers] = useState([]); // [{ user_id: '', required: false }]

    const categories = ['General', 'Travel', 'Food', 'Equipment', 'Entertainment', 'Utilities', 'Others'];

    useEffect(() => {
        fetchUsers();
    }, []);

    useEffect(() => {
        if (targetUser && category) {
            fetchUserRule(targetUser, category);
            // Also set default manager from user record
            const user = users.find(u => u.id === parseInt(targetUser));
            if (user) {
                setManagerId(user.manager_id || '');
            }
        } else {
            resetForm();
        }
    }, [targetUser, category, users]);

    const fetchUsers = async () => {
        try {
            const { data } = await api.get('/users');
            setUsers(data);
        } catch (err) {
            console.error('Failed to fetch users');
        }
    };

    const fetchUserRule = async (userId, cat) => {
        try {
            const { data } = await api.get(`/approvals/rules/${userId}/${cat}`);
            if (data && data.rule_definition) {
                const def = data.rule_definition;
                setDescription(data.description || '');
                setIsManagerApprover(def.is_manager_approver || false);
                setIsSequence(def.is_sequence || false);
                setMinPercentage(def.min_percentage || 0);
                setApprovers(def.approvers || []);
            } else {
                resetForm();
            }
        } catch (err) {
            resetForm();
        }
    };

    const resetForm = () => {
        setDescription('');
        setIsManagerApprover(false);
        setIsSequence(false);
        setMinPercentage(0);
        setApprovers([]);
    };

    const addApprover = () => {
        setApprovers([...approvers, { user_id: '', required: false }]);
    };

    const removeApprover = (index) => {
        const newApprovers = [...approvers];
        newApprovers.splice(index, 1);
        setApprovers(newApprovers);
    };

    const updateApprover = (index, field, value) => {
        const newApprovers = [...approvers];
        newApprovers[index][field] = value;
        setApprovers(newApprovers);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        if (!targetUser) {
            alert('Please select a user first');
            return;
        }

        const ruleDefinition = {
            is_manager_approver: isManagerApprover,
            is_sequence: isSequence,
            min_percentage: parseInt(minPercentage),
            approvers: approvers.filter(a => a.user_id !== '')
        };

        try {
            await api.post('/approvals/rules', {
                target_user_id: targetUser,
                category,
                description,
                rule_definition: ruleDefinition
            });
            alert('Rule saved successfully!');
        } catch (err) {
            alert('Failed to save rule');
        }
    };

    return (
        <div className="animate-fade-in">
            <div className="page-header">
                <div>
                   <h1 className="page-title">Approval Rules</h1>
                   <p style={{color: 'var(--text-muted)', marginTop: 5}}>Define how expenses are approved based on user and category.</p>
                </div>
            </div>

            <form onSubmit={handleSave} className="rule-form">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40 }}>
                    {/* Left Column */}
                    <div className="glass-panel">
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                            <div className="input-group">
                                <label className="input-label">Select User</label>
                                <select 
                                    className="glass-select" 
                                    value={targetUser} 
                                    onChange={(e) => setTargetUser(e.target.value)}
                                    required
                                >
                                    <option value="">Select an employee...</option>
                                    {users.map(u => (
                                        <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                                    ))}
                                </select>
                            </div>
                            <div className="input-group">
                                <label className="input-label">Select Category</label>
                                <select 
                                    className="glass-select" 
                                    value={category} 
                                    onChange={(e) => setCategory(e.target.value)}
                                    required
                                >
                                    {categories.map(cat => (
                                        <option key={cat} value={cat}>{cat}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="input-group">
                            <label className="input-label">Description about rules</label>
                            <input 
                                className="glass-input" 
                                placeholder="e.g. Special rule for Travel expenses"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                            />
                        </div>

                        <div className="input-group">
                            <label className="input-label">Manager:</label>
                            <select 
                                className="glass-select" 
                                value={managerId}
                                disabled
                            >
                                <option value="">No manager set</option>
                                {users.filter(u => u.role === 'manager' || u.role === 'admin' || u.role === 'finance' || u.role === 'director').map(u => (
                                    <option key={u.id} value={u.id}>{u.name}</option>
                                ))}
                            </select>
                            <small style={{color:'var(--text-muted)', marginTop: 5, display:'block'}}>
                                Initially set on user record. Admin can change manager in Manage Team.
                            </small>
                        </div>

                        <div style={{ marginTop: 30, display: 'flex', alignItems: 'center', gap: 10 }}>
                            <button type="submit" className="btn-primary" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                                <ShieldCheck size={18} /> Save Rule for {category}
                            </button>
                        </div>
                    </div>

                    {/* Right Column */}
                    <div className="glass-panel">
                        <div className="flex-between" style={{ marginBottom: 20 }}>
                            <h3 style={{ margin: 0 }}>Approvers for {category}</h3>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <label style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                                    Is manager an approver? 
                                    <input 
                                        type="checkbox" 
                                        checked={isManagerApprover} 
                                        onChange={(e) => setIsManagerApprover(e.target.checked)}
                                    />
                                </label>
                            </div>
                        </div>
                        
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 20, fontStyle: 'italic' }}>
                            If "is manager an approver" is checked, the request goes to the manager first.
                        </p>

                        <div className="approvers-list" style={{ maxHeight: 300, overflowY: 'auto', marginBottom: 20 }}>
                            <table className="premium-table" style={{ fontSize: '0.85rem' }}>
                                <thead>
                                    <tr>
                                        <th>User</th>
                                        <th style={{ textAlign: 'center' }}>Required</th>
                                        <th></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {approvers.map((appr, idx) => (
                                        <tr key={idx}>
                                            <td>
                                                <select 
                                                    className="glass-select" 
                                                    style={{ padding: '4px 8px' }}
                                                    value={appr.user_id}
                                                    onChange={(e) => updateApprover(idx, 'user_id', e.target.value)}
                                                >
                                                    <option value="">Select approver...</option>
                                                    {users.filter(u => u.id !== parseInt(targetUser)).map(u => (
                                                        <option key={u.id} value={u.id}>{u.name}</option>
                                                    ))}
                                                </select>
                                            </td>
                                            <td style={{ textAlign: 'center' }}>
                                                <input 
                                                    type="checkbox" 
                                                    checked={appr.required}
                                                    onChange={(e) => updateApprover(idx, 'required', e.target.checked)}
                                                />
                                            </td>
                                            <td style={{ textAlign: 'right' }}>
                                                <button 
                                                    type="button" 
                                                    className="btn-secondary" 
                                                    style={{ padding: 4, background: 'rgba(239, 68, 68, 0.1)' }}
                                                    onClick={() => removeApprover(idx)}
                                                >
                                                    <Trash2 size={14} color="#ef4444" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {approvers.length === 0 && (
                                <p style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>No additional approvers assigned for this category</p>
                            )}
                        </div>

                        <button 
                            type="button" 
                            className="btn-secondary" 
                            style={{ width: '100%', marginBottom: 30, display:'flex', alignItems:'center', justifyContent:'center', gap: 10 }}
                            onClick={addApprover}
                        >
                            <Plus size={16} /> Add Approver
                        </button>

                        <div style={{ padding: 15, background: 'rgba(255,255,255,0.03)', borderRadius: 10 }}>
                            <div style={{ marginBottom: 15 }}>
                                <label style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <input 
                                        type="checkbox" 
                                        checked={isSequence}
                                        onChange={(e) => setIsSequence(e.target.checked)}
                                    />
                                    <strong>Approvers Sequence</strong>
                                </label>
                                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 5 }}>
                                    If checked, requests flow one by one. If not, all approvers are notified at once.
                                </p>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: 15 }}>
                                <label style={{ fontSize: '0.9rem' }}>Minimum Approval percentage:</label>
                                <div style={{ display:'flex', alignItems:'center', gap: 5 }}>
                                    <input 
                                        type="number" 
                                        className="glass-input" 
                                        style={{ width: 60, padding: '5px 10px' }}
                                        value={minPercentage}
                                        onChange={(e) => setMinPercentage(e.target.value)}
                                        min="0"
                                        max="100"
                                    />
                                    <span>%</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </form>
        </div>
    );
};

export default DashApprovalRules;
