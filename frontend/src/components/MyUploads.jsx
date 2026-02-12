import { useEffect, useState } from 'react';
import { Copy, Trash2, RefreshCw, Shield, Globe } from 'lucide-react';
import toast from 'react-hot-toast';
import { deleteUpload, getMyUploads } from '../services/api';
import { copyToClipboard, formatDate, formatFileSize, getShareableUrl } from '../utils/helpers';

export default function MyUploads({ refreshKey = 0 }) {
  const [uploads, setUploads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    fetchUploads();
  }, [refreshKey]);

  async function fetchUploads() {
    try {
      setLoading(true);
      const response = await getMyUploads();
      setUploads(response.data.uploads || []);
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to load uploads';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(uploadId) {
    const shouldDelete = window.confirm('Delete this upload permanently?');
    if (!shouldDelete) return;

    try {
      setDeletingId(uploadId);
      await deleteUpload(uploadId);
      setUploads((current) => current.filter((upload) => upload.uniqueId !== uploadId));
      toast.success('Upload deleted');
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to delete upload';
      toast.error(message);
    } finally {
      setDeletingId(null);
    }
  }

  async function handleCopy(link) {
    const copied = await copyToClipboard(link);
    if (copied) {
      toast.success('Link copied');
    } else {
      toast.error('Failed to copy link');
    }
  }

  return (
    <div className="card mt-6">
      <div className="mb-5 flex items-center justify-between gap-4">
        <p className="section-title mb-0">My Uploads</p>
        <button
          type="button"
          onClick={fetchUploads}
          className="btn-secondary inline-flex items-center gap-2"
          disabled={loading}
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-gray-600">Loading...</p>
      ) : uploads.length === 0 ? (
        <p className="text-sm text-gray-600">No uploads.</p>
      ) : (
        <div className="space-y-2">
          {uploads.map((upload) => {
            const link = getShareableUrl(upload.uniqueId);
            return (
              <div key={upload.uniqueId} className="soft-panel p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 break-all">
                      {upload.type === 'text' ? 'Text Upload' : upload.fileName}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {upload.type === 'file' && upload.fileSize ? `${formatFileSize(upload.fileSize)} • ` : ''}
                      {formatDate(upload.expiresAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs ${
                        upload.accessLevel === 'owner'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-pink-100 text-pink-700'
                      }`}
                    >
                      {upload.accessLevel === 'owner' ? (
                        <Shield className="w-3 h-3" />
                      ) : (
                        <Globe className="w-3 h-3" />
                      )}
                      {upload.accessLevel === 'owner' ? 'Owner' : 'Public'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(link)}
                      className="rounded-lg p-2 text-gray-600 hover:bg-gray-100"
                      title="Copy link"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(upload.uniqueId)}
                      className="rounded-lg p-2 text-red-600 hover:bg-red-50 disabled:opacity-60"
                      title="Delete upload"
                      disabled={deletingId === upload.uniqueId}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
