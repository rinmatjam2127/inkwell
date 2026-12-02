import { NavLink, useNavigate } from "react-router-dom";
import { getUser, clearToken, clearUser } from "../lib/auth";

const linkClass = ({ isActive }) =>
  `text-sm ${isActive ? "font-semibold text-indigo-600" : "text-gray-600"}`;

export function NavBar() {
  const user = getUser();
  const navigate = useNavigate();

  function handleLogout() {
    clearToken();
    clearUser();
    navigate("/");
  }

  return (
    <nav className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
      <NavLink to="/" className="font-bold text-lg text-gray-900">
        Inkwell
      </NavLink>
      <div className="flex gap-4 items-center">
        <NavLink to="/" className={linkClass}>
          Feed
        </NavLink>
        {user ? (
          <>
            <NavLink to="/write" className={linkClass}>
              Write
            </NavLink>
            <span className="text-sm text-gray-600">
              Signed in as {user.displayName}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="text-sm text-gray-600 hover:text-gray-900"
            >
              Log out
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login" className={linkClass}>
              Log in
            </NavLink>
            <NavLink to="/register" className={linkClass}>
              Register
            </NavLink>
          </>
        )}
      </div>
    </nav>
  );
}
