import React, { useRef } from 'react';
import { Upload, X, Image as ImageIcon, CheckCircle2 } from 'lucide-react';

interface SitePhotoUploaderProps {
  photoUrl?: string;
  onPhotoChange: (dataUrl: string | undefined) => void;
  label?: string;
}

export const SitePhotoUploader: React.FC<SitePhotoUploaderProps> = ({
  photoUrl,
  onPhotoChange,
  label = 'แนบรูปภาพหน้างานปัจจุบัน (.jpg, .png, .heic)',
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Support standard images including JPG, PNG, WEBP, HEIC
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        onPhotoChange(result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemove = () => {
    onPhotoChange(undefined);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-1.5">
      <label className="block font-semibold text-slate-300 text-xs flex items-center gap-1.5">
        <ImageIcon className="w-3.5 h-3.5 text-sky-400" />
        <span>{label}</span>
      </label>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelect}
        accept="image/*,.heic,.heif,.jpg,.jpeg,.png,.webp"
        className="hidden"
      />

      {photoUrl ? (
        <div className="relative group rounded-xl overflow-hidden border border-slate-700 bg-slate-900 shadow-md">
          <img
            src={photoUrl}
            alt="รูปถ่ายหน้างานปัจจุบัน"
            className="w-full h-36 object-cover transition duration-300 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2 p-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition flex items-center gap-1 shadow"
            >
              <Upload className="w-3.5 h-3.5" /> เปลี่ยนรูป
            </button>
            <button
              type="button"
              onClick={handleRemove}
              className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold transition flex items-center gap-1 shadow"
            >
              <X className="w-3.5 h-3.5" /> ลบรูป
            </button>
          </div>
          <div className="absolute bottom-2 left-2 bg-slate-900/90 text-emerald-400 border border-emerald-500/40 px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 backdrop-blur-sm">
            <CheckCircle2 className="w-3 h-3" /> แนบรูปถ่ายสำเร็จ
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full h-24 border-2 border-dashed border-slate-700 hover:border-blue-500/60 rounded-xl bg-slate-800/40 hover:bg-slate-800/80 transition flex flex-col items-center justify-center p-3 text-center cursor-pointer group"
        >
          <div className="w-8 h-8 rounded-full bg-slate-800 group-hover:bg-blue-500/20 text-slate-400 group-hover:text-blue-400 flex items-center justify-center transition mb-1">
            <Upload className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold text-slate-300 group-hover:text-white">
            คลิกเพื่อเลือกไฟล์รูปภาพ (.JPG, .PNG, .HEIC)
          </span>
          <span className="text-[10px] text-slate-500">
            แนบภาพความก้าวหน้าหน้างานจริง
          </span>
        </button>
      )}
    </div>
  );
};
