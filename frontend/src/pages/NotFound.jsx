import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="empty full">
      <div className="empty-emoji">🥀</div>
      <h3>This page wilted</h3>
      <p>We couldn't find what you were looking for.</p>
      <Link to="/" className="btn btn-primary">Back to today</Link>
    </div>
  );
}
