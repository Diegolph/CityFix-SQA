import { Link } from 'react-router-dom';

export const NotFoundPage = () => (
  <div className="center-screen">
    <div className="card">
      <h1>Página no encontrada</h1>
      <Link to="/">Ir al dashboard</Link>
    </div>
  </div>
);
