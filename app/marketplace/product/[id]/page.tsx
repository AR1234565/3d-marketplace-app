"use client";

import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, Download, Eye, Star, Heart, Share2, Calendar, User, Edit, Flag, MessageCircle, ShoppingCart, CreditCard } from "lucide-react";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import { authedFetch } from "@/lib/authedFetch";
import { Model } from "@/lib/types";
import {
  isBuyerPurchasedState,
  parseOrdersListBody,
} from "@/lib/purchaseState";
import { createLogger } from "@/lib/logger";

const pageLog = createLogger("productPage");
import { ModelEditModal } from "@/components/model-edit-modal";
import { ModelReviews } from "@/components/model-reviews";
import { ModelComments } from "@/components/model-comments";
import { AnalyticsDashboard } from "@/components/AnalyticsDashboard";
import { FavoriteButton } from "@/components/FavoriteButton";
import { FlagContent } from "@/components/ui/FlagContent";
import { ShareModal } from "@/components/ShareModal";

interface ModelDetailPageProps {
  params: {
    id: string;
  };
}

export default function ModelDetailPage({ params }: ModelDetailPageProps) {
  const [model, setModel] = useState<Model | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isDownloading, setIsDownloading] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [userFavorited, setUserFavorited] = useState(false);
  const [favoriteCount, setFavoriteCount] = useState(0);
  const [hasPurchased, setHasPurchased] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const { user } = useAuth();

  // Fetch user's favorite state for this model
  const fetchUserFavoriteState = async (modelId: string) => {
    if (!user) {
      setUserFavorited(false);
      return;
    }

    try {
      const response = await fetch(`/api/models/${modelId}/favorite`, {
        method: 'GET',
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        setUserFavorited(data.favorited || false);
      }
    } catch (error) {
      pageLog.error("favorite_state_failed", {
        err: error instanceof Error ? error.message : "unknown",
      });
      setUserFavorited(false);
    }
  };

  /**
   * Buyer purchase flag: completed order line matching this model_id, canonical /api/orders contract.
   * Listing owners never count as "purchased" for buyer UI (buy / purchased affordances).
   */
  const checkPurchaseStatus = async (
    modelId: string,
    modelOwnerId: string | null | undefined
  ) => {
    if (!user) {
      setHasPurchased(false);
      return;
    }

    try {
      const response = await authedFetch("/api/orders");
      if (!response.ok) {
        setHasPurchased(false);
        return;
      }

      const data: unknown = await response.json();
      const orders = parseOrdersListBody(data);
      if (!orders) {
        setHasPurchased(false);
        return;
      }

      const purchased = isBuyerPurchasedState({
        userId: user.id,
        modelOwnerId,
        orders,
        modelId,
      });

      setHasPurchased(purchased);
    } catch (error) {
      pageLog.error("purchase_check_failed", {
        err: error instanceof Error ? error.message : "unknown",
      });
      setHasPurchased(false);
    }
  };

  // Fetch model details and track view
  useEffect(() => {
    const fetchModel = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/models/${params.id}`, { cache: "no-store" });
        const data = await response.json();
        
        if (data.error) {
          setError(data.error);
        } else {
          setModel(data);
          setFavoriteCount(data.favorite_count || 0);

          // Fetch user's favorite state
          await fetchUserFavoriteState(params.id);

          // Buyer purchase detection (owners excluded in checkPurchaseStatus)
          await checkPurchaseStatus(params.id, data.owner_id ?? null);
          
          // Track view
          try {
            await fetch(`/api/models/${params.id}/view`, { method: 'POST' });
          } catch (viewError) {
            pageLog.warn("view_track_failed", {
              err: viewError instanceof Error ? viewError.message : "unknown",
            });
          }
        }
      } catch (err) {
        setError("Failed to load model");
      } finally {
        setLoading(false);
      }
    };

    fetchModel();
  }, [params.id, user]);

  const handleDownload = async () => {
    if (!model) return;
    
    setIsDownloading(true);
    try {
      // Use the new enterprise download tracking system
      const { downloadModel } = await import('@/lib/downloadTracker');
      await downloadModel(model.id, { 
        downloadType: 'full', 
        fileType: 'original' 
      });
    } catch (err) {
      pageLog.error("download_failed", {
        err: err instanceof Error ? err.message : "unknown",
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const handleAddToCart = async () => {
    if (!model || !user) {
      alert("Please sign in to add items to cart");
      return;
    }

    setIsAddingToCart(true);
    try {
      const response = await authedFetch("/api/cart", {
        method: "POST",
        body: JSON.stringify({
          modelId: model.id,
          quantity: 1,
        }),
      });

      if (response.ok) {
        // Show success message or update cart count
        alert("Added to cart!");
        // Optionally reload cart count in navigation
        window.dispatchEvent(new Event('cartUpdated'));
      } else {
        const data = await response.json();
        alert(data.error || "Failed to add to cart");
      }
    } catch (error) {
      pageLog.error("add_to_cart_failed", {
        err: error instanceof Error ? error.message : "unknown",
      });
      alert("Failed to add to cart. Please try again.");
    } finally {
      setIsAddingToCart(false);
    }
  };

  const isOwner = user && model && user.id === model.owner_id;
  const isPublicModel = model && model.status === 'LIVE';
  const hasFiles = model && model?.files?.length;
  const modelPrice = model ? ((model.price_cents || 0) / 100) : 0;
  const hasPrice = modelPrice > 0;
  const canDownload = model && (isOwner || hasPurchased || (!hasPrice && isPublicModel && hasFiles));
  /** Logged-in buyer who completed checkout for this model (not the listing owner). */
  const showPurchaseButtons = !isOwner && hasPrice && !hasPurchased;

  const is3DModel = Boolean(model?.viewer_signed_url) || Boolean(model?.files?.some(f => ['glb','gltf'].includes((f.format ?? '').toLowerCase()) && ['original','optimized'].includes(f.file_type)));

  const handleModelUpdate = (updatedModel: Model) => {
    setModel(updatedModel);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navigation />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading model...</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !model) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navigation />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-4">
            <h1 className="text-2xl font-bold">Model Not Found</h1>
            <p className="text-muted-foreground">
              {error || "The model you're looking for doesn't exist or is no longer available."}
            </p>
            <Link href="/marketplace">
              <Button>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Marketplace
              </Button>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      
      <main className="flex-1">
        <div className="container mx-auto px-4 py-8">
          {/* Back Button */}
          <div className="mb-6">
            <Link href="/marketplace">
              <Button variant="outline" className="interactive-scale">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Marketplace
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left Column - Preview */}
            <div className="space-y-6">
              <Card className="bg-card border-border glow-primary">
                <CardContent className="p-0">
                  <div className="aspect-square relative overflow-hidden rounded-t-lg">
                    {is3DModel && model.viewer_signed_url ? (
                      /* 3D Viewer for GLB/GLTF - Only show if we have a valid viewer URL */
                      <div className="w-full h-full bg-muted/10 flex items-center justify-center">
                        <iframe
                          key={model.viewer_signed_url}
                          src={`https://gltf-viewer.donmccurdy.com/#model=${encodeURIComponent(model.viewer_signed_url)}`}
                          className="w-full h-full border-0"
                          title={`3D Viewer for ${model.title}`}
                          allow="fullscreen"
                        />
                      </div>
                    ) : (
                      /* Image Preview - Fallback for non-3D models or when viewer URL is not available */
                      <img
                        src={model.thumbnail_signed_url || "/placeholder.svg"}
                        alt={model.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          // Fallback to placeholder if image fails to load
                          if (e.currentTarget.src !== "/placeholder.svg") {
                            e.currentTarget.src = "/placeholder.svg";
                          }
                        }}
                      />
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* File Info */}
              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle className="text-lg">File Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Format:</span>
                    <Badge variant="outline">
                      {model.files?.find(f => f.file_type === 'original')?.format?.toUpperCase() || "3D"}
                    </Badge>
                  </div>
                  {model.polygon_count && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Polygons:</span>
                      <span>{model.polygon_count.toLocaleString()}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Downloads:</span>
                    <span>{model.downloads || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Status:</span>
                    <Badge variant="default">
                      Available
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Column - Details */}
            <div className="space-y-6">
              {/* Title and Price */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h1 className="text-3xl font-bold">{model.title}</h1>
                  {isOwner && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowEditModal(true)}
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Edit Details
                    </Button>
                  )}
                </div>
                <div className="flex items-center gap-4 mb-4">
                  <p className="text-3xl font-bold text-primary">
                    ${((model.price_cents || 0) / 100).toFixed(2)}
                  </p>
                  {(model.price_cents || 0) === 0 && (
                    <Badge variant="secondary" className="text-sm">
                      Free
                    </Badge>
                  )}
                  {model.average_rating && model.total_ratings && (
                    <div className="flex items-center gap-1">
                      <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                      <span className="font-medium">{model.average_rating.toFixed(1)}</span>
                      <span className="text-sm text-muted-foreground">
                        ({model.total_ratings} review{model.total_ratings !== 1 ? 's' : ''})
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Description */}
              {model.description && (
                <Card className="bg-card border-border">
                  <CardHeader>
                    <CardTitle className="text-lg">Description</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground whitespace-pre-wrap">
                      {model.description}
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* Creator Info */}
              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle className="text-lg">Creator</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage 
                        src={model.creator?.avatar_url || undefined} 
                        alt={model.creator?.full_name || 'Creator'}
                        onError={(e) => {
                          // Hide the broken image and show fallback
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                      <AvatarFallback>
                        {model.creator?.full_name ? (
                          model.creator.full_name.split(' ').map(n => n[0]).join('').toUpperCase()
                        ) : (
                          <User className="h-4 w-4" />
                        )}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <p className="font-medium">{model.creator?.full_name || 'Creator'}</p>
                      <p className="text-sm text-muted-foreground">
                        Uploaded {model.created_at ? new Date(model.created_at).toLocaleDateString() : 'Unknown'}
                      </p>
                    </div>
                    {model.creator?.id && (
                      <Link href={`/messages/new?userId=${model.creator.id}`}>
                        <Button size="sm">
                          <MessageCircle className="w-4 h-4 mr-2" />
                          Message
                        </Button>
                      </Link>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Actions */}
              <Card className="bg-card border-border">
                <CardContent className="p-6">
                  <div className="space-y-4">
                    {showPurchaseButtons ? (
                      <>
                        <Button
                          onClick={handleAddToCart}
                          disabled={isAddingToCart}
                          className="w-full bg-gradient-main text-primary-foreground glow-hover"
                          size="lg"
                        >
                          <ShoppingCart className="h-5 w-5 mr-2" />
                          {isAddingToCart ? "Adding..." : "Add to Cart"}
                        </Button>
                        <Button
                          onClick={() => window.location.href = '/checkout'}
                          variant="outline"
                          className="w-full"
                          size="lg"
                        >
                          <CreditCard className="h-5 w-5 mr-2" />
                          Buy Now
                        </Button>
                      </>
                    ) : canDownload ? (
                      <Button
                        onClick={handleDownload}
                        disabled={isDownloading}
                        className="w-full bg-gradient-main text-primary-foreground glow-hover"
                        size="lg"
                      >
                        <Download className="h-5 w-5 mr-2" />
                        {isDownloading ? "Preparing Download..." : "Download Model"}
                      </Button>
                    ) : (
                      <Button disabled className="w-full" size="lg">
                        <Download className="h-5 w-5 mr-2" />
                        Download Not Available
                      </Button>
                    )}

                    <div className="flex gap-2">
                      <FavoriteButton
                        modelId={params.id}
                        initialFavorited={userFavorited}
                        initialCount={favoriteCount}
                        size="default"
                        variant="outline"
                        showCount={true}
                      />
                      <Button 
                        variant="outline" 
                        className="flex-1 interactive-scale"
                        onClick={() => setShowShareModal(true)}
                      >
                        <Share2 className="h-4 w-4 mr-2" />
                        Share
                      </Button>
                    </div>
                    
                    {/* Flag Content Button - Only show for non-owners */}
                    {!isOwner && (
                      <div className="pt-2 border-t">
                        <FlagContent
                          contentType="model"
                          contentId={params.id}
                          contentTitle={model?.title}
                          trigger={
                            <Button variant="outline" size="sm" className="w-full text-red-600 hover:text-red-700 hover:bg-red-50">
                              <Flag className="h-4 w-4 mr-2" />
                              Report Content
                            </Button>
                          }
                        />
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Stats */}
              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle className="text-lg">Statistics</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1 mb-1">
                        <Eye className="h-4 w-4 text-muted-foreground" />
                        <span className="text-2xl font-bold">{model.view_count || 0}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">Views</p>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1 mb-1">
                        <Download className="h-4 w-4 text-muted-foreground" />
                        <span className="text-2xl font-bold">{model.downloads || 0}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">Downloads</p>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1 mb-1">
                        <Star className="h-4 w-4 text-muted-foreground" />
                        <span className="text-2xl font-bold">{model.total_ratings || 0}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">Reviews</p>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1 mb-1">
                        <Heart className="h-4 w-4 text-muted-foreground" />
                        <span className="text-2xl font-bold">{model.favorite_count || 0}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">Favorites</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Analytics Dashboard - Only for owners */}
          {isOwner && (
            <div className="mt-12">
              <AnalyticsDashboard modelId={params.id} modelTitle={model.title} />
            </div>
          )}

          {/* Reviews and Comments Section */}
          <div className="mt-12 space-y-8">
            <ModelReviews modelId={params.id} isOwner={!!isOwner} />
            <ModelComments modelId={params.id} />
          </div>
        </div>
      </main>

      <Footer />

      {/* Edit Modal */}
      {model && (
        <ModelEditModal
          model={model}
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
          onSave={handleModelUpdate}
        />
      )}

      {/* Share Modal */}
      {model && (
        <ShareModal
          modelTitle={model.title}
          modelDescription={model.description}
          modelUrl={`${window.location.origin}/marketplace/product/${model.id}`}
          modelImage={model.thumbnail_signed_url || undefined}
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
        />
      )}
    </div>
  );
}