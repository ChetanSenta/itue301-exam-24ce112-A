import { lazy, Suspense } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import NavBar from './components/NavBar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import LoginPage from './pages/LoginPage.jsx';
import BookParcelPage from './pages/BookParcelPage.jsx';
import MyParcelsPage from './pages/MyParcelsPage.jsx';

const AgentPanel = lazy(() => import('./pages/AgentPanel.jsx'));

export default function App() {
  const { pathname } = useLocation();
  return (
    <>
      <NavBar />
      <main key={pathname} className="page-enter">
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route element={<ProtectedRoute role="customer" />}>
            <Route path="/book" element={<BookParcelPage />} />
            <Route path="/my-parcels" element={<MyParcelsPage />} />
          </Route>
          <Route element={<ProtectedRoute role="agent" />}>
            <Route path="/agent" element={<Suspense fallback={<div className="panel narrow center" role="status"><span className="spinner" aria-hidden="true" />Loading agent tools…</div>}><AgentPanel /></Suspense>} />
          </Route>
          <Route path="*" element={<section className="panel narrow center">
            <h1>Page not found</h1>
            <Link className="button" to="/">Back home</Link>
          </section>} />
        </Routes>
      </main>
    </>
  );
}
