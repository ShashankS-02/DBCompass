import { Link } from "react-router-dom";
import { CompassMark } from "../components/Brand";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center py-24 text-center">
      <CompassMark className="h-20 w-20 animate-float" spinning />
      <p className="mt-6 font-mono text-sm text-brand-600">404 · off the map</p>
      <h1 className="mt-2 text-4xl font-bold">This page does not exist</h1>
      <p className="mt-3 text-slate-600">The compass spun around and found nothing here. Try the home page or start a new assessment.</p>
      <div className="mt-8 flex gap-3">
        <Link to="/" className="btn-ghost">
          Home
        </Link>
        <Link to="/assessments/new" className="btn-primary">
          New assessment
        </Link>
      </div>
    </div>
  );
}
