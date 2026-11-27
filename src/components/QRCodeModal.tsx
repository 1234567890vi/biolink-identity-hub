import React, { useEffect, useState, useRef } from 'react';
import QRCode from 'qrcode';
import { X, Copy, Check, Download, QrCode as QrIcon } from './icons/LucideIcons';
import { translations } from '../translations';
import { VerifiedBadge } from './icons/VerifiedBadge';
import { Profile } from '../types';

interface QRCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: Profile;
  url: string;
  lang?: 'en' | 'ar';
}

export const QRCodeModal: React.FC<QRCodeModalProps> = ({
  isOpen,
  onClose,
  profile,
  url,
  lang = 'en',
}) => {
  const [copied, setCopied] = useState(false);
  const [qrSvg, setQrSvg] = useState<string>('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const t = translations[lang];

  useEffect(() => {
    if (!isOpen || !url) return;

    // Generate SVG QR
    QRCode.toString(
      url,
      {
        type: 'svg',
        color: {
          dark: '#000000',
          light: '#FFFFFF',
        },
        margin: 2,
        width: 260,
      },
      (err, string) => {
        if (!err && string) {
          setQrSvg(string);
        }
      }
    );

    // Also draw on canvas for PNG download
    if (canvasRef.current) {
      QRCode.toCanvas(
        canvasRef.current,
        url,
        {
          width: 320,
          margin: 2,
          color: {
            dark: '#09090b',
            light: '#ffffff',
          },
        },
        (error) => {
          if (error) console.error('Error drawing QR canvas:', error);
        }
      );
    }
  }, [isOpen, url, profile.accentColor]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      console.error('Failed to copy link:', err);
    }
  };

  const handleDownload = () => {
    if (canvasRef.current) {
      const pngUrl = canvasRef.current.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.href = pngUrl;
      downloadLink.download = `${profile.username}-biolink-qr.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-sm rounded-3xl bg-[#121216] border border-white/10 p-6 shadow-2xl text-white flex flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-2 mb-4">
          <QrIcon className="w-5 h-5 text-neutral-300" />
          <h3 className="text-lg font-bold tracking-tight">{t.qr_code}</h3>
        </div>

        {/* Profile Card Preview */}
        <div className="flex items-center gap-3 mb-5 px-3 py-2 rounded-2xl bg-white/5 border border-white/10 w-full">
          <img
            src={profile.avatarUrl}
            alt={profile.displayName}
            className="w-10 h-10 rounded-full object-cover border border-white/20"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 font-semibold text-sm truncate">
              <span className="truncate">{profile.displayName}</span>
              {profile.verified && <VerifiedBadge style={profile.verifiedStyle} size={15} />}
            </div>
            <p className="text-xs text-neutral-400 truncate">@{profile.username}</p>
          </div>
        </div>

        {/* QR Code Container */}
        <div className="p-4 rounded-2xl bg-white shadow-inner mb-5 flex items-center justify-center">
          {qrSvg ? (
            <div
              className="w-56 h-56 flex items-center justify-center"
              dangerouslySetInnerHTML={{ __html: qrSvg }}
            />
          ) : (
            <div className="w-56 h-56 bg-neutral-200 animate-pulse rounded-xl" />
          )}
          {/* Hidden canvas for high-res PNG export */}
          <canvas ref={canvasRef} className="hidden" />
        </div>

        {/* URL Box & Copy */}
        <div className="flex items-center w-full gap-2 mb-4">
          <input
            type="text"
            readOnly
            value={url}
            className="flex-1 bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-neutral-300 select-all font-mono outline-none"
          />
          <button
            onClick={handleCopy}
            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">{t.copied}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>{t.copy_link}</span>
              </>
            )}
          </button>
        </div>

        {/* Download Button */}
        <button
          onClick={handleDownload}
          className="w-full py-3 rounded-2xl bg-white text-black font-semibold text-sm hover:bg-neutral-100 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg"
          style={{
            boxShadow: `0 8px 20px -4px ${profile.accentColor}40`,
          }}
        >
          <Download className="w-4 h-4" />
          <span>{t.download_qr}</span>
        </button>
      </div>
    </div>
  );
};
