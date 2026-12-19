import { BookOpen, ClipboardCheck, GraduationCap, LogOut, Users } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to={user.role === 'TRAINER' ? '/trainer' : '/employee'} className="brand">
          <span className="brand-icon">
            <GraduationCap size={20} />
          </span>
          <span>TrainHub</span>
        </NavLink>

        <nav className="nav-links" aria-label="Main navigation">
          {user.role === 'EMPLOYEE' ? (
            <>
              <NavLink
                to="/employee"
                end
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <BookOpen size={16} />
                Available Trainings
              </NavLink>
              <NavLink
                to="/employee/enrollments"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <ClipboardCheck size={16} />
                My Enrollments
              </NavLink>
            </>
          ) : (
            <>
              <NavLink
                to="/trainer"
                end
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <BookOpen size={16} />
                Manage Trainings
              </NavLink>
              <NavLink
                to="/trainer/enrollments"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <Users size={16} />
                Enrollment Overview
              </NavLink>
            </>
          )}
        </nav>

        <div className="nav-user">
          <div className="user-pill">
            <span style={{ fontWeight: 600 }}>{user.name}</span>
            <span className={`role-chip ${user.role.toLowerCase()}`}>{user.role}</span>
          </div>
          <button type="button" onClick={handleLogout} className="btn btn-secondary btn-sm">
            <LogOut size={15} />
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
