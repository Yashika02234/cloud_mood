import { Link, useNavigate } from 'react-router-dom';
import { BookHeart, LogOut, PlusCircle, LayoutDashboard, PieChart, Sparkles } from 'lucide-react';
import { useAuth } from './AuthContext';

export default function Navbar() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  if (!user) return null;

  return (
    <nav className="bg-white/80 backdrop-blur border-b border-slate-100 shadow-sm sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2 group">
              <div className="p-2 bg-primary/10 rounded-xl group-hover:bg-primary/20 transition-colors">
                <BookHeart className="w-5 h-5 text-primary" />
              </div>
              <span className="font-semibold text-lg text-slate-800">Mood Journal</span>
            </Link>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/" className="text-slate-500 hover:text-slate-800 transition-colors flex items-center gap-1 text-sm font-medium">
              <LayoutDashboard className="w-4 h-4" />
              <span className="hidden sm:inline">Dashboard</span>
            </Link>
            <Link to="/history" className="text-slate-500 hover:text-slate-800 transition-colors flex items-center gap-1 text-sm font-medium">
              <BookHeart className="w-4 h-4" />
              <span className="hidden sm:inline">History</span>
            </Link>
            <Link to="/insights" className="text-slate-500 hover:text-slate-800 transition-colors flex items-center gap-1 text-sm font-medium">
              <PieChart className="w-4 h-4" />
              <span className="hidden sm:inline">Insights</span>
            </Link>
            <Link to="/reflection" className="text-slate-500 hover:text-slate-800 transition-colors flex items-center gap-1 text-sm font-medium">
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline">Reflect</span>
            </Link>
            <Link to="/add" className="btn-primary flex items-center gap-2 text-sm !px-4 !py-2">
              <PlusCircle className="w-4 h-4" />
              <span>New Entry</span>
            </Link>
            <button
              onClick={handleLogout}
              className="text-slate-500 hover:text-red-500 transition-colors p-2 rounded-xl hover:bg-red-50 flex items-center"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
