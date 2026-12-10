import { useState } from 'react';
import toast from 'react-hot-toast';
import { ListTodo, Plus, CheckCircle2, Circle, Trash2, Sparkles } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

const DEFAULT_TASKS = [
  { id: 't-1', text: 'Review recent login IP addresses', done: false },
  { id: 't-2', text: 'Update password with strong generator', done: false },
  { id: 't-3', text: 'Try Privacy Blur mode on public screens', done: false },
];

const QuickChecklistWidget = ({ userIdKey = 'default' }) => {
  const { accentConfig } = useTheme();
  const storageKey = `dashboardTasks_${userIdKey}`;

  const [tasks, setTasks] = useState(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage parse failure
    }
    return DEFAULT_TASKS;
  });

  const [input, setInput] = useState('');

  const persist = (next) => {
    setTasks(next);
    localStorage.setItem(storageKey, JSON.stringify(next));
  };

  const handleAdd = (e) => {
    e.preventDefault();
    const clean = input.trim();
    if (!clean) return;
    const next = [{ id: `t-${Date.now()}`, text: clean, done: false }, ...tasks];
    persist(next);
    setInput('');
    toast.success('Task added to workspace');
  };

  const toggleTask = (id) => {
    const next = tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
    persist(next);
  };

  const removeTask = (id) => {
    const next = tasks.filter((t) => t.id !== id);
    persist(next);
  };

  const completed = tasks.filter((t) => t.done).length;
  const total = tasks.length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <ListTodo className="w-3.5 h-3.5" />
            Workspace Tasks
          </div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white mt-0.5 flex items-center gap-1.5">
            Action Checklist
            {total > 0 && pct === 100 && (
              <Sparkles className="w-4 h-4 text-emerald-500 animate-pulse" />
            )}
          </h2>
        </div>

        <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${accentConfig.badgeBg}`}>
          {completed}/{total}
        </span>
      </div>

      {/* Progress */}
      <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            pct === 100 ? 'bg-emerald-500' : accentConfig.progressBar
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Add Task Form */}
      <form onSubmit={handleAdd} className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Add a security note or task..."
          className={`flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 ${accentConfig.ringFocus}`}
        />
        <button
          type="submit"
          className={`px-3 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r ${accentConfig.gradientBtn} flex items-center gap-1 cursor-pointer active:scale-95 transition`}
        >
          <Plus className="w-3.5 h-3.5" />
          Add
        </button>
      </form>

      {/* Task List */}
      <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
        {tasks.length === 0 ? (
          <p className="text-xs text-center text-slate-400 py-5">
            No tasks yet — add one above!
          </p>
        ) : (
          tasks.map((task) => (
            <div
              key={task.id}
              className="group flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60 transition hover:border-slate-300 dark:hover:border-slate-600"
            >
              <button
                type="button"
                onClick={() => toggleTask(task.id)}
                className="flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
              >
                {task.done ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                )}
                <span
                  className={`text-xs font-medium truncate transition ${
                    task.done
                      ? 'line-through text-slate-400 dark:text-slate-500'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {task.text}
                </span>
              </button>

              <button
                type="button"
                onClick={() => removeTask(task.id)}
                aria-label="Delete task"
                className="opacity-60 sm:opacity-0 group-hover:opacity-100 p-1 rounded-lg text-slate-400 hover:text-rose-500 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default QuickChecklistWidget;
