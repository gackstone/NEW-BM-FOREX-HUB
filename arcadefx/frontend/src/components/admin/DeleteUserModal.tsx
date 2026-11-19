import React, { useState } from 'react';
import { UserSummary } from '../../types/userManagement';

interface DeleteUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserSummary | null;
  onSuccess: () => void;
}

export const DeleteUserModal: React.FC<DeleteUserModalProps> = ({
  isOpen,
  onClose,
  user,
  onSuccess,
}) => {
  const [confirmationInput, setConfirmationInput] = useState('');
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen || !user) return null;

  const isConfirmationValid =
    confirmationInput.trim().toLowerCase() === user.email.toLowerCase() ||
    confirmationInput.trim() === 'DELETE';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConfirmationValid) {
      setErrorMessage(`Please type "${user.email}" or "DELETE" to confirm deletion.`);
      return;
    }
    if (reason.trim().length < 5) {
      setErrorMessage('Please provide a mandatory deletion reason (minimum 5 characters).');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const token = localStorage.getItem('token') || localStorage.getItem('sb-access-token') || localStorage.getItem('admin_token') || '';
      const response = await fetch(`/api/v1/admin/users/${user.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          confirmationText: confirmationInput.trim(),
          reason: reason.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok || (data.success === false && !data.message)) {
        throw new Error(data.error || data.message || 'Failed to delete user account.');
      }

      setConfirmationInput('');
      setReason('');
      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'An unexpected error occurred.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-xl bg-slate-900 border border-slate-800 p-6 shadow-2xl text-slate-100">
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">Permanent / Soft-Delete User</h3>
              <p className="text-xs text-slate-400">Ledger preserved for regulatory compliance; account permanently disabled</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="rounded-lg bg-rose-500/5 p-3 border border-rose-500/20 text-sm">
            <div className="flex justify-between py-1">
              <span className="text-slate-400">Target Email:</span>
              <span className="font-semibold text-rose-300">{user.email}</span>
            </div>
            <div className="flex justify-between py-1 border-t border-rose-500/10">
              <span className="text-slate-400">Account ID:</span>
              <span className="font-mono text-xs text-slate-400">{user.id}</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">
              Type <span className="font-mono text-rose-400 font-bold">DELETE</span> or user email to confirm:
            </label>
            <input
              type="text"
              value={confirmationInput}
              onChange={(e) => setConfirmationInput(e.target.value)}
              placeholder="DELETE"
              className="w-full rounded-lg bg-slate-950 border border-slate-800 p-2.5 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 font-mono"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">
              Mandatory Deletion Reason <span className="text-rose-400">*</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="State the audit / compliance reason for deleting this user account..."
              rows={2}
              className="w-full rounded-lg bg-slate-950 border border-slate-800 p-2.5 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
              required
            />
          </div>

          {errorMessage && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
              {errorMessage}
            </div>
          )}

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium text-slate-400 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !isConfirmationValid}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'Deleting...' : 'Confirm Account Deletion'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
