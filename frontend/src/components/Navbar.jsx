import { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContext';
import './Navbar.css';

export default function Navbar() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-brand">
          <span className="navbar-logo">🔒</span>
          Medical Steganography
        </Link>
        
        <div className="navbar-menu">
          {user ? (
            <>
              <div className="navbar-user">
                <span className="navbar-email">{user.email}</span>
                <button 
                  onClick={handleLogout}
                  className="navbar-button logout-button"
                >
                  <span className="button-icon">🚪</span>
                  Logout
                </button>
              </div>
            </>
          ) : (
            <div className="navbar-auth">
              <Link to="/login" className="navbar-button login-button">
                <span className="button-icon">🔑</span>
                Login
              </Link>
              <Link to="/register" className="navbar-button register-button">
                <span className="button-icon">📝</span>
                Register
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}