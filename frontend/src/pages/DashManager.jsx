import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Check, X, Filter, BarChart3, Clock, CheckCircle2, AlertCircle, Search } from 'lucide-react';

const DashManager = () => {
    const [allApprovals, setAllApprovals] = useState([]);
    const [filteredApprovals, setFilteredApprovals] = useState([]);
    const [statusFilter, setStatusFilter] = useState('all');
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        fetchAll();
    }, []);

    useEffect(() => {
        applyFilters();
    }, [allApprovals, statusFilter, searchTerm]);

    const fetchAll = async () => {
        try {
            const { data } = await api.get('/approvals/pending'); // This now returns everything for admins
            setAllApprovals(data);
        } catch (err) {
            console.error('Failed to fetch approvals');
        }
    };

    const applyFilters = () => {
        let docs = [...allApprovals];
        
        if (statusFilter !== 'all') {
            docs = docs.filter(a => a.approval_status === statusFilter);
        }
        
        if (searchTerm) {
            const low = searchTerm.toLowerCase();
            docs = docs.filter(a => 
                a.employee_name.toLowerCase().includes(low) || 
                a.description.toLowerCase().includes(low)
            );
        }
        
        setFilteredApprovals(docs);
    };

    const handleAction = async (id, status) => {
        const comments = prompt(`Add a comment for ${status} (Optional)`);
        if (comments === null) return;

        try {
            await api.post(`/approvals/update/${id}`, { status, comments });
            fetchAll();
        } catch(err) {
            alert('Action failed');
        }
    };

    const stats = {
        total: allApprovals.length,
        pending: allApprovals.filter(a => a.approval_status === 'pending').length,
        approved: allApprovals.filter(a => a.approval_status === 'approved').length,
        rejected: allApprovals.filter(a => a.approval_status === 'rejected').length
    };

    return (
        <div className="animate-fade-in">
            <div className="page-header">
                <div>
                   <h1 className="page-title">Approvals Dashboard</h1>
                   <p style={{color: 'var(--text-muted)', marginTop: 5}}>Manage and review expense claims across the organization.</p>
                </div>
            </div>

            {/* Statistics Cards */}
            <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20, marginBottom: 30 }}>
                <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: 15 }}>
                     <div style={{ background: 'rgba(255,255,255,0.05)', padding: 12, borderRadius: 12 }}>
                        <BarChart3 size={24} color="var(--primary)" />
                     </div>
                     <div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Claims</div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{stats.total}</div>
                     </div>
                </div>
                <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: 15 }}>
                     <div style={{ background: 'rgba(245, 158, 11, 0.1)', padding: 12, borderRadius: 12 }}>
                        <Clock size={24} color="#f59e0b" />
                     </div>
                     <div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Pending</div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#f59e0b' }}>{stats.pending}</div>
                     </div>
                </div>
                <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: 15 }}>
                     <div style={{ background: 'rgba(16, 185, 129, 0.1)', padding: 12, borderRadius: 12 }}>
                        <CheckCircle2 size={24} color="#10b981" />
                     </div>
                     <div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Approved</div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#10b981' }}>{stats.approved}</div>
                     </div>
                </div>
                <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: 15 }}>
                     <div style={{ background: 'rgba(239, 68, 68, 0.1)', padding: 12, borderRadius: 12 }}>
                        <AlertCircle size={24} color="#ef4444" />
                     </div>
                     <div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Rejected</div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#ef4444' }}>{stats.rejected}</div>
                     </div>
                </div>
            </div>

            <div className="glass-panel">
                <div className="flex-between" style={{ marginBottom: 25 }}>
                   <div style={{ display: 'flex', gap: 10 }}>
                      <button 
                        onClick={() => setStatusFilter('all')} 
                        className={statusFilter === 'all' ? 'btn-primary' : 'btn-secondary'}
                        style={{ padding: '8px 16px', fontSize: '0.85rem' }}
                      >All</button>
                      <button 
                        onClick={() => setStatusFilter('pending')} 
                        className={statusFilter === 'pending' ? 'btn-primary' : 'btn-secondary'}
                        style={{ padding: '8px 16px', fontSize: '0.85rem' }}
                      >Pending</button>
                      <button 
                        onClick={() => setStatusFilter('approved')} 
                        className={statusFilter === 'approved' ? 'btn-primary' : 'btn-secondary'}
                        style={{ padding: '8px 16px', fontSize: '0.85rem' }}
                      >Approved</button>
                      <button 
                        onClick={() => setStatusFilter('rejected')} 
                        className={statusFilter === 'rejected' ? 'btn-primary' : 'btn-secondary'}
                        style={{ padding: '8px 16px', fontSize: '0.85rem' }}
                      >Rejected</button>
                   </div>
                   <div className="search-container" style={{ position: 'relative' }}>
                      <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                      <input 
                         className="glass-input" 
                         style={{ paddingLeft: 35, width: 250, marginBottom: 0 }} 
                         placeholder="Search employee or desc..."
                         value={searchTerm}
                         onChange={(e) => setSearchTerm(e.target.value)}
                      />
                   </div>
                </div>

                <div className="table-responsive">
                    <table className="premium-table">
                        <thead>
                            <tr>
                                <th>Employee</th>
                                <th>Category</th>
                                <th>Cost</th>
                                <th>Date</th>
                                <th>Workflow State</th>
                                <th>Approval Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredApprovals.length === 0 ? (
                                <tr><td colSpan="7" style={{textAlign: 'center', color: 'var(--text-muted)', padding: 40}}>No matching records found</td></tr>
                            ) : filteredApprovals.map(a => (
                                <tr key={a.approval_id}>
                                    <td>
                                        <div style={{ fontWeight: 600 }}>{a.employee_name}</div>
                                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>ID: {a.user_id}</div>
                                    </td>
                                    <td><span className="badge badge-secondary">{a.category}</span></td>
                                    <td>
                                        <div style={{ fontWeight: 'bold' }}>{a.amount} {a.currency}</div>
                                        {a.converted_amount !== a.amount && (
                                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>≈ {a.converted_amount} COMP</div>
                                        )}
                                    </td>
                                    <td>{new Date(a.date).toLocaleDateString()}</td>
                                    <td><span className="badge badge-pending" style={{ background: 'rgba(255,255,255,0.05)' }}>Step {a.step_number}</span></td>
                                    <td>
                                        <span className={`badge badge-${a.approval_status}`}>
                                            {a.approval_status.charAt(0).toUpperCase() + a.approval_status.slice(1)}
                                        </span>
                                    </td>
                                    <td>
                                        {a.approval_status === 'pending' ? (
                                            <div style={{display:'flex', gap: 10}}>
                                                <button onClick={() => handleAction(a.approval_id, 'approved')} className="btn-success" style={{ padding: '6px 12px', display:'flex', alignItems:'center', gap:5, fontSize: '0.8rem' }}>
                                                    <Check size={14} /> Approve
                                                </button>
                                                <button onClick={() => handleAction(a.approval_id, 'rejected')} className="btn-danger" style={{ padding: '6px 12px', display:'flex', alignItems:'center', gap:5, fontSize: '0.8rem' }}>
                                                    <X size={14} /> Reject
                                                </button>
                                            </div>
                                        ) : (
                                            <div style={{ fontSize: '0.8rem', fontStyle: 'italic', color: 'var(--text-muted)' }}>
                                                {a.comments || 'No comments'}
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default DashManager;
