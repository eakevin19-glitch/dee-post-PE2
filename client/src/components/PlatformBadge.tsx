import React from 'react';
import { Facebook, Instagram, Youtube, Linkedin, Twitter, Video } from 'lucide-react';

export function PlatformIcon({ platform, className = 'w-5 h-5' }: { platform: string; className?: string }) {
  switch (platform) {
    case 'facebook':
      return <Facebook className={className} />;
    case 'instagram':
      return <Instagram className={className} />;
    case 'youtube':
      return <Youtube className={className} />;
    case 'linkedin':
      return <Linkedin className={className} />;
    case 'x':
      return <Twitter className={className} />;
    case 'tiktok':
    default:
      return <Video className={className} />;
  }
}

export function getPlatformAccent(platform: string): string {
  switch (platform) {
    case 'facebook':
      return 'from-blue-600 to-indigo-600 text-white';
    case 'instagram':
      return 'from-pink-600 via-purple-600 to-amber-500 text-white';
    case 'tiktok':
      return 'from-cyan-500 to-rose-600 text-white';
    case 'youtube':
      return 'from-red-600 to-rose-700 text-white';
    case 'linkedin':
      return 'from-sky-600 to-blue-700 text-white';
    case 'x':
      return 'from-slate-700 to-slate-900 text-white';
    default:
      return 'from-violet-600 to-purple-700 text-white';
  }
}
