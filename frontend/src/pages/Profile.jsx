import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { BadgeCheck, LogOut, Mail, Phone, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Profile = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md bg-white/95 backdrop-blur-sm rounded-2xl shadow-xl border border-slate-200/80 p-6 sm:p-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-lg">
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">{user?.name}</h1>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 mt-1">
                <BadgeCheck className="w-3.5 h-3.5" />
                {user?.isVerified ? 'Verified Account' : 'Unverified'}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-3 bg-slate-50 rounded-xl p-4 border border-slate-200/70 mb-6">
          <div className="flex items-center gap-3 text-sm">
            <User className="w-4 h-4 text-slate-400" />
            <span className="text-slate-500 w-16">Name:</span>
            <span className="font-medium text-slate-800">{user?.name}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Mail className="w-4 h-4 text-slate-400" />
            <span className="text-slate-500 w-16">Email:</span>
            <span className="font-medium text-slate-800 break-all">{user?.email}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Phone className="w-4 h-4 text-slate-400" />
            <span className="text-slate-500 w-16">Phone:</span>
            <span className="font-medium text-slate-800">{user?.phone}</span>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="w-full py-2.5 px-4 bg-red-50 hover:bg-red-100 text-red-600 text-sm font-semibold rounded-xl border border-red-200 transition flex items-center justify-center gap-2"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );
};

export default Profile;
