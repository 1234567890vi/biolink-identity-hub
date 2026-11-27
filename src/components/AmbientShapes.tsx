import React from 'react';

interface AmbientShapesProps {
  theme?: string;
  accentColor?: string;
}

export const AmbientShapes: React.FC<AmbientShapesProps> = ({ theme = 'glassmorphism', accentColor = '#3B82F6' }) => {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none will-change-transform">
      {/* 3D Soft Ambient Torus / Glow Sphere */}
      <div
        className="absolute -top-32 -left-32 w-96 h-96 rounded-full blur-[110px] opacity-25 animate-pulse-slow"
        style={{
          backgroundColor: accentColor,
          transform: 'translateZ(0)',
          willChange: 'transform, opacity',
        }}
      />

      {/* Floating 3D Geometric Tetrahedron / Cube accent */}
      <div
        className="absolute top-1/4 -right-20 w-80 h-80 rounded-full blur-[130px] opacity-20 animate-float"
        style={{
          backgroundColor: theme === 'neon' ? '#8B5CF6' : accentColor,
          animationDelay: '-2s',
          transform: 'translateZ(0)',
          willChange: 'transform, opacity',
        }}
      />

      {/* Bottom Subtle Radiant Sphere */}
      <div
        className="absolute -bottom-40 left-1/3 w-96 h-96 rounded-full blur-[140px] opacity-15 animate-float"
        style={{
          backgroundColor: accentColor,
          animationDelay: '-4s',
          transform: 'translateZ(0)',
          willChange: 'transform, opacity',
        }}
      />

      {/* Micro-dot grid background texture */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)`,
          backgroundSize: '32px 32px',
        }}
      />

      {/* Special Theme Enhancements */}
      {theme === 'aurora' && (
        <div
          className="absolute inset-0 opacity-20 bg-gradient-to-tr from-cyan-500 via-emerald-500 to-indigo-500 bg-[length:200%_200%] animate-aurora"
          style={{ willChange: 'background-position' }}
        />
      )}
    </div>
  );
};
