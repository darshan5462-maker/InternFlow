import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Bell, Send } from 'lucide-react';
import api from '../../services/api';
import { formatDateTime, getErrorMessage } from '../../utils/formatters';
import { SkeletonTable } from '../../components/ui/Skeleton';

export default function AdminNotificationsPage() {
  const [students, setStudents] = useState([]);
  const [sentList, setSentList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const [form, setForm] = useState({
    sendToAllStudents: true,
    recipientId: '',
    type: 'announcement',
    title: '',
    message: ''
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [studentsRes, sentRes] = await Promise.all([
        api.get('/students?limit=100'),
        api.get('/notifications/sent')
      ]);
      setStudents(studentsRes.data.data || []);
      setSentList(sentRes.data.data || []);
      if (studentsRes.data.data?.length > 0) {
        setForm((prev) => ({
          ...prev,
          recipientId: prev.recipientId || studentsRes.data.data[0].user?._id || ''
        }));
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSend = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const payload = {
        sendToAllStudents: form.sendToAllStudents,
        recipientIds: form.sendToAllStudents ? [] : [form.recipientId].filter(Boolean),
        type: form.type,
        title: form.title,
        message: form.message
      };
      const { data } = await api.post('/notifications/send', payload);
      toast.success(data.message);
      setForm((prev) => ({ ...prev, title: '', message: '' }));
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Notification Management
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Broadcast placement announcements or send targeted updates to individual students.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleSend} className="card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Send className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Send Notification
            </h2>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={form.sendToAllStudents}
                onChange={(e) =>
                  setForm({ ...form, sendToAllStudents: e.target.checked })
                }
                className="w-4 h-4 rounded border-slate-300 text-indigo-600"
              />
              <span>Broadcast to all active students</span>
            </label>
          </div>

          {!form.sendToAllStudents && (
            <div>
              <label className="label-text">Target Student</label>
              <select
                className="input-field"
                value={form.recipientId}
                onChange={(e) => setForm({ ...form, recipientId: e.target.value })}
              >
                {students.map((st) => (
                  <option key={st._id} value={st.user?._id}>
                    {st.user?.name} ({st.user?.email})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="label-text">Category</label>
            <select
              className="input-field"
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
            >
              <option value="announcement">Announcement</option>
              <option value="internship">Internship Update</option>
              <option value="interview">Interview Reminder</option>
              <option value="system">System Notice</option>
            </select>
          </div>

          <div>
            <label className="label-text">Title</label>
            <input
              type="text"
              required
              placeholder="e.g., Campus Placement Drive Schedule"
              className="input-field"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div>
            <label className="label-text">Message</label>
            <textarea
              rows={4}
              required
              minLength={5}
              placeholder="Write your message for students..."
              className="input-field"
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
            />
          </div>

          <button type="submit" disabled={sending} className="btn-primary w-full">
            <Send className="w-4 h-4" />
            {sending ? 'Sending...' : 'Send Notification'}
          </button>
        </form>

        <div className="card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Recently Sent Alerts
            </h2>
          </div>

          {loading ? (
            <SkeletonTable rows={4} />
          ) : sentList.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No notifications sent yet.
            </p>
          ) : (
            <div className="space-y-3 max-h-[28rem] overflow-y-auto pr-1">
              {sentList.map((item) => (
                <div
                  key={item._id}
                  className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {item.title}
                    </span>
                    <span className="text-slate-400">{formatDateTime(item.createdAt)}</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">{item.message}</p>
                  <p className="text-[11px] text-indigo-600 dark:text-indigo-400">
                    To: {item.recipient?.name} ({item.recipient?.email})
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
