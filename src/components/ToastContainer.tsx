import { GameNotification } from '../../src/engine/state';

interface Props {
  notifications: GameNotification[];
  onDismiss: (id: string) => void;
}

export const ToastContainer = ({ notifications, onDismiss }: Props) => {
  const getColorClass = (type: GameNotification['type']) => {
    if (type === 'gold') return 'bg-yellow-900 border-yellow-500 text-yellow-100';
    if (type === 'success') return 'bg-emerald-900 border-emerald-500 text-emerald-100';
    if (type === 'warning') return 'bg-rose-900 border-rose-500 text-rose-100';
    return 'bg-slate-800 border-blue-500 text-white';
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
      {notifications.map((n) => (
        <div 
          key={n.id}
          className={`p-4 rounded-lg shadow-lg border-l-4 flex justify-between items-center min-w-[300px] animate-bounce-in
            ${getColorClass(n.type)}`}
        >
          <span>{n.message}</span>
          <button 
            onClick={() => onDismiss(n.id)}
            className="ml-4 text-white/50 hover:text-white"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
};