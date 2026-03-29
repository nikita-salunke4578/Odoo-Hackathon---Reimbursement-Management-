import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { UploadCloud, Plus } from 'lucide-react';

const DashEmployee = () => {
    const [expenses, setExpenses] = useState([]);
    const [form, setForm] = useState({ amount: '', currency: 'USD', category: '', description: '', date: '' });
    const [loadingOCR, setLoadingOCR] = useState(false);

    useEffect(() => {
        fetchExpenses();
    }, []);

    const fetchExpenses = async () => {
        const { data } = await api.get('/expenses/me');
        setExpenses(data);
    };

    const submitExpense = async (e) => {
        e.preventDefault();
        try {
            await api.post('/expenses/create', form);
            setForm({ amount: '', currency: 'USD', category: '', description: '', date: '' });
            fetchExpenses();
        } catch(err) {
            alert('Failed to submit expense');
        }
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setLoadingOCR(true);
        const reader = new FileReader();
        reader.onloadend = async () => {
            try {
                const { data } = await api.post('/expenses/ocr', { receipt_image: reader.result });
                setForm({
                    ...form,
                    amount: data.parsed_data.amount || '',
                    date: data.parsed_data.date || '',
                    category: data.parsed_data.category || '',
                    description: data.parsed_data.description || ''
                });
                alert('Receipt scanned successfully! Form prepopulated with parsed data.');
            } catch(err) {
                alert('Failed to parse receipt.');
            } finally {
                setLoadingOCR(false);
            }
        };
        reader.readAsDataURL(file);
    };

    return (
        <div className="animate-fade-in">
            <div className="page-header">
                <div>
                   <h1 className="page-title">My Expenses</h1>
                   <p style={{color: 'var(--text-muted)', marginTop: 5}}>Submit new expenses and track past claims.</p>
                </div>
            </div>

            <div className="glass-panel" style={{marginBottom: 30}}>
                <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: 20}}>
                    <h3>New Claim</h3>
                    <div>
                        <input type="file" id="receipt-upload" style={{display:'none'}} accept="image/*" onChange={handleFileUpload} />
                        <label htmlFor="receipt-upload" className="btn-secondary" style={{display: 'flex', gap: 8, alignItems: 'center'}}>
                            <UploadCloud size={18}/> {loadingOCR ? 'Scanning via Tesseract...' : 'Auto-fill Receipt (OCR)'}
                        </label>
                    </div>
                </div>

                <form onSubmit={submitExpense} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1.5fr 1fr 0.5fr', gap: 15, alignItems: 'end' }}>
                    <div className="input-group" style={{marginBottom: 0}}>
                        <label className="input-label">Amount</label>
                        <input className="glass-input" required type="number" step="0.01" value={form.amount} onChange={(e) => setForm({...form, amount: e.target.value})} />
                    </div>
                    <div className="input-group" style={{marginBottom: 0}}>
                        <label className="input-label">Currency</label>
                        <select className="glass-select" value={form.currency} onChange={(e) => setForm({...form, currency: e.target.value})}>
                            <option value="USD">USD</option>
                            <option value="EUR">EUR</option>
                            <option value="INR">INR</option>
                            <option value="GBP">GBP</option>
                        </select>
                    </div>
                    <div className="input-group" style={{marginBottom: 0}}>
                        <label className="input-label">Category</label>
                        <input className="glass-input" required value={form.category} onChange={(e) => setForm({...form, category: e.target.value})} />
                    </div>
                    <div className="input-group" style={{marginBottom: 0}}>
                        <label className="input-label">Description</label>
                        <input className="glass-input" required value={form.description} onChange={(e) => setForm({...form, description: e.target.value})} />
                    </div>
                    <div className="input-group" style={{marginBottom: 0}}>
                        <label className="input-label">Date</label>
                        <input type="date" className="glass-input" required value={form.date} onChange={(e) => setForm({...form, date: e.target.value})} />
                    </div>
                    <button type="submit" className="btn-primary" style={{display:'flex', alignItems:'center', justifyContent:'center', padding: '14px 0'}}>
                        <Plus size={20} />
                    </button>
                </form>
            </div>

            <div className="glass-panel">
                <h3 style={{marginBottom: 10}}>History</h3>
                <table className="premium-table">
                    <thead>
                        <tr>
                            <th>Amount</th>
                            <th>Category</th>
                            <th>Description</th>
                            <th>Date</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {expenses.length === 0 ? (
                            <tr><td colSpan="5" style={{textAlign: 'center', color: 'var(--text-muted)', padding: 30}}>No history found</td></tr>
                        ) : expenses.map(e => (
                            <tr key={e.id}>
                                <td><strong style={{color: 'var(--text-main)'}}>{e.amount} {e.currency}</strong></td>
                                <td>{e.category}</td>
                                <td>{e.description}</td>
                                <td>{new Date(e.date).toLocaleDateString()}</td>
                                <td>
                                    <span className={`badge badge-${e.status}`}>
                                        {e.status}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default DashEmployee;
