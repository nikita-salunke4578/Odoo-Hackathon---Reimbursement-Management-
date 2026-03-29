import React, { useContext } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { LayoutDashboard, Users, LogOut, Wallet, CheckSquare, Settings, UserCircle } from 'lucide-react';

const SidebarLayout = ({ children }) => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="dashboard-layout">
      <div className="sidebar animate-fade-in">
        <div className="sidebar-logo">
           <Wallet color="var(--primary)" />
           Reimburse
        </div>
        
        {user?.role === 'admin' && (
          <>
            <NavLink to="/admin" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
              <Users size={18} /> Manage Team
            </NavLink>
            <NavLink to="/admin/rules" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
              <Settings size={18} /> Approval Rules
            </NavLink>
          </>
        )}
        
        {['manager', 'finance', 'director', 'admin'].includes(user?.role) && (
          <NavLink to="/manager" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
            <CheckSquare size={18} /> Approvals
          </NavLink>
        )}
        
        {user?.role !== 'admin' && (
          <NavLink to="/employee" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
            <LayoutDashboard size={18} /> My Expenses
          </NavLink>
        )}

        <div style={{ marginTop: 'auto' }}>
           <div style={{ padding: '15px', color: 'var(--text-muted)', fontSize: '0.85rem', background: 'rgba(0,0,0,0.2)', borderRadius: 10, marginBottom: 15 }}>
              Logged in as<br/>
              <strong style={{color: 'white', display: 'block', margin: '5px 0'}}>{user?.name}</strong>
              <span className="badge badge-approved">{user?.role}</span>
           </div>
           <NavLink to="/profile" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
             <UserCircle size={18}/> My Profile
           </NavLink>
           <button onClick={handleLogout} className="nav-link" style={{ width: '100%', background: 'none', border:'none', cursor:'pointer' }}>
             <LogOut size={18}/> Logout
           </button>
        </div>
      </div>
      <div className="main-content">
        {children}
      </div>
    </div>
  );
};

export default SidebarLayout;
