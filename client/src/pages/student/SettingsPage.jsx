import { useState } from 'react';
import toast from 'react-hot-toast';
import { KeyRound, Moon, Save, Shield, Sun } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { getErrorMessage } from '../../utils/formatters';

export default function SettingsPage() {
  const { user, refreshUser, isAdmin } = useAuth();
  const { theme, setTheme } = useTheme();

  const [name, setName] = useState(user?.name || '');
  const [prefs, setPrefs] = useState({
    applicationAlerts: user?.notificationPreferences?.applicationAlerts ?? true,
    interviewReminders: user?.notificationPreferences?.interviewReminders ?? true,
    offerAlerts: user?.notificationPreferences?.offerAlerts ?? true,
    completionUpdates: user?.notificationPreferences?.completionUpdates ?? true,
    announcements: user?.notificationPreferences?.announcements ?? true
  });
  const [savingAccount, setSavingAccount] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [savingPass, setSavingPass] = useState(false);

  const handleSaveAccount = async (e) => {
    e.preventDefault();
    setSavingAccount(true);
    try {
      await api.patch('/users/me', {
        name,
        notificationPreferences: prefs
      });
      await refreshUser();
      toast.success('Account preferences updated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingAccount(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    setSavingPass(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword
      });
      toast.success('Password changed successfully');
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {isAdmin ? 'Admin Settings' : 'Account Settings'}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manage your display preferences, notification alerts, and account security.
        </p>
      </div>

      {/* Theme Appearance */}
      <div className="card p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Appearance Theme
        </h2>
        <div className="grid grid-cols-2 gap-4 max-w-md">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`p-4 rounded-xl border text-left flex items-center gap-3 transition ${
              theme === 'light'
                ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <Sun className="w-5 h-5 text-amber-500" />
            <div>
              <p className="text-sm font-semibold">Light Mode</p>
              <p className="text-xs text-slate-500">Crisp daylight workspace</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`p-4 rounded-xl border text-left flex items-center gap-3 transition ${
              theme === 'dark'
                ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <Moon className="w-5 h-5 text-indigo-400" />
            <div>
              <p className="text-sm font-semibold">Dark Mode</p>
              <p className="text-xs text-slate-500">Low-glare slate theme</p>
            </div>
          </button>
        </div>
      </div>

      {/* Account & Notification Preferences */}
      <form onSubmit={handleSaveAccount} className="card p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-indigo-600" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Account &amp; Notification Preferences
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label-text">Display Name</label>
            <input
              type="text"
              required
              className="input-field"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div>
            <label className="label-text">Email (Read-Only)</label>
            <input
              type="email"
              disabled
              className="input-field opacity-70"
              value={user?.email || ''}
            />
          </div>
        </div>

        <div className="space-y-2.5 pt-2">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            In-App Alert Channels
          </p>
          {[
            ['applicationAlerts', 'Application status updates'],
            ['interviewReminders', 'Interview schedules & result updates'],
            ['offerAlerts', 'Offer releases & expiration alerts'],
            ['completionUpdates', 'Completion verification notices'],
            ['announcements', 'Placement cell announcements']
          ].map(([key, label]) => (
            <label key={key} className="flex items-center gap-3 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={prefs[key]}
                onChange={(e) => setPrefs({ ...prefs, [key]: e.target.checked })}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-slate-700 dark:text-slate-300">{label}</span>
            </label>
          ))}
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={savingAccount} className="btn-primary">
            <Save className="w-4 h-4" />
            {savingAccount ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>

      {/* Change Password */}
      <form onSubmit={handleChangePassword} className="card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-indigo-600" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Change Password
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="label-text">Current Password</label>
            <input
              type="password"
              required
              className="input-field"
              value={passwords.currentPassword}
              onChange={(e) =>
                setPasswords({ ...passwords, currentPassword: e.target.value })
              }
            />
          </div>
          <div>
            <label className="label-text">New Password</label>
            <input
              type="password"
              required
              minLength={8}
              className="input-field"
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
            />
          </div>
          <div>
            <label className="label-text">Confirm New Password</label>
            <input
              type="password"
              required
              minLength={8}
              className="input-field"
              value={passwords.confirmPassword}
              onChange={(e) =>
                setPasswords({ ...passwords, confirmPassword: e.target.value })
              }
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={savingPass} className="btn-secondary">
            {savingPass ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
}
