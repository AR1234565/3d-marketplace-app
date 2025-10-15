"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Share2, Copy, Facebook, Twitter, Linkedin, Mail, MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";

interface ShareModalProps {
  modelTitle: string;
  modelDescription?: string;
  modelUrl: string;
  modelImage?: string;
  isOpen: boolean;
  onClose: () => void;
}

export function ShareModal({
  modelTitle,
  modelDescription,
  modelUrl,
  modelImage,
  isOpen,
  onClose
}: ShareModalProps) {
  const [isCopying, setIsCopying] = useState(false);

  if (!isOpen) return null;

  const shareText = `${modelTitle}${modelDescription ? ` - ${modelDescription.substring(0, 140)}` : ''}`;
  const encodedUrl = encodeURIComponent(modelUrl);
  const encodedText = encodeURIComponent(shareText);

  const handleCopyLink = async () => {
    setIsCopying(true);
    try {
      await navigator.clipboard.writeText(modelUrl);
      toast.success("Link copied to clipboard!");
    } catch (error) {
      console.error('Failed to copy link:', error);
      toast.error("Failed to copy link");
    } finally {
      setIsCopying(false);
    }
  };

  const handleWebShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: modelTitle,
          text: modelDescription,
          url: modelUrl,
        });
      } catch (error) {
        console.error('Web share failed:', error);
      }
    }
  };

  const shareLinks = [
    {
      name: "Facebook",
      icon: Facebook,
      url: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      color: "text-blue-600 hover:text-blue-700"
    },
    {
      name: "X (Twitter)",
      icon: Twitter,
      url: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
      color: "text-gray-900 hover:text-gray-700"
    },
    {
      name: "LinkedIn",
      icon: Linkedin,
      url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      color: "text-blue-700 hover:text-blue-800"
    },
    {
      name: "Email",
      icon: Mail,
      url: `mailto:?subject=${encodedText}&body=${encodedText}%0A%0A${encodedUrl}`,
      color: "text-gray-600 hover:text-gray-700"
    }
  ];

  // Mobile-specific sharing options
  const mobileShareLinks = [
    {
      name: "WhatsApp",
      icon: MessageCircle,
      url: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
      color: "text-green-600 hover:text-green-700"
    },
    {
      name: "Telegram",
      icon: Send,
      url: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
      color: "text-blue-500 hover:text-blue-600"
    }
  ];

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative bg-card border border-border rounded-lg shadow-lg p-6 w-full max-w-md mx-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Share Model</h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0"
          >
            ×
          </Button>
        </div>

        <div className="space-y-4">
          {/* Copy Link - Always at top */}
          <Button
            onClick={handleCopyLink}
            disabled={isCopying}
            className="w-full justify-start"
            variant="outline"
          >
            <Copy className="h-4 w-4 mr-2" />
            {isCopying ? "Copying..." : "Copy link"}
          </Button>

          {/* Web Share API (if available) */}
          {typeof navigator !== 'undefined' && 'share' in navigator && (
            <Button
              onClick={handleWebShare}
              className="w-full justify-start"
              variant="outline"
            >
              <Share2 className="h-4 w-4 mr-2" />
              Share via device
            </Button>
          )}

          {/* Social Media Links */}
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-muted-foreground">Share on social media</h4>
            <div className="grid grid-cols-2 gap-2">
              {shareLinks.map((link) => (
                <Button
                  key={link.name}
                  variant="outline"
                  className="justify-start"
                  onClick={() => window.open(link.url, '_blank', 'width=600,height=400')}
                >
                  <link.icon className={`h-4 w-4 mr-2 ${link.color}`} />
                  {link.name}
                </Button>
              ))}
            </div>
          </div>

          {/* Mobile-specific sharing */}
          {isMobile && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-muted-foreground">Share via messaging</h4>
              <div className="grid grid-cols-2 gap-2">
                {mobileShareLinks.map((link) => (
                  <Button
                    key={link.name}
                    variant="outline"
                    className="justify-start"
                    onClick={() => window.open(link.url, '_blank')}
                  >
                    <link.icon className={`h-4 w-4 mr-2 ${link.color}`} />
                    {link.name}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
