import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function NavBar() {
  const { token, role, customer, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <header>
      <nav aria-label="Main navigation">
        <Link className="brand" to="/">SwiftParcel</Link>
        {token && <>
          <div className="nav-links">
            {role === 'customer' && <>
              <NavLink to="/book">Book a parcel</NavLink>
              <NavLink to="/my-parcels">My parcels</NavLink>
            </>}
            {role === 'agent' && <NavLink to="/agent">Agent Panel</NavLink>}
          </div>
          <div className="nav-account">
            <span className="avatar" aria-hidden="true">{customer?.name?.trim().charAt(0).toUpperCase()}</span>
            <span className="identity"><strong>{customer?.name}</strong><span className="role">{role}</span></span>
            <button className="secondary" onClick={() => { logout(); navigate('/'); }}>Logout</button>
          </div>
        </>}
      </nav>
    </header>
  );
}
