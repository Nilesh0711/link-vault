import { useEffect, useState } from 'react';
import { Upload, FileText, Link2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import UploadResult from '../components/UploadResult';
import AuthPanel from '../components/AuthPanel';
import MyUploads from '../components/MyUploads';
import { uploadText, uploadFile, deleteUpload } from '../services/api';
import { getShareableUrl, getMinDateTime, isFileTypeAllowed } from '../utils/helpers';
import { useAuth } from '../context/AuthContext';

export default function Home() {
  const { authReady, isAuthenticated, user } = useAuth();

  const [uploadType, setUploadType] = useState('text');
  const [textContent, setTextContent] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [expiryDate, setExpiryDate] = useState('');
  const [password, setPassword] = useState('');
  const [maxViews, setMaxViews] = useState('');
  const [oneTimeView, setOneTimeView] = useState(false);
  const [accessLevel, setAccessLevel] = useState('link');
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [uploadsRefreshKey, setUploadsRefreshKey] = useState(0);

  useEffect(() => {
    if (!isAuthenticated && accessLevel === 'owner') {
      setAccessLevel('link');
    }
  }, [isAuthenticated, accessLevel]);

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error('File size exceeds 10MB limit');
      event.target.value = '';
      return;
    }

    if (!isFileTypeAllowed(file)) {
      toast.error('This file type is blocked for security reasons');
      event.target.value = '';
      return;
    }

    setSelectedFile(file);
  };

  const removeFile = () => {
    setSelectedFile(null);
    const fileInput = document.getElementById('file-upload');
    if (fileInput) fileInput.value = '';
  };

  const resetForm = () => {
    setUploadResult(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (uploadType === 'text' && !textContent.trim()) {
      toast.error('Please enter some text to upload');
      return;
    }

    if (uploadType === 'file' && !selectedFile) {
      toast.error('Please select a file to upload');
      return;
    }

    if (accessLevel === 'owner' && !isAuthenticated) {
      toast.error('Please login to create owner-only links');
      return;
    }

    setIsUploading(true);

    try {
      let result;

      if (uploadType === 'text') {
        result = await uploadText({
          content: textContent,
          expiresAt: expiryDate || null,
          password: password || null,
          maxViews: maxViews ? parseInt(maxViews, 10) : null,
          oneTimeView,
          accessLevel,
        });
      } else {
        const formData = new FormData();
        formData.append('file', selectedFile);
        if (expiryDate) formData.append('expiresAt', expiryDate);
        if (password) formData.append('password', password);
        if (maxViews) formData.append('maxViews', maxViews);
        formData.append('oneTimeView', oneTimeView);
        formData.append('accessLevel', accessLevel);

        result = await uploadFile(formData);
      }

      if (result.success) {
        setUploadResult({
          ...result.data,
          shareableUrl: getShareableUrl(result.data.uniqueId),
        });

        setTextContent('');
        setSelectedFile(null);
        setExpiryDate('');
        setPassword('');
        setMaxViews('');
        setOneTimeView(false);
        setAccessLevel('link');
        setShowAdvanced(false);

        const fileInput = document.getElementById('file-upload');
        if (fileInput) fileInput.value = '';

        setUploadsRefreshKey((value) => value + 1);
        toast.success('Upload successful');
      }
    } catch (error) {
      const message =
        error.response?.data?.error ||
        error.response?.data?.errors?.[0] ||
        'Upload failed. Please try again.';
      toast.error(message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteCurrentUpload = async () => {
    if (!uploadResult) return;

    const shouldDelete = window.confirm('Delete this upload permanently?');
    if (!shouldDelete) return;

    try {
      setIsDeleting(true);
      await deleteUpload(uploadResult.uniqueId, uploadResult.deleteToken || null);
      setUploadResult(null);
      setUploadsRefreshKey((value) => value + 1);
      toast.success('Upload deleted');
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to delete upload';
      toast.error(message);
    } finally {
      setIsDeleting(false);
    }
  };

  if (uploadResult) {
    return (
      <UploadResult
        result={uploadResult}
        onReset={resetForm}
        onDelete={handleDeleteCurrentUpload}
        deleting={isDeleting}
      />
    );
  }

  return (
    <div className="soft-shell min-h-screen py-8 px-4 sm:py-10">
      <div className="relative z-10 mx-auto grid max-w-7xl gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="space-y-6">
          <div className="card">
            <h1 className="display-title text-4xl font-bold leading-none text-gray-900">LinkVault</h1>
          </div>
          <AuthPanel />
        </aside>

        <main className="space-y-6">
          <section className="card">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="inline-flex w-full rounded-xl border-2 border-[#f4cad8] bg-[#fff3f8] p-1 sm:w-auto">
                <button
                  type="button"
                  onClick={() => setUploadType('text')}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                    uploadType === 'text' ? 'bg-white text-[#4d2f3a]' : 'text-[#875e70]'
                  }`}
                >
                  <FileText className="h-4 w-4" />
                  Text
                </button>
                <button
                  type="button"
                  onClick={() => setUploadType('file')}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                    uploadType === 'file' ? 'bg-white text-[#4d2f3a]' : 'text-[#875e70]'
                  }`}
                >
                  <Upload className="h-4 w-4" />
                  File
                </button>
              </div>

              {uploadType === 'text' ? (
                <textarea
                  value={textContent}
                  onChange={(event) => setTextContent(event.target.value)}
                  placeholder="Text"
                  className="input-field min-h-[280px] resize-y font-mono text-sm"
                  required
                />
              ) : !selectedFile ? (
                <div className="relative">
                  <input
                    type="file"
                    onChange={handleFileChange}
                    className="hidden"
                    id="file-upload"
                    required
                  />
                  <label
                    htmlFor="file-upload"
                    className="flex cursor-pointer items-center justify-center rounded-2xl border-2 border-dashed border-[#f6c7d7] bg-[#fff6fa] px-6 py-14 transition-colors hover:border-[#ff90ab]"
                  >
                    <Upload className="h-8 w-8 text-[#dd7f9c]" />
                  </label>
                </div>
              ) : (
                <div className="flex items-center justify-between rounded-2xl border-2 border-[#f4cad8] bg-[#fff6fa] p-4">
                  <div className="min-w-0 flex items-center gap-3">
                    <FileText className="h-6 w-6 flex-shrink-0 text-[#df7092]" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-gray-900">{selectedFile.name}</p>
                      <p className="text-xs text-gray-500">{(selectedFile.size / 1024).toFixed(2)} KB</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={removeFile}
                    className="rounded-lg p-2 text-gray-500 transition-colors hover:bg-red-50 hover:text-red-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              <div className="soft-panel">
                <button
                  type="button"
                  onClick={() => setShowAdvanced((value) => !value)}
                  className="flex w-full items-center justify-between text-left"
                >
                  <span className="section-title !mb-0">Options</span>
                  <span className="text-sm font-semibold text-[#9c6175]">{showAdvanced ? 'Hide' : 'Show'}</span>
                </button>

                {showAdvanced && (
                  <div className="mt-4 space-y-4 border-t-2 border-[#f0d8e2] pt-4">
                    <input
                      type="datetime-local"
                      value={expiryDate}
                      onChange={(event) => setExpiryDate(event.target.value)}
                      min={getMinDateTime()}
                      className="input-field"
                    />

                    <input
                      type="password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Password"
                      className="input-field"
                      minLength={4}
                      maxLength={128}
                    />

                    <input
                      type="number"
                      value={maxViews}
                      onChange={(event) => setMaxViews(event.target.value)}
                      placeholder="Max views"
                      min="1"
                      className="input-field"
                    />

                    <label className="flex items-center gap-3 text-sm font-medium text-gray-700">
                      <input
                        type="checkbox"
                        id="oneTimeView"
                        checked={oneTimeView}
                        onChange={(event) => setOneTimeView(event.target.checked)}
                        className="h-4 w-4 rounded border-gray-300 text-pink-500 focus:ring-pink-500"
                      />
                      One-time view
                    </label>

                    <select
                      value={accessLevel}
                      onChange={(event) => setAccessLevel(event.target.value)}
                      className="input-field"
                      disabled={!isAuthenticated}
                    >
                      <option value="link">Link-based</option>
                      <option value="owner">Owner-only</option>
                    </select>

                    {isAuthenticated && <p className="text-xs text-gray-500">{user?.email}</p>}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={isUploading}
                className="btn-primary flex w-full items-center justify-center gap-2"
              >
                {isUploading ? (
                  <>
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Uploading
                  </>
                ) : (
                  <>
                    <Link2 className="h-5 w-5" />
                    Create Link
                  </>
                )}
              </button>
            </form>
          </section>

          {authReady && isAuthenticated && <MyUploads refreshKey={uploadsRefreshKey} />}
        </main>
      </div>
    </div>
  );
}
