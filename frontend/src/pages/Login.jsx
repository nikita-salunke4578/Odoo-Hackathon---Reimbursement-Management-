import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { Wallet } from 'lucide-react';

const Login = () => {
    const [credentials, setCredentials] = useState({ email: '', password: '' });
    const [error, setError] = useState('');
    const { login } = useContext(AuthContext);
    const navigate = useNavigate();

    const onSubmit = async (e) => {
        e.preventDefault();
        setError('');
        try {
            const { data } = await api.post('/auth/login', credentials);
            login(data.user, data.token);
            navigate('/');
        } catch(err) {
            setError(err.response?.data?.error || 'Login failed');
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card glass-panel animate-fade-in">
                <div style={{textAlign: 'center', marginBottom: 20}}>
                   <Wallet color="var(--primary)" size={48} />
                </div>
                <h1 className="auth-title">Welcome Back</h1>
                <p className="auth-subtitle">Log in to manage your reimbursements.</p>
                
                {error && <div style={{ color: 'var(--danger)', marginBottom: 15, textAlign: 'center' }}>{error}</div>}
                
                <form onSubmit={onSubmit}>
                    <div className="input-group">
                        <label className="input-label">Email or Login ID</label>
                        <input 
                            type="text" 
                            className="glass-input" 
                            placeholder="e.g. EMP_1_2041 or email"
                            value={credentials.email}
                            onChange={(e) => setCredentials({...credentials, email: e.target.value})}
                        />
                    </div>
                    <div className="input-group">
                        <label className="input-label">Password</label>
                        <input 
                            type="password" 
                            className="glass-input" 
                            placeholder="••••••••"
                            value={credentials.password}
                            onChange={(e) => setCredentials({...credentials, password: e.target.value})}
                        />
                    </div>
                    
                    <button type="submit" className="btn-primary" style={{marginTop: 10}}>Sign In</button>
                </form>

                <div style={{ textAlign: 'center', marginTop: 25, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                    Don't have an account? <Link to="/signup" style={{ color: 'var(--primary)', textDecoration: 'none', fontWeight: 600 }}>Create Company</Link>
                </div>
            </div>
        </div>
    );
};

export default Login;
