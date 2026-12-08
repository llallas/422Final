import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout, cartCount } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <header className="sticky top-0 z-10 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link
          to="/"
          className="text-xl font-bold tracking-tight text-stone-900">
          Northbound Goods
        </Link>

        <nav className="flex items-center gap-5 text-sm font-medium text-stone-700">
          <Link to="/" className="hover:text-stone-950">
            Shop
          </Link>

          {user ? (
            <>
              <Link to="/orders" className="hover:text-stone-950">
                Orders
              </Link>
              <Link
                to="/cart"
                className="rounded-full bg-stone-900 px-3.5 py-1.5 text-white hover:bg-stone-800">
                Cart ({cartCount})
              </Link>
              <span className="hidden text-stone-500 sm:inline">
                Hi, {user.name}
              </span>
              <button
                onClick={handleLogout}
                className="cursor-pointer text-stone-500 hover:text-stone-900">
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="hover:text-stone-950">
                Log in
              </Link>
              <Link
                to="/signup"
                className="rounded-lg bg-stone-900 px-3.5 py-1.5 text-white hover:bg-stone-800">
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
