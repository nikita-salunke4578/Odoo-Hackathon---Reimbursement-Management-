import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { Wallet } from 'lucide-react';

const AdminSignup = () => {
    const [form, setForm] = useState({ company_name: '', name: '', email: '', password: '', country: 'US' });
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const onSubmit = async (e) => {
        e.preventDefault();
        setError('');
        try {
            await api.post('/auth/register', form);
            navigate('/login');
        } catch(err) {
            setError(err.response?.data?.error || 'Signup failed');
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card glass-panel animate-fade-in">
                <div style={{textAlign: 'center', marginBottom: 20}}>
                   <Wallet color="var(--primary)" size={48} />
                </div>
                <h1 className="auth-title">Create Company</h1>
                <p className="auth-subtitle">Set up your reimbursement environment.</p>
                
                {error && <div style={{ color: 'var(--danger)', marginBottom: 15, textAlign: 'center' }}>{error}</div>}
                
                <form onSubmit={onSubmit}>
                    <div className="input-group">
                        <label className="input-label">Company Name</label>
                        <input className="glass-input" required 
                            value={form.company_name} onChange={(e) => setForm({...form, company_name: e.target.value})} />
                    </div>
                    <div className="input-group">
                        <label className="input-label">Admin Name</label>
                        <input className="glass-input" required 
                            value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} />
                    </div>
                    <div className="input-group">
                        <label className="input-label">Email</label>
                        <input type="email" className="glass-input" required 
                            value={form.email} onChange={(e) => setForm({...form, email: e.target.value})} />
                    </div>
                    <div className="input-group">
                        <label className="input-label">Password</label>
                        <input type="password" className="glass-input" required 
                            value={form.password} onChange={(e) => setForm({...form, password: e.target.value})} />
                    </div>
                    <div className="input-group">
                        <label className="input-label">Country</label>
                        <select className="glass-select" value={form.country} onChange={(e) => setForm({...form, country: e.target.value})}>
                             <option value="US">United States (USD)</option>
                             <option value="UK">United Kingdom (GBP)</option>
                             <option value="IN">India (INR)</option>
                        </select>
                    </div>
                    
                    <button type="submit" className="btn-primary" style={{marginTop: 10}}>Register</button>
                </form>

                <div style={{ textAlign: 'center', marginTop: 25, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                    Already have an account? <Link to="/login" style={{ color: 'var(--primary)', textDecoration: 'none', fontWeight: 600 }}>Sign In</Link>
                </div>
            </div>
        </div>
    );
};

export default AdminSignup;
