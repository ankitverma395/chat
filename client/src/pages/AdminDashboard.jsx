import React, { useState, useEffect } from 'react';
import { Users, ShieldAlert, Ban, Eye } from 'lucide-react';

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    activeUsers: 1248,
    reportsToday: 12,
    bannedUsers: 45
  });

  return (
    <div className="p-8 bg-[#0f172a] min-h-screen text-white">
      <div className="max-w-6xl mx-auto">
        <header className="mb-12">
          <h1 className="text-3xl font-black mb-2">Admin Control Center</h1>
          <p className="text-slate-400">Monitor active sessions and moderation alerts.</p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {[
            { label: 'Active Users', value: stats.activeUsers, icon: Users, color: 'text-blue-400' },
            { label: 'Reports Today', value: stats.reportsToday, icon: ShieldAlert, color: 'text-amber-400' },
            { label: 'Total Banned', value: stats.bannedUsers, icon: Ban, color: 'text-red-400' },
          ].map((stat, i) => (
            <div key={i} className="glass-card p-6 flex items-center gap-4">
              <div className={`p-4 rounded-2xl bg-white/5 ${stat.color}`}>
                <stat.icon size={24} />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">{stat.label}</p>
                <p className="text-3xl font-black">{stat.value}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="glass-card overflow-hidden">
          <div className="p-6 border-b border-white/5 bg-white/5 flex justify-between items-center">
            <h2 className="font-bold">Recent Reports</h2>
            <button className="text-xs font-bold text-primary hover:underline">View All</button>
          </div>
          <div className="divide-y divide-white/5">
            {[1, 2, 3, 4, 5].map((_, i) => (
              <div key={i} className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center font-bold text-xs">
                    ID:{i+102}
                  </div>
                  <div>
                    <p className="text-sm font-bold">Nudity Reported</p>
                    <p className="text-xs text-slate-500">Reported by User 293 • 5 mins ago</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button className="p-2 bg-blue-500/10 text-blue-400 rounded-lg hover:bg-blue-500/20">
                    <Eye size={18} />
                  </button>
                  <button className="px-4 py-2 bg-red-500 text-white rounded-lg text-xs font-bold hover:bg-red-600 transition-colors">
                    BAN USER
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
