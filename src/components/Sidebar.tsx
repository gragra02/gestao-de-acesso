import React from 'react';
import {
  CheckSquare,
  ClipboardCheck,
  FilePlus2,
  LayoutDashboard,
  LogOut,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import { ActiveTab, DemoUser } from '../types/iam';

interface SidebarProps {
  currentUser: DemoUser;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  pendingApprovalsCount: number;
  pendingRecertificationCount: number;
  onLogout: () => void;
  onQuickSwitchUser: (user: DemoUser) => void;
  allDemoUsers: DemoUser[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentUser,
  activeTab,
  onSelectTab,
  pendingApprovalsCount,
  pendingRecertificationCount,
  onLogout,
  onQuickSwitchUser,
  allDemoUsers,
}) => {
  const navItems: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[] = [
    { id: 'dashboard', label: 'Painel de Segurança', icon: LayoutDashboard },
    { id: 'request', label: 'Solicitar Acesso', icon: FilePlus2 },
    {
      id: 'approvals',
      label: 'Aprovações',
      icon: CheckSquare,
      count: pendingApprovalsCount > 0 ? pendingApprovalsCount : undefined,
    },
    {
      id: 'recertification',
      label: 'Recertificação',
      icon: ClipboardCheck,
      count: pendingRecertificationCount > 0 ? pendingRecertificationCount : undefined,
    },
    { id: 'audit', label: 'Auditoria (SHA-256)', icon: ShieldCheck },
  ];

  return (
    <aside className="w-full lg:w-64 lg:shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col justify-between">
      <div>
        <div className="px-5 py-5 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <Shield className="h-5 w-5 text-sky-900 shrink-0" />
            <span className="text-sm font-semibold tracking-tight text-slate-900 whitespace-nowrap">
              Hospital Vida Nova
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Governança de Terceiros
          </p>
        </div>

        <nav className="p-3 space-y-1" aria-label="Navegação Principal">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0 truncate">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-white' : 'text-slate-500'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.count !== undefined && (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      active ? 'text-slate-200' : 'text-slate-500'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-slate-200 space-y-4">
        <div>
          <label
            htmlFor="quick-role-switch"
            className="block text-xs font-medium text-slate-500 mb-1.5"
          >
            Troca rápida de perfil (Demo)
          </label>
          <select
            id="quick-role-switch"
            value={currentUser.id}
            onChange={(e) => {
              const target = allDemoUsers.find((u) => u.id === e.target.value);
              if (target) onQuickSwitchUser(target);
            }}
            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-sky-800 focus:outline-none"
          >
            {allDemoUsers.map((u) => (
              <option key={u.id} value={u.id}>
                {u.role} — {u.name}
              </option>
            ))}
          </select>
        </div>

        <div className="pt-2 border-t border-slate-100">
          <div className="text-xs font-semibold text-slate-900 truncate">
            {currentUser.name}
          </div>
          <div className="text-xs text-slate-500 truncate">
            {currentUser.role} · MFA TOTP verificado
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5" />
            Encerrar sessão (Testar MFA)
          </button>
        </div>
      </div>
    </aside>
  );
};
