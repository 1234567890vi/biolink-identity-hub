import React, { useRef, useState } from 'react';
import { Camera, RefreshCw } from './icons/LucideIcons';

interface AvatarUploadProps {
  avatarUrl: string;
  glow?: boolean;
  accentColor?: string;
  onChange: (webpBase64: string) => void;
  lang?: 'en' | 'ar';
}

export const AvatarUpload: React.FC<AvatarUploadProps> = ({
  avatarUrl,
  glow = true,
  accentColor = '#3B82F6',
  onChange,
  lang = 'en',
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);

    try {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          // Crop and compress into 400x400 WebP
          const canvas = document.createElement('canvas');
          const size = 400;
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');

          if (!ctx) {
            setIsProcessing(false);
            return;
          }

          // Center crop calculation
          const minDim = Math.min(img.width, img.height);
          const startX = (img.width - minDim) / 2;
          const startY = (img.height - minDim) / 2;

          ctx.drawImage(img, startX, startY, minDim, minDim, 0, 0, size, size);

          // Export as WebP
          const webpDataUrl = canvas.toDataURL('image/webp', 0.88);
          onChange(webpDataUrl);
          setIsProcessing(false);
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    } catch (err) {
      console.error('Error processing avatar image:', err);
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex items-center gap-5">
      <div className="relative group shrink-0">
        {/* Glowing Animated Ring */}
        {glow && (
          <div
            className="absolute -inset-1 rounded-full blur-[6px] opacity-75 group-hover:opacity-100 transition-opacity animate-pulse-slow will-change-transform"
            style={{ backgroundColor: accentColor }}
          />
        )}

        <div
          className={`relative w-24 h-24 rounded-full overflow-hidden border-2 bg-neutral-900 flex items-center justify-center transition-transform duration-300 group-hover:scale-105`}
          style={{ borderColor: glow ? accentColor : 'rgba(255, 255, 255, 0.15)' }}
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt="Avatar"
              className="w-full h-full object-cover"
            />
          ) : (
            <Camera className="w-8 h-8 text-neutral-400" />
          )}

          {/* Hover overlay with button */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isProcessing}
            className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-xs font-medium cursor-pointer"
          >
            {isProcessing ? (
              <RefreshCw className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <Camera className="w-5 h-5 mb-1 text-white" />
                <span>{lang === 'ar' ? 'تعديل' : 'Edit'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="flex-1">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isProcessing}
          className="px-4 py-2 rounded-xl text-sm font-semibold border border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20 transition-all flex items-center gap-2 cursor-pointer"
        >
          {isProcessing ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <Camera className="w-4 h-4 text-neutral-300" />
          )}
          <span>{lang === 'ar' ? 'رفع صورة جديدة (WebP)' : 'Upload Photo (WebP)'}</span>
        </button>
        <p className="text-xs text-neutral-400 mt-2">
          {lang === 'ar'
            ? 'اقتصاص تلقائي فوري وضغط ذكي بأعلى دقة ممكنة.'
            : 'Auto-cropped to square and compressed with WebP.'}
        </p>
      </div>
    </div>
  );
};
