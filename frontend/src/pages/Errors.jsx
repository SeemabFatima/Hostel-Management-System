import { Link } from 'react-router-dom';

export function NotFound() {
  return (
    <div className="center-screen"><div className="panel narrow">
      <h1>Page not found</h1>
      <p>The page you opened does not exist.</p>
      <Link className="btn" to="/">Go to dashboard</Link>
    </div></div>
  );
}

export function Unauthorized() {
  return (
    <div className="center-screen"><div className="panel narrow">
      <h1>You can’t open this page</h1>
      <p>Your account role does not have access to it.</p>
      <Link className="btn" to="/">Go to dashboard</Link>
    </div></div>
  );
}
