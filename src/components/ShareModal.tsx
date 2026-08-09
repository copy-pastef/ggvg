import React, { useState } from 'react';
import { Share2, Copy, Check } from 'lucide-react';

interface ShareModalProps {
  roomId: string;
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({ roomId, onClose }) => {
  const [copied, setCopied] = useState(false);
  const shareUrl = `${window.location.origin}/?room=${roomId}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white border-2 border-slate-200 rounded-3xl max-w-sm w-full p-6 shadow-2xl text-slate-800 animate-in fade-in zoom-in-95 duration-200 text-center">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5 text-left">
            <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-500/20">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-lg text-slate-900">Invite Friends</h3>
              <p className="text-xs font-semibold text-slate-500">Listen together in lockstep</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 font-bold transition flex items-center justify-center"
          >
            ✕
          </button>
        </div>

        {/* Room Code Display */}
        <div className="mb-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
          <span className="block text-xs font-bold text-slate-500 uppercase tracking-widest font-mono mb-1">ROOM CODE</span>
          <span className="text-3xl font-extrabold font-mono text-violet-700 tracking-wider">{roomId}</span>
        </div>

        {/* Share Link Input Box */}
        <div className="mb-4 space-y-1 text-left">
          <label className="text-xs font-bold text-slate-600">Direct Share Link</label>
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 font-mono font-semibold truncate focus:outline-none"
            />
            <button
              onClick={handleCopy}
              className="px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold shadow-md transition flex items-center gap-1.5 shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-300" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>

        <p className="text-[11px] font-semibold text-slate-500">
          Anyone with this link or room code can join instantly on phone or desktop.
        </p>
      </div>
    </div>
  );
};
