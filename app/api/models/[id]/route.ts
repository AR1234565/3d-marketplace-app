import { NextRequest, NextResponse } from "next/server";
import { supabaseClient } from "@/lib/supabaseClient";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { SIGNED_URL_TTL, STORAGE_PATHS } from "@/lib/file-types";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getUserFromRequest(req);
    
    // Fetch model with all related data in one query to avoid N+1
    const { data: modelData, error } = await supabaseAdmin
      .from("models")
      .select(`
        *,
        model_files(
          id,
          file_type,
          file_url,
          format,
          size_mb,
          created_at
        ),
        model_tags(
          tag
        ),
        model_reviews(
          rating,
          created_at
        )
      `)
      .eq("id", params.id)
      .single();

    if (error) {
      return NextResponse.json({ error: "Model not found" }, { status: 404 });
    }

    // Check if user can view this model
    const isOwner = user && user.id === modelData.owner_id;
    const isPublic = modelData.status === 'LIVE';

    if (!isPublic && !isOwner) {
      return NextResponse.json({ error: "Model not found" }, { status: 404 });
    }

    // Sort files by type: original → optimized → texture
    const sortedFiles = (modelData.model_files || []).sort((a: any, b: any) => {
      const order = { original: 0, optimized: 1, texture: 2, thumbnail: 3 };
      return (order[a.file_type as keyof typeof order] || 999) - (order[b.file_type as keyof typeof order] || 999);
    });

    // Generate signed URLs for all files
    const filesWithSignedUrls = await Promise.all(
      sortedFiles.map(async (file: any) => {
        const { data: signedUrlData } = supabaseAdmin.storage
          .from(STORAGE_PATHS.BUCKET)
          .createSignedUrl(file.file_url, SIGNED_URL_TTL.VIEWER_TTL);
        
        return {
          ...file,
          signed_url: signedUrlData?.signedUrl
        };
      })
    );

    // Find thumbnail and original for convenience
    const thumbnailFile = filesWithSignedUrls.find((f: any) => f.file_type === 'thumbnail');
    const originalFile = filesWithSignedUrls.find((f: any) => f.file_type === 'original');

    // Calculate review stats
    const reviews = modelData.model_reviews || [];
    const averageRating = reviews.length > 0 
      ? reviews.reduce((sum: number, r: any) => sum + r.rating, 0) / reviews.length 
      : null;

    const processedModel = {
      ...modelData,
      files: filesWithSignedUrls,
      tags: modelData.model_tags?.map((t: any) => t.tag) || [],
      downloads: modelData.downloads || 0,
      average_rating: averageRating,
      review_count: reviews.length,
      // Default missing fields due to schema drift
      currency: modelData.currency || 'USD',
      price: modelData.price || 0,
      price_cents: Math.round((modelData.price || 0) * 100), // For UI compatibility
      // Convenience fields from child tables only
      thumbnail_signed_url: thumbnailFile?.signed_url,
      viewer_signed_url: originalFile?.signed_url,
    };

    return NextResponse.json({ model: processedModel });

  } catch (error: any) {
    console.error("Error fetching model:", error);
    return NextResponse.json({ 
      error: error.message || "Failed to fetch model" 
    }, { status: 500 });
  }
}
