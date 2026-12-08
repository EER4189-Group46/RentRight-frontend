import { useState } from 'react';
import { UploadCloud, CreditCard, X, CheckCircle2, AlertCircle } from 'lucide-react';

/**
 * Compresses/resizes an uploaded image File to a clean JPEG Data URL (max 1200px wide)
 * so large smartphone NIC photos upload quickly and stay well under size limits.
 */
function readAndCompressImage(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (JPG, PNG, or WebP).'));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      reject(new Error('Image file must be smaller than 10MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid or corrupted image file.'));
      img.onload = () => {
        const maxWidth = 1200;
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function NicUploadFields({
  nicNumber,
  onNicNumberChange,
  frontImage,
  onFrontImageChange,
  backImage,
  onBackImageChange,
  disabled = false,
}) {
  const [uploadError, setUploadError] = useState('');

  const handleFileSelect = async (side, event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadError('');
    try {
      const dataUrl = await readAndCompressImage(file);
      if (side === 'front') onFrontImageChange(dataUrl);
      else onBackImageChange(dataUrl);
    } catch (err) {
      setUploadError(err.message || 'Could not process image.');
    }
  };

  const sides = [
    {
      key: 'front',
      label: 'NIC Front Side *',
      hint: 'Photo & NIC number side clearly visible',
      value: frontImage,
      onClear: () => onFrontImageChange(''),
    },
    {
      key: 'back',
      label: 'NIC Back Side *',
      hint: 'Address & barcode side clearly visible',
      value: backImage,
      onClear: () => onBackImageChange(''),
    },
  ];

  return (
    <div className="space-y-4">
      {uploadError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
          National Identity Card (NIC) Number *
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <CreditCard className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={nicNumber}
            disabled={disabled}
            onChange={(e) => onNicNumberChange(e.target.value)}
            placeholder="e.g. 199512345678 or 951234567V"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm uppercase disabled:bg-slate-100"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {sides.map((s) => (
          <div
            key={s.key}
            className="border-2 border-dashed border-slate-200 rounded-2xl p-4 bg-slate-50/70 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">{s.label}</span>
              {s.value && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                  <CheckCircle2 className="w-3 h-3" /> Ready
                </span>
              )}
            </div>

            {s.value ? (
              <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-white h-36">
                <img
                  src={s.value}
                  alt={s.label}
                  className="w-full h-full object-contain"
                />
                {!disabled && (
                  <button
                    type="button"
                    onClick={s.onClear}
                    className="absolute top-2 right-2 p-1.5 rounded-lg bg-slate-900/75 hover:bg-red-600 text-white transition"
                    title="Remove photo"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ) : (
              <label
                className={`flex flex-col items-center justify-center h-36 rounded-xl border border-slate-200 bg-white text-center px-3 transition ${
                  disabled
                    ? 'opacity-50 cursor-not-allowed'
                    : 'cursor-pointer hover:border-emerald-400 hover:bg-emerald-50/30'
                }`}
              >
                <UploadCloud className="w-7 h-7 text-emerald-600 mb-1.5" />
                <span className="text-xs font-bold text-slate-700">
                  Click to Upload {s.key === 'front' ? 'Front' : 'Back'}
                </span>
                <span className="text-[11px] text-slate-400 mt-0.5">{s.hint}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={disabled}
                  onChange={(e) => handleFileSelect(s.key, e)}
                  className="hidden"
                />
              </label>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
