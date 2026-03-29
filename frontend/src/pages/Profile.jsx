import React, { useEffect, useState } from 'react';
import api from '../services/api';

const Profile = () => {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const loadProfile = async () => {
            try {
                const { data } = await api.get('/users/me');
                setProfile(data);
            } catch (err) {
                console.error('Failed to load profile:', err);
                setError(err.response?.data?.error || 'Unable to load profile');
            } finally {
                setLoading(false);
            }
        };

        loadProfile();
    }, []);

    if (loading) return <div style={{ padding: 30 }}>Loading profile...</div>;
    if (error) return <div style={{ padding: 30, color: 'red' }}>Error: {error}</div>;

    return (
        <div className="animate-fade-in" style={{ maxWidth: 960, margin: '0 auto' }}>
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1 className="page-title">My Profile</h1>
                    <p style={{ color: 'var(--text-muted)', marginTop: 5 }}>Personal and company profile details for your reimbursement flow.</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                    <span className="badge badge-approved" style={{ padding: '8px 14px', fontSize: '0.9rem' }}>{profile.role.toUpperCase()}</span>
                </div>
            </div>

            <div className="grid-info" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
                <div className="glass-panel" style={{ padding: 20 }}>
                    <h3>Account Information</h3>
                    <div style={{ marginTop: 10, display: 'grid', gap: 12 }}>
                        <div><strong>Name:</strong> {profile.name}</div>
                        <div><strong>Email:</strong> {profile.email}</div>
                        <div><strong>Login ID:</strong> {profile.login_id}</div>
                        <div><strong>User ID:</strong> {profile.id}</div>
                        <div><strong>Registered On:</strong> {profile.created_at ? new Date(profile.created_at).toLocaleDateString() : 'N/A'}</div>
                    </div>
                </div>

                <div className="glass-panel" style={{ padding: 20 }}>
                    <h3>Company Details</h3>
                    <div style={{ marginTop: 10, display: 'grid', gap: 12 }}>
                        <div><strong>Company:</strong> {profile.company_name || 'N/A'}</div>
                        <div><strong>Company ID:</strong> {profile.company_id}</div>
                        <div><strong>Currency:</strong> {profile.company_currency || 'N/A'}</div>
                        <div><strong>Manager:</strong> {profile.manager_name ? `${profile.manager_name} (${profile.manager_email})` : 'N/A'}</div>
                    </div>
                </div>
            </div>

            <div className="glass-panel" style={{ marginTop: 16, padding: 20 }}>
                <h3>Role-specific details</h3>

                {profile.role === 'employee' && (
                    <div>
                        <p>You report to the below manager for reimbursement approvals:</p>
                        {profile.manager_name ? (
                            <div style={{ padding: '12px 10px', background: '#0a1f3d', borderRadius: 8 }}>
                                <strong>{profile.manager_name}</strong> ({profile.manager_email})
                            </div>
                        ) : <div style={{ color: 'var(--text-muted)' }}>No manager assigned</div>}
                    </div>
                )}

                {['manager', 'director', 'finance', 'admin'].includes(profile.role) && (
                    <div>
                        <p>Team members you approve or oversee:</p>
                        {profile.reports?.length > 0 ? (
                            <div className="report-list" style={{ marginTop: 10, display: 'grid', gap: 10 }}>
                                {profile.reports.map((r) => (
                                    <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '11px 10px', borderRadius: 8, background: 'rgba(255,255,255,0.08)' }}>
                                        <div>
                                            <strong>{r.name}</strong> <span style={{ color: 'var(--text-muted)' }}>({r.role})</span>
                                            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{r.email}</div>
                                        </div>
                                        <div style={{ color: 'var(--text-muted)' }}>ID: {r.login_id}</div>
                                    </div>
                                ))}
                            </div>
                        ) : <div style={{ color: 'var(--text-muted)' }}>No direct reports assigned.</div>}
                    </div>
                )}

            </div>

            <div className="glass-panel" style={{ marginTop: 16, padding: 16 }}>
                <p style={{ color: 'var(--text-muted)', margin: 0 }}>Profile page based on users.company and managers/manages relationship configured in workflow. It shows the appropriate manager/employee network for your role.</p>
            </div>
        </div>
    );
};

export default Profile;