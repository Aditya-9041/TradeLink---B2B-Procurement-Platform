import React from 'react';
import { useApp } from '../context/AppContext';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

export default function Toast() {
  const { toast } = useApp();

  if (!toast) return null;

  const isSuccess = toast.type === 'success';
  const isDanger = toast.type === 'danger';

  return (
    <div className="toast-container">
      <div
        className={`toast-msg ${
          isSuccess ? 'toast-success' : isDanger ? 'toast-danger' : 'toast-info'
        }`}
      >
        {isSuccess ? (
          <CheckCircle2 size={18} color="var(--accent-emerald)" />
        ) : isDanger ? (
          <AlertCircle size={18} color="var(--accent-rose)" />
        ) : (
          <Info size={18} color="var(--primary-blue)" />
        )}
        <span>{toast.message}</span>
      </div>
    </div>
  );
}
