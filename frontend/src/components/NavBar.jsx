import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function NavBar() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <header>
      <nav aria-label="Main navigation">
        <Link className="brand" to="/">SwiftParcel</Link>
        <div className="nav-links">
          {token && role === 'customer' && <>
            <Link to="/book">Book a parcel</Link><Link to="/my-parcels">My parcels</Link>
          </>}
          {token && role === 'agent' && <Link to="/agent">Agent Panel</Link>}
          {token && <button className="secondary" onClick={() => { logout(); navigate('/'); }}>Logout</button>}
        </div>
      </nav>
    </header>
  );
}
