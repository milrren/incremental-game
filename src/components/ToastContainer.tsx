import { GameNotification } from '../../src/engine/state';

interface Props {
  notifications: GameNotification[];
  onDismiss: (id: string) => void;
}

export const ToastContainer = ({ notifications, onDismiss }: Props) => {
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
      {notifications.map((n) => (
        <div 
          key={n.id}
          className={`p-4 rounded-lg shadow-lg border-l-4 flex justify-between items-center min-w-[300px] animate-bounce-in
            ${n.type === 'gold' ? 'bg-yellow-900 border-yellow-500 text-yellow-100' : 'bg-slate-800 border-blue-500 text-white'}`}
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