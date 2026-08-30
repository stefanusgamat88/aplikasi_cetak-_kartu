import React, { useState, useRef, useEffect } from 'react';
import { 
  Camera, 
  Upload, 
  Link as LinkIcon, 
  X, 
  Check, 
  RotateCw, 
  Sparkles, 
  Trash2, 
  UserCheck, 
  AlertCircle,
  Video,
  VideoOff,
  RefreshCw
} from 'lucide-react';

interface PhotoUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  currentPhotoUrl?: string;
  personName?: string;
  onSavePhoto?: (photoDataUrl: string) => void;
  onSelectPhoto?: (photoDataUrl: string) => void;
}

export const PhotoUploadModal: React.FC<PhotoUploadModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  currentPhotoUrl,
  personName = '',
  onSavePhoto,
  onSelectPhoto
}) => {
  const [activeTab, setActiveTab] = useState<'upload' | 'webcam' | 'url'>('upload');
  const [previewUrl, setPreviewUrl] = useState<string>(currentPhotoUrl || '');
  const [urlInput, setUrlInput] = useState<string>('');
  const [dragActive, setDragActive] = useState(false);

  // Webcam state
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset state when opening
  useEffect(() => {
    if (isOpen) {
      setPreviewUrl(currentPhotoUrl || '');
      setUrlInput(currentPhotoUrl || '');
      setCameraError(null);
    } else {
      stopCamera();
    }
  }, [isOpen, currentPhotoUrl]);

  // Clean up camera on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Handle Clipboard Paste
  useEffect(() => {
    if (!isOpen) return;

    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const blob = items[i].getAsFile();
          if (blob) {
            const reader = new FileReader();
            reader.onload = (event) => {
              const res = event.target?.result as string;
              if (res) setPreviewUrl(res);
            };
            reader.readAsDataURL(blob);
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [isOpen]);

  // Start Camera
  const startCamera = async () => {
    setCameraError(null);
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 640 },
            height: { ideal: 640 },
            facingMode: 'user'
          },
          audio: false
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
        setIsCameraActive(true);
      } else {
        setCameraError('Browser tidak mendukung akses kamera.');
      }
    } catch (err: any) {
      console.error(err);
      setCameraError('Gagal mengakses kamera. Pastikan izin kamera telah diberikan di browser.');
      setIsCameraActive(false);
    }
  };

  // Stop Camera
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  // Switch to Webcam Tab
  const handleSelectWebcamTab = () => {
    setActiveTab('webcam');
    startCamera();
  };

  // Switch to other tabs
  const handleSelectOtherTab = (tab: 'upload' | 'url') => {
    stopCamera();
    setActiveTab(tab);
  };

  // Take Snapshot with countdown or immediate
  const takeSnapshot = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    if (!context) return;

    canvas.width = 400;
    canvas.height = 500;

    // Calculate crop for 4:5 or 3:4 portrait ratio
    const videoAspect = video.videoWidth / video.videoHeight;
    const targetAspect = 400 / 500; // 0.8

    let sWidth = video.videoWidth;
    let sHeight = video.videoHeight;
    let sx = 0;
    let sy = 0;

    if (videoAspect > targetAspect) {
      // Video is wider than target
      sWidth = video.videoHeight * targetAspect;
      sx = (video.videoWidth - sWidth) / 2;
    } else {
      // Video is taller than target
      sHeight = video.videoWidth / targetAspect;
      sy = (video.videoHeight - sHeight) / 2;
    }

    // Mirror image when drawing
    context.save();
    context.scale(-1, 1);
    context.drawImage(video, sx, sy, sWidth, sHeight, -400, 0, 400, 500);
    context.restore();

    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    setPreviewUrl(dataUrl);
    stopCamera();
    setActiveTab('upload');
  };

  // Countdown snapshot
  const triggerCountdownSnapshot = () => {
    setCountdown(3);
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(interval);
          takeSnapshot();
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // File Handlers
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('File harus berupa format gambar (JPEG, PNG, WEBP).');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const res = e.target?.result as string;
      if (res) {
        setPreviewUrl(res);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleApplyUrl = () => {
    if (urlInput.trim()) {
      setPreviewUrl(urlInput.trim());
      setActiveTab('upload');
    }
  };

  const handleSave = () => {
    if (onSelectPhoto) {
      onSelectPhoto(previewUrl);
    } else if (onSavePhoto) {
      onSavePhoto(previewUrl);
    }
    stopCamera();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/90">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Camera className="w-5 h-5 text-indigo-400" />
              <span>{title}</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5 font-medium">
              {subtitle || `Upload foto untuk: ${personName}`}
            </p>
          </div>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-800 bg-slate-950/60 px-6 pt-3 gap-2">
          <button
            onClick={() => handleSelectOtherTab('upload')}
            className={`flex items-center gap-2 pb-2.5 px-3 text-xs font-bold border-b-2 transition-all ${
              activeTab === 'upload'
                ? 'border-indigo-500 text-indigo-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>Upload File / Drag</span>
          </button>

          <button
            onClick={handleSelectWebcamTab}
            className={`flex items-center gap-2 pb-2.5 px-3 text-xs font-bold border-b-2 transition-all ${
              activeTab === 'webcam'
                ? 'border-indigo-500 text-indigo-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Camera className="w-4 h-4" />
            <span>Foto Langsung (Webcam)</span>
          </button>

          <button
            onClick={() => handleSelectOtherTab('url')}
            className={`flex items-center gap-2 pb-2.5 px-3 text-xs font-bold border-b-2 transition-all ${
              activeTab === 'url'
                ? 'border-indigo-500 text-indigo-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <LinkIcon className="w-4 h-4" />
            <span>URL / Tautan</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          
          {/* Tab 1: Upload File & Drag and Drop */}
          {activeTab === 'upload' && (
            <div className="space-y-4">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/png, image/jpeg, image/jpg, image/webp"
                className="hidden"
              />

              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                  dragActive
                    ? 'border-indigo-500 bg-indigo-500/10 scale-[1.01]'
                    : 'border-slate-700 hover:border-slate-600 bg-slate-950/40 hover:bg-slate-950/80'
                }`}
              >
                <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mx-auto mb-3">
                  <Upload className="w-7 h-7" />
                </div>
                <p className="text-sm font-bold text-white">
                  Klik untuk memilih file foto atau seret (drag & drop) ke sini
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Mendukung format JPG, PNG, WEBP (Bisa juga tekan <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 font-mono text-[10px]">Ctrl+V</kbd> untuk Paste dari clipboard)
                </p>
              </div>

              {/* Sample / Quick Avatars */}
              <div>
                <p className="text-xs font-semibold text-slate-400 mb-2">Atau pilih contoh foto cepat:</p>
                <div className="grid grid-cols-6 gap-2">
                  {[
                    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
                    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
                    'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&auto=format&fit=crop&q=80',
                    'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80',
                    'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&auto=format&fit=crop&q=80',
                    'https://images.unsplash.com/photo-1580894732444-8ecded7900cd?w=400&auto=format&fit=crop&q=80'
                  ].map((url, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setPreviewUrl(url)}
                      className="aspect-square rounded-xl overflow-hidden border border-slate-700 hover:border-indigo-500 hover:scale-105 transition-all"
                    >
                      <img src={url} alt={`Contoh ${idx + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Live Webcam */}
          {activeTab === 'webcam' && (
            <div className="space-y-4 text-center">
              <canvas ref={canvasRef} className="hidden" />

              {cameraError ? (
                <div className="p-6 bg-rose-950/30 border border-rose-800/50 rounded-2xl text-rose-300 space-y-3">
                  <AlertCircle className="w-10 h-10 mx-auto text-rose-400" />
                  <p className="text-sm font-semibold">{cameraError}</p>
                  <button
                    onClick={startCamera}
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-2"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Coba Lagi Akses Kamera</span>
                  </button>
                </div>
              ) : (
                <div className="relative mx-auto w-full max-w-sm aspect-[3/4] bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 shadow-inner flex items-center justify-center">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover transform -scale-x-100"
                  />

                  {/* Face Framing Overlay Guideline */}
                  <div className="absolute inset-0 pointer-events-none border-2 border-dashed border-sky-400/40 rounded-2xl m-6 flex flex-col items-center justify-center">
                    <div className="w-32 h-44 border border-indigo-400/50 rounded-full mb-2 bg-indigo-500/5"></div>
                    <span className="text-[10px] text-slate-300 font-bold bg-slate-950/80 px-2.5 py-0.5 rounded-full">
                      Posisikan Wajah di Garis
                    </span>
                  </div>

                  {/* Countdown overlay */}
                  {countdown !== null && (
                    <div className="absolute inset-0 bg-slate-950/60 flex items-center justify-center">
                      <span className="text-7xl font-black text-white animate-ping">
                        {countdown}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Webcam Controls */}
              {isCameraActive && !cameraError && (
                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={triggerCountdownSnapshot}
                    className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-2 border border-slate-700 transition-all"
                  >
                    <span>Timer 3 Detik</span>
                  </button>

                  <button
                    type="button"
                    onClick={takeSnapshot}
                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition-all active:scale-95"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Ambil Foto Sekarang</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Tab 3: URL Input */}
          {activeTab === 'url' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Tautan / Link URL Foto Online
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://images.unsplash.com/photo-..."
                    className="flex-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={handleApplyUrl}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl"
                  >
                    Terapkan
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Current Photo Preview Section */}
          <div className="pt-4 border-t border-slate-800 flex items-center gap-4 bg-slate-950/40 p-4 rounded-xl">
            <div className="w-16 h-20 rounded-xl overflow-hidden border-2 border-indigo-500/50 bg-slate-800 flex-shrink-0 flex items-center justify-center">
              {previewUrl ? (
                <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <span className="text-xs text-slate-500 font-semibold">Kosong</span>
              )}
            </div>
            <div className="flex-1 text-xs">
              <p className="font-bold text-white">Preview Foto Terpilih</p>
              <p className="text-slate-400 mt-0.5">
                {previewUrl ? 'Foto siap diterapkan ke kartu identitas.' : 'Belum ada foto yang dipilih.'}
              </p>
              {previewUrl && (
                <button
                  onClick={() => setPreviewUrl('')}
                  className="mt-2 text-rose-400 hover:text-rose-300 text-[11px] font-semibold flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Hapus Foto</span>
                </button>
              )}
            </div>
          </div>

        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-900/90 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 rounded-xl"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-lg shadow-indigo-600/30 flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Simpan Foto</span>
          </button>
        </div>

      </div>
    </div>
  );
};
