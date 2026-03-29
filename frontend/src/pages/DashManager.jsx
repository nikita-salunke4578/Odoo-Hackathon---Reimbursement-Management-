import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Check, X } from 'lucide-react';

const DashManager = () => {
    const [approvals, setApprovals] = useState([]);

    useEffect(() => {
        fetchPending();
    }, []);

    const fetchPending = async () => {
        const { data } = await api.get('/approvals/pending');
        setApprovals(data);
    };

    const handleAction = async (id, status) => {
        const comments = prompt(`Add a comment for ${status} (Optional)`);
        if (comments === null) return;

        try {
            await api.post(`/approvals/update/${id}`, { status, comments });
            fetchPending();
        } catch(err) {
            alert('Action failed');
        }
    };

    return (
        <div className="animate-fade-in">
            <div className="page-header">
                <div>
                   <h1 className="page-title">Pending Approvals</h1>
                   <p style={{color: 'var(--text-muted)', marginTop: 5}}>Review expenses requested by your team.</p>
                </div>
            </div>

            <div className="glass-panel">
                <table className="premium-table">
                    <thead>
                        <tr>
                            <th>Employee</th>
                            <th>Cost</th>
                            <th>Description</th>
                            <th>Date</th>
                            <th>Current Step</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {approvals.length === 0 ? (
                            <tr><td colSpan="6" style={{textAlign: 'center', color: 'var(--text-muted)', padding: 30}}>No pending requests</td></tr>
                        ) : approvals.map(a => (
                            <tr key={a.approval_id}>
                                <td>{a.employee_name}</td>
                                <td><strong style={{color: 'var(--text-main)'}}>{a.amount} {a.currency}</strong></td>
                                <td>{a.description}</td>
                                <td>{new Date(a.date).toLocaleDateString()}</td>
                                <td><span className="badge badge-pending">Step {a.step_number}</span></td>
                                <td>
                                    <div style={{display:'flex', gap: 10}}>
                                        <button onClick={() => handleAction(a.approval_id, 'approved')} className="btn-success" style={{display:'flex', alignItems:'center', gap:5}}>
                                            <Check size={14} /> Approve
                                        </button>
                                        <button onClick={() => handleAction(a.approval_id, 'rejected')} className="btn-danger" style={{display:'flex', alignItems:'center', gap:5}}>
                                            <X size={14} /> Reject
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default DashManager;
