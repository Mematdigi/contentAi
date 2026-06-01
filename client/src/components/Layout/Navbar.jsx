import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useLocation } from 'react-router-dom';
import { Dropdown } from 'react-bootstrap';
import { toggleTheme, toggleMobileSidebar } from '../../store/slices/themeSlice';
import { logout } from '../../store/slices/authSlice';

const TITLES = {
  '/dashboard': 'Dashboard',
  '/generate': 'AI Article Generator',
  '/history': 'Article History',
  '/tools': 'Tools',
  '/settings': 'Settings',
};

export default function Navbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const themeMode = useSelector((s) => s.theme.mode);
  const user = useSelector((s) => s.auth.user);

  // === Modal के लिए State ===
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // === Modal Open करने का फंक्शन ===
  const handleSignOutClick = () => {
    setShowLogoutModal(true);
  };

  // === Confirm Sign Out का फंक्शन ===
  const confirmLogout = () => {
    dispatch(logout());
    setShowLogoutModal(false);
    navigate('/login');
  };

  // Match exact path first, then fall back to a prefix (so /articles/:id
  // shows "Article" rather than nothing).
  const title =
    TITLES[pathname] ||
    (pathname.startsWith('/articles/') ? 'Article' : 'ContentForge');

  const initials = user?.name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <header className="app-navbar">
        <div className="d-flex align-items-center gap-2">
          <button
            className="icon-button d-md-none"
            onClick={() => dispatch(toggleMobileSidebar())}
            aria-label="Open menu"
          >
            <i className="bi bi-list" />
          </button>
          <div className="app-navbar__title">{title}</div>
        </div>

        <div className="app-navbar__actions">
          <button
            className="icon-button"
            onClick={() => dispatch(toggleTheme())}
            aria-label="Toggle theme"
            title={`Switch to ${themeMode === 'dark' ? 'light' : 'dark'} mode`}
          >
            <i className={`bi ${themeMode === 'dark' ? 'bi-sun' : 'bi-moon-stars'}`} />
          </button>

          <Dropdown align="end">
            <Dropdown.Toggle as="button" className="icon-button" style={{ width: 'auto', padding: '0 0.6rem' }}>
              <span
                style={{
                  display: 'inline-grid',
                  placeItems: 'center',
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  background: 'var(--brand-gradient)',
                  color: '#fff',
                  fontWeight: 600,
                  fontSize: '0.8rem',
                  marginRight: 8,
                }}
              >
                {initials || 'U'}
              </span>
              <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>{user?.name}</span>
            </Dropdown.Toggle>
            <Dropdown.Menu>
              <Dropdown.Item onClick={() => navigate('/settings')}>
                <i className="bi bi-gear me-2" /> Settings
              </Dropdown.Item>
              <Dropdown.Item onClick={() => navigate('/history')}>
                <i className="bi bi-clock-history me-2" /> History
              </Dropdown.Item>
              <Dropdown.Divider />
              
              {/* === यहाँ onClick पर handleSignOutClick लगा दिया गया है === */}
              <Dropdown.Item onClick={handleSignOutClick}>
                <i className="bi bi-box-arrow-right me-2" /> Sign out
              </Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown>
        </div>
      </header>

      {/* === कस्टम Sign Out Modal (Pop-up) === */}
      {showLogoutModal && (
        <div className="custom-modal-overlay">
          <div className="custom-modal">
            
            <div className="custom-modal-header">
              <div className="custom-modal-title">
                <i className="bi bi-exclamation-triangle text-warning"></i> 
                <span>Confirm Sign Out</span>
              </div>
              <button className="close-btn" onClick={() => setShowLogoutModal(false)}>
                <i className="bi bi-x-lg"></i>
              </button>
            </div>

            <div className="custom-modal-body">
              <div className="warning-box">
                <i className="bi bi-info-circle warning-icon"></i>
                <p>
                  <strong>Important Notice:</strong> Once you sign out, you will need to log in again to access your workspace. Please make sure your work is saved before proceeding.
                </p>
              </div>
            </div>

            <div className="custom-modal-footer">
              <button className="btn-modal-cancel" onClick={() => setShowLogoutModal(false)}>
                <i className="bi bi-x-lg"></i> Cancel
              </button>
              <button className="btn-modal-confirm" onClick={confirmLogout}>
                <i className="bi bi-check-lg"></i> Confirm Sign Out
              </button>
            </div>
            
          </div>
        </div>
      )}
    </>
  );
}