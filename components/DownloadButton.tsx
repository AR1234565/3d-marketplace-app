import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
import { downloadModel, DownloadOptions } from '@/lib/downloadTracker';

interface DownloadButtonProps {
  modelId: string;
  modelTitle: string;
  options?: DownloadOptions;
  className?: string;
  size?: 'sm' | 'default' | 'lg';
  variant?: 'default' | 'outline' | 'secondary' | 'destructive' | 'ghost' | 'link';
  disabled?: boolean;
  children?: React.ReactNode;
}

export function DownloadButton({
  modelId,
  modelTitle,
  options = {},
  className = "",
  size = "default",
  variant = "default",
  disabled = false,
  children
}: DownloadButtonProps) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDownload = async () => {
    if (isDownloading || disabled) return;

    setIsDownloading(true);
    setError(null);

    try {
      await downloadModel(modelId, options);
    } catch (err: any) {
      setError(err.message || 'Download failed');
      console.error('Download error:', err);
    } finally {
      setIsDownloading(false);
    }
  };

  const buttonContent = children || (
    <>
      {isDownloading ? (
        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
      ) : (
        <Download className="h-4 w-4 mr-2" />
      )}
      {isDownloading ? 'Preparing Download...' : 'Download Model'}
    </>
  );

  return (
    <div className="space-y-2">
      <Button
        onClick={handleDownload}
        disabled={disabled || isDownloading}
        className={`w-full ${className}`}
        size={size}
        variant={variant}
      >
        {buttonContent}
      </Button>
      
      {error && (
        <div className="text-sm text-red-500 text-center">
          {error}
        </div>
      )}
    </div>
  );
}

// Specialized download buttons for different use cases
export function PreviewDownloadButton({ modelId, className }: { modelId: string; className?: string }) {
  return (
    <DownloadButton
      modelId={modelId}
      modelTitle="Preview"
      options={{ downloadType: 'preview', fileType: 'optimized' }}
      className={className}
      variant="outline"
      size="sm"
    >
      <Download className="h-4 w-4 mr-2" />
      Download Preview
    </DownloadButton>
  );
}

export function ThumbnailDownloadButton({ modelId, className }: { modelId: string; className?: string }) {
  return (
    <DownloadButton
      modelId={modelId}
      modelTitle="Thumbnail"
      options={{ downloadType: 'thumbnail', fileType: 'thumbnail' }}
      className={className}
      variant="ghost"
      size="sm"
    >
      <Download className="h-4 w-4 mr-2" />
      Download Image
    </DownloadButton>
  );
}

export function FullDownloadButton({ 
  modelId, 
  modelTitle, 
  className 
}: { 
  modelId: string; 
  modelTitle: string; 
  className?: string; 
}) {
  return (
    <DownloadButton
      modelId={modelId}
      modelTitle={modelTitle}
      options={{ downloadType: 'full', fileType: 'original' }}
      className={`bg-gradient-main text-primary-foreground glow-hover ${className}`}
      size="lg"
    >
      <Download className="h-5 w-5 mr-2" />
      Download Model
    </DownloadButton>
  );
}
