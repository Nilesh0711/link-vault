import { useState } from 'react';
import { Copy, Check, ArrowLeft, ExternalLink, Clock, Lock, Eye, Trash2, Shield, Globe } from 'lucide-react';
import { copyToClipboard, formatDate, getTimeRemaining } from '../utils/helpers';
import toast from 'react-hot-toast';

export default function UploadResult({ result, onReset, onDelete, deleting = false }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const success = await copyToClipboard(result.shareableUrl);
    if (success) {
      setCopied(true);
      toast.success('Link copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error('Failed to copy link');
    }
  };

  return (
    <div className="soft-shell min-h-screen px-4 py-8 sm:py-10">
      <div className="relative z-10 mx-auto max-w-3xl">
        <div className="card">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-pink-100">
              <Check className="h-7 w-7 text-pink-500" />
            </div>
            <h2 className="display-title text-3xl font-semibold text-gray-900">Link Created</h2>
          </div>

          <div className="mb-6">
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={result.shareableUrl}
                readOnly
                className="input-field flex-1 bg-gray-50 font-mono text-sm"
              />
              <button
                onClick={handleCopy}
                className="btn-primary inline-flex flex-shrink-0 items-center justify-center gap-2"
              >
                {copied ? (
                  <>
                    <Check className="h-5 w-5" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-5 w-5" />
                    Copy
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="soft-panel mb-7 space-y-3 p-5">
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 flex-shrink-0 text-gray-500" />
              <div>
                <p className="text-sm text-gray-600">{getTimeRemaining(result.expiresAt)} ({formatDate(result.expiresAt)})</p>
              </div>
            </div>

            {result.fileName && (
              <div className="flex items-start gap-3">
                <ExternalLink className="mt-0.5 h-5 w-5 flex-shrink-0 text-gray-500" />
                <div>
                  <p className="text-sm text-gray-600 break-all">{result.fileName}</p>
                </div>
              </div>
            )}

            {result.hasPassword && (
              <div className="flex items-start gap-3">
                <Lock className="mt-0.5 h-5 w-5 flex-shrink-0 text-gray-500" />
                <div>
                  <p className="text-sm text-gray-600">Password protected</p>
                </div>
              </div>
            )}

            {result.maxViews && (
              <div className="flex items-start gap-3">
                <Eye className="mt-0.5 h-5 w-5 flex-shrink-0 text-gray-500" />
                <div>
                  <p className="text-sm text-gray-600">Max {result.maxViews} views</p>
                </div>
              </div>
            )}

            {result.oneTimeView && (
              <div className="flex items-start gap-3">
                <Eye className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-500" />
                <div>
                  <p className="text-sm text-gray-600">One-time view</p>
                </div>
              </div>
            )}

            <div className="flex items-start gap-3">
              {result.accessLevel === 'owner' ? (
                <Shield className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600" />
              ) : (
                <Globe className="mt-0.5 h-5 w-5 flex-shrink-0 text-pink-500" />
              )}
              <div>
                <p className="text-sm text-gray-600">
                  {result.accessLevel === 'owner' ? 'Owner-only' : 'Link-based'}
                </p>
              </div>
            </div>
          </div>

          <div className="mb-6 rounded-xl border-2 border-[#f0d8e2] bg-white p-3">
            <p className="text-sm text-gray-600">Shown once.</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={onReset}
              className="btn-secondary flex-1 min-w-[160px] flex items-center justify-center gap-2"
            >
              <ArrowLeft className="h-5 w-5" />
              New Upload
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="btn-secondary flex flex-1 min-w-[160px] items-center justify-center gap-2 text-red-700 hover:bg-red-100"
              disabled={!onDelete || deleting}
            >
              <Trash2 className="h-5 w-5" />
              {deleting ? 'Deleting...' : 'Delete Now'}
            </button>
            <a
              href={result.shareableUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary flex flex-1 min-w-[180px] items-center justify-center gap-2"
            >
              <ExternalLink className="h-5 w-5" />
              View Content
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
