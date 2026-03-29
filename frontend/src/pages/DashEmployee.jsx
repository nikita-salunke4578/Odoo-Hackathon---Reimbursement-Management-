import React, { useState, useEffect, useContext } from 'react';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { 
    UploadCloud, Plus, FileText, Clock, CheckCircle2, 
    ArrowRight, X, DollarSign, Tag, Calendar, User, 
    MessageSquare, AlertCircle, ChevronRight, Edit2
} from 'lucide-react';

const DashEmployee = () => {
    const { user } = useContext(AuthContext);
    const [expenses, setExpenses] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [loadingOCR, setLoadingOCR] = useState(false);
    const [editingId, setEditingId] = useState(null);
    
    const [form, setForm] = useState({ 
        amount: '', 
        currency: 'USD', 
        category: 'General', 
        description: '', 
        date: new Date().toISOString().split('T')[0],
        paid_by: user?.name || '',
        remarks: '',
        status: 'draft'
    });

    const categories = ['General', 'Travel', 'Food', 'Equipment', 'Entertainment', 'Utilities', 'Others'];
    const currencies = ['USD', 'EUR', 'INR', 'GBP', 'JPY', 'CAD', 'AUD'];

    useEffect(() => {
        fetchExpenses();
    }, []);

    const fetchExpenses = async () => {
        try {
            const { data } = await api.get('/expenses/me');
            setExpenses(data);
        } catch (err) {
            console.error('Failed to fetch expenses');
        }
    };

    const handleSave = async (status) => {
        try {
            if (editingId) {
                await api.put(`/expenses/update/${editingId}`, { ...form, status });
            } else {
                await api.post('/expenses/create', { ...form, status });
            }
            setShowModal(false);
            resetForm();
            fetchExpenses();
            alert(status === 'draft' ? 'Draft saved!' : 'Expense submitted for approval!');
        } catch(err) {
            alert(err.response?.data?.error || 'Failed to save expense');
        }
    };

    const handleEdit = (exp) => {
        setEditingId(exp.id);
        setForm({
            amount: exp.amount,
            currency: exp.currency,
            category: exp.category,
            description: exp.description,
            date: new Date(exp.date).toISOString().split('T')[0],
            paid_by: exp.paid_by || user?.name,
            remarks: exp.remarks || '',
            status: exp.status
        });
        setShowModal(true);
    };

    const resetForm = () => {
        setEditingId(null);
        setForm({ 
            amount: '', 
            currency: 'USD', 
            category: 'General', 
            description: '', 
            date: new Date().toISOString().split('T')[0],
            paid_by: user?.name || '',
            remarks: '',
            status: 'draft'
        });
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setLoadingOCR(true);
        const reader = new FileReader();
        const isText = file.type === 'text/plain' || file.name.endsWith('.txt');

        reader.onloadend = async () => {
            try {
                const payload = isText ? { receipt_text: reader.result } : { receipt_image: reader.result };
                const { data } = await api.post('/expenses/ocr', payload);
                const p = data.parsed_data;

                // --- Map category to valid dropdown option ---
                const catMap = {
                    'food': 'Food', 'travel': 'Travel', 'equipment': 'Equipment',
                    'entertainment': 'Entertainment', 'utilities': 'Utilities', 'others': 'Others',
                    'general': 'General', 'ocr scan': 'General', 'receipt scan': 'General'
                };
                const mappedCategory = catMap[(p.category || '').toLowerCase()] || p.category || 'General';

                // --- Map paid_by to dropdown option ---
                let mappedPaidBy = user?.name || '';
                const rawPaid = (p.paid_by || '').toLowerCase();
                if (rawPaid.includes('company') || rawPaid.includes('card')) {
                    mappedPaidBy = 'Company Card';
                } else if (rawPaid === 'other' || rawPaid === 'others') {
                    mappedPaidBy = 'Other';
                }
                // "me", user's name, or empty → stays as user's name (default)

                // --- Map currency ---
                const validCurrencies = ['USD', 'EUR', 'INR', 'GBP', 'JPY', 'CAD', 'AUD'];
                const mappedCurrency = validCurrencies.includes(p.currency) ? p.currency : form.currency;

                setForm({
                    ...form,
                    amount: p.amount || '',
                    currency: mappedCurrency,
                    date: p.date || new Date().toISOString().split('T')[0],
                    category: mappedCategory,
                    description: p.description || '',
                    paid_by: mappedPaidBy,
                    remarks: p.remarks || ''
                });
                setShowModal(true);
            } catch(err) {
                console.error(err);
                alert('Failed to parse receipt.');
            } finally {
                setLoadingOCR(false);
            }
        };

        if (isText) reader.readAsText(file);
        else reader.readAsDataURL(file);
    };

    const stats = {
        draft: expenses.filter(e => e.status === 'draft').reduce((acc, curr) => acc + parseFloat(curr.converted_amount || 0), 0),
        pending: expenses.filter(e => e.status === 'pending').reduce((acc, curr) => acc + parseFloat(curr.converted_amount || 0), 0),
        approved: expenses.filter(e => e.status === 'approved').reduce((acc, curr) => acc + parseFloat(curr.converted_amount || 0), 0)
    };

    return (
        <div className="animate-fade-in">
            <div className="page-header" style={{ marginBottom: 20 }}>
                <div>
                   <h1 className="page-title">Expense Management</h1>
                   <p style={{color: 'var(--text-muted)', marginTop: 5}}>Track your spendings and reimbursement requests.</p>
                </div>
                <div style={{ display: 'flex', gap: 15 }}>
                    <input type="file" id="receipt-upload" style={{display:'none'}} accept="image/*" onChange={handleFileUpload} />
                    <label htmlFor="receipt-upload" className="btn-secondary" style={{display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer'}}>
                        <UploadCloud size={18}/> {loadingOCR ? 'Scanning...' : 'Upload Receipt'}
                    </label>
                    <button onClick={() => { resetForm(); setShowModal(true); }} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Plus size={18} /> New Expense
                    </button>
                </div>
            </div>

            {/* Status Summary Bar */}
            <div className="glass-panel" style={{ padding: '15px 30px', marginBottom: 30, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ textAlign: 'center', flex: 1 }}>
                    <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{stats.draft.toFixed(2)} <span style={{ fontSize: '0.8rem', fontWeight: 'normal' }}>rs</span></div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>To submit</div>
                </div>
                <ArrowRight size={20} color="var(--text-muted)" style={{ margin: '0 20px' }} />
                <div style={{ textAlign: 'center', flex: 1 }}>
                    <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{stats.pending.toFixed(2)} <span style={{ fontSize: '0.8rem', fontWeight: 'normal' }}>rs</span></div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Waiting approval</div>
                </div>
                <ArrowRight size={20} color="var(--text-muted)" style={{ margin: '0 20px' }} />
                <div style={{ textAlign: 'center', flex: 1 }}>
                    <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{stats.approved.toFixed(2)} <span style={{ fontSize: '0.8rem', fontWeight: 'normal' }}>rs</span></div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Approved</div>
                </div>
            </div>

            <div className="glass-panel">
                <h3 style={{ marginBottom: 20 }}>Expenses History</h3>
                <div className="table-responsive">
                    <table className="premium-table">
                        <thead>
                            <tr>
                                <th>Employee</th>
                                <th>Description</th>
                                <th>Date</th>
                                <th>Category</th>
                                <th>Paid By</th>
                                <th>Remarks</th>
                                <th>Amount</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {expenses.length === 0 ? (
                                <tr><td colSpan="9" style={{textAlign: 'center', color: 'var(--text-muted)', padding: 40}}>No expense records found</td></tr>
                            ) : expenses.map(e => (
                                <tr key={e.id}>
                                    <td>{user?.name}</td>
                                    <td>{e.description}</td>
                                    <td>{new Date(e.date).toLocaleDateString()}</td>
                                    <td><span className="badge badge-secondary">{e.category}</span></td>
                                    <td>{e.paid_by || 'Me'}</td>
                                    <td>{e.remarks || '—'}</td>
                                    <td>
                                        <div style={{ fontWeight: 'bold' }}>{e.amount} {e.currency}</div>
                                        {e.converted_amount != e.amount && (
                                            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>≈ {parseFloat(e.converted_amount).toFixed(2)} COMP</div>
                                        )}
                                    </td>
                                    <td>
                                        <span className={`badge badge-${e.status}`}>
                                            {e.status.charAt(0).toUpperCase() + e.status.slice(1)}
                                        </span>
                                    </td>
                                    <td>
                                        {e.status === 'draft' && (
                                            <button onClick={() => handleEdit(e)} className="btn-secondary" style={{ padding: '4px 8px' }}>
                                                <Edit2 size={14} />
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Submission Modal */}
            {showModal && (
                <div className="modal-overlay" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                    <div className="glass-panel" style={{ width: '90%', maxWidth: 700, padding: 40, position: 'relative' }}>
                        <button onClick={() => { resetForm(); setShowModal(false); }} style={{ position: 'absolute', top: 20, right: 20, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                            <X size={24} />
                        </button>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30 }}>
                            <div className="btn-secondary" style={{ borderRadius: 20, fontSize: '0.8rem', padding: '5px 15px' }}>
                                Attach Receipt
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                                <span style={{ color: form.status === 'draft' ? 'var(--primary)' : 'inherit' }}>Draft</span>
                                <ChevronRight size={14} />
                                <span>Waiting approval</span>
                                <ChevronRight size={14} />
                                <span>Approved</span>
                            </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                            <div className="input-group">
                                <label className="input-label"><FileText size={14} style={{ marginRight: 8 }} /> Description</label>
                                <input className="glass-input" value={form.description} onChange={(e) => setForm({...form, description: e.target.value})} />
                            </div>
                            <div className="input-group">
                                <label className="input-label"><Calendar size={14} style={{ marginRight: 8 }} /> Expense Date</label>
                                <input type="date" className="glass-input" value={form.date} onChange={(e) => setForm({...form, date: e.target.value})} />
                            </div>
                            <div className="input-group">
                                <label className="input-label"><Tag size={14} style={{ marginRight: 8 }} /> Category</label>
                                <select className="glass-select" value={form.category} onChange={(e) => setForm({...form, category: e.target.value})}>
                                    {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                                </select>
                            </div>
                            <div className="input-group">
                                <label className="input-label"><User size={14} style={{ marginRight: 8 }} /> Paid by</label>
                                <select className="glass-select" value={form.paid_by} onChange={(e) => setForm({...form, paid_by: e.target.value})}>
                                    <option value={user?.name}>{user?.name} (Me)</option>
                                    <option value="Company Card">Company Card</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>
                            <div className="input-group">
                                <label className="input-label"><DollarSign size={14} style={{ marginRight: 8 }} /> Total amount</label>
                                <div style={{ display: 'flex', gap: 10 }}>
                                    <input type="number" step="0.01" className="glass-input" style={{ flex: 2 }} value={form.amount} onChange={(e) => setForm({...form, amount: e.target.value})} />
                                    <select className="glass-select" style={{ flex: 1 }} value={form.currency} onChange={(e) => setForm({...form, currency: e.target.value})}>
                                        {currencies.map(c => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                </div>
                            </div>
                            <div className="input-group">
                                <label className="input-label"><MessageSquare size={14} style={{ marginRight: 8 }} /> Remarks</label>
                                <input className="glass-input" value={form.remarks} onChange={(e) => setForm({...form, remarks: e.target.value})} />
                            </div>
                        </div>

                        <div style={{ marginTop: 40, display: 'flex', gap: 15 }}>
                            <button onClick={() => handleSave('draft')} className="btn-secondary" style={{ flex: 1 }}>
                                Save as Draft
                            </button>
                            <button onClick={() => handleSave('pending')} className="btn-primary" style={{ flex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                                <CheckCircle2 size={18} /> Submit for Approval
                            </button>
                        </div>
                        
                        <div style={{ marginTop: 20, display: 'flex', gap: 10, alignItems: 'center', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                            <AlertCircle size={14} />
                            <span>Expenses will be converted to company base currency using real-time rates.</span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DashEmployee;
