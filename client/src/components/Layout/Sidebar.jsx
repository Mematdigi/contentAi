import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { closeMobileSidebar } from '../../store/slices/themeSlice';
import { logout } from '../../store/slices/authSlice'; 

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: 'bi-grid-1x2' },
  { to: '/generate', label: 'AI Generator', icon: 'bi-magic' },
  { to: '/history', label: 'History', icon: 'bi-clock-history' },
  { to: '/tools', label: 'Tools', icon: 'bi-tools' },
];

const SECONDARY = [
  { to: '/settings', label: 'Settings', icon: 'bi-gear' },
];

export default function Sidebar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const mobileOpen = useSelector((s) => s.theme.mobileSidebarOpen);
  const user = useSelector((s) => s.auth.user);
  
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  
  // === Modal के लिए नई State ===
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const onClick = () => dispatch(closeMobileSidebar());

  // === जब यूज़र 'Sign Out' बटन पर क्लिक करे ===
  const handleSignOutClick = () => {
    setIsDropdownOpen(false); // ड्रॉपडाउन बंद करें
    setShowLogoutModal(true); // कस्टम पॉपअप खोलें
  };

  // === जब यूज़र पॉपअप में 'Confirm Sign Out' पर क्लिक करे ===
  const confirmLogout = () => {
    dispatch(logout());
    setShowLogoutModal(false);
    navigate('/login');
  };

  const wordsUsed = user?.wordsUsed ?? 0;
  const wordsLimit = user?.wordsLimit ?? 5000;
  const progressPercent = wordsLimit > 0 ? Math.round((wordsUsed / wordsLimit) * 100) : 0;
  const planName = user?.plan ? user.plan.toUpperCase() : 'FREE';
  const userName = user?.name || 'User';
  const userInitial = userName.charAt(0).toUpperCase();

  return (
    <>
      <aside className={`sidebar ${mobileOpen ? 'is-open' : ''}`}>
        
        <div className="sidebar__scroll-content">
          <div className="sidebar__brand">
            <span className="logo-mark">CF</span>
            <span>ContentForge</span>
          </div>

          <nav className="sidebar__section">
            <div className="sidebar__section-label">Workspace</div>
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClick}
                className={({ isActive }) => `sidebar__link ${isActive ? 'is-active' : ''}`}
              >
                <i className={`bi ${item.icon}`} />
                {item.label}
              </NavLink>
            ))}
          </nav>

          <nav className="sidebar__section">
            <div className="sidebar__section-label">Account</div>
            {SECONDARY.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClick}
                className={({ isActive }) => `sidebar__link ${isActive ? 'is-active' : ''}`}
              >
                <i className={`bi ${item.icon}`} />
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        {user ? (
          <div className="sidebar__user-card">
            <div className="user-card-header">
              <div className="user-avatar">{userInitial}</div>

              <div className="user-details">
                <div 
                  className="user-name-wrap" 
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                >
                  <span className="user-name">{userName}</span>
                  <svg 
                    className={`arrow-icon ${isDropdownOpen ? 'open' : ''}`}
                    width="10" height="10" viewBox="0 0 24 24" fill="none" 
                    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                  >
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </div>
                <span className="user-plan-badge">{planName}</span>
              </div>

              {/* यहाँ handleSignOutClick इस्तेमाल किया गया है */}
              <div className="user-menu-dots" onClick={handleSignOutClick} title="Sign Out">
                ⋮
              </div>
            </div>

            {isDropdownOpen && (
              <div className="user-dropdown-menu">
                <NavLink to="/settings" className="dropdown-item" onClick={() => setIsDropdownOpen(false)}>
                  <i className="bi bi-gear me-2" /> Settings
                </NavLink>
                <NavLink to="/history" className="dropdown-item" onClick={() => setIsDropdownOpen(false)}>
                  <i className="bi bi-clock-history me-2" /> History
                </NavLink>
                <div className="dropdown-divider"></div>
                
                {/* यहाँ handleSignOutClick इस्तेमाल किया गया है */}
                <button className="dropdown-item logout-btn" onClick={handleSignOutClick}>
                  <i className="bi bi-box-arrow-right me-2" /> Sign out
                </button>
              </div>
            )}

            <div className="user-progress-section">
              <div className="user-progress-track">
                <div 
                  className="user-progress-fill" 
                  style={{ width: `${progressPercent}%` }}
                ></div>
              </div>
              
              <div className="user-progress-stats">
                <span>{wordsUsed.toLocaleString()} / {wordsLimit.toLocaleString()} words</span>
                <span>{progressPercent}%</span>
              </div>
            </div>
          </div>
        ) : null}
      </aside>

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