// app/api/models/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseClient } from "@/lib/supabaseClient";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";
import { SIGNED_URL_TTL, STORAGE_PATHS } from "@/lib/file-types";

// Server-only helper for generating signed URLs
async function signPath(path: string, ttl: number): Promise<string | null> {
  try {
    const { data, error } = await supabaseAdmin.storage
      .from(STORAGE_PATHS.BUCKET)
      .createSignedUrl(path, ttl);
    
    if (error || !data?.signedUrl) {
      console.debug(`Failed to sign path ${path}:`, error?.message || 'No signed URL returned');
      return null;
    }
    
    return data.signedUrl;
  } catch (err) {
    console.debug(`Error signing path ${path}:`, err);
    return null;
  }
}

// Type for model file rows
type ModelFileRow = {
  id: string;
  file_url: string;
  file_type: 'original' | 'optimized' | 'thumbnail' | 'texture';
  format?: string | null;
  size_mb?: number | null;
};

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const scope = url.searchParams.get("scope") || "live";
    const limit = parseInt(url.searchParams.get("limit") || "20");
    const cursor = url.searchParams.get("cursor");
    const sort = url.searchParams.get("sort") || "created_at";
    const order = url.searchParams.get("order") || "desc";
    
    // Build base query with joins to avoid N+1
    let query = supabaseAdmin
      .from("models")
      .select(`
        *,
        model_files!inner(
          id,
          file_type,
          file_url,
          format,
          size_mb
        ),
        model_tags!inner(
          tag
        )
      `);
    
    if (scope === "live") {
      // Public: only LIVE models
      query = query.eq("status", "LIVE");
    } else if (scope === "mine") {
      // Authenticated: user's own models
      const user = await getUserFromRequest(req);
      if (!user) {
        return NextResponse.json({ error: "Not signed in" }, { status: 401 });
      }
      query = query.eq("owner_id", user.id);
    } else {
      return NextResponse.json({ error: "Invalid scope" }, { status: 400 });
    }
    
    // Apply pagination and sorting
    if (cursor) {
      query = query.lt("created_at", cursor);
    }
    
    query = query
      .order(sort, { ascending: order === "asc" })
      .limit(limit);
    
    const { data, error } = await query;
    
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    
    // Process results to add signed URLs and aggregate data
    const processedModels = await Promise.all(
      (data || []).map(async (model) => {
        // Find thumbnail and original files from child tables only
        const thumbnailFile = model.model_files?.find((f: ModelFileRow) => f.file_type === 'thumbnail');
        const originalFile = model.model_files?.find((f: ModelFileRow) => f.file_type === 'original');
        
        // Generate signed URLs using helper
        const thumbnailSignedUrl = thumbnailFile 
          ? await signPath(thumbnailFile.file_url, SIGNED_URL_TTL.THUMBNAIL_TTL)
          : null;
        
        const viewerSignedUrl = originalFile && ['GLB', 'GLTF'].includes(originalFile.format)
          ? await signPath(originalFile.file_url, SIGNED_URL_TTL.VIEWER_TTL)
          : null;
        
        return {
          ...model,
          // Default missing fields due to schema drift
          currency: model.currency || 'USD',
          price: model.price || 0,
          price_cents: Math.round((model.price || 0) * 100), // For UI compatibility
          // Signed URLs from child tables only
          thumbnail_signed_url: thumbnailSignedUrl,
          viewer_signed_url: viewerSignedUrl,
          // Tags from child table only
          tags: model.model_tags?.map((t: any) => t.tag) || [],
        };
      })
    );
    
    return NextResponse.json({ 
      models: processedModels,
      pagination: {
        limit,
        has_more: processedModels.length === limit,
        next_cursor: processedModels.length > 0 ? processedModels[processedModels.length - 1].created_at : null
      }
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed to fetch models" }, { status: 500 });
  }
}

// Helper function for resilient inserts with schema drift handling
async function insertWithCompat(table: string, payload: any, stripKeys: string[] = []) {
  try {
    const { data, error } = await supabaseAdmin
      .from(table)
      .insert(payload)
      .select("*")
      .single();
    
    if (error) throw error;
    return { data, error: null };
  } catch (error: any) {
    // Handle schema drift - retry without problematic columns
    if (error.message?.includes("could not find the 'currency' column")) {
      console.log(`models POST: retried without currency (column missing)`);
      const retryPayload = { ...payload };
      delete retryPayload.currency;
      const { data, error: retryError } = await supabaseAdmin
        .from(table)
        .insert(retryPayload)
        .select("*")
        .single();
      return { data, error: retryError };
    }
    
    if (error.message?.includes("could not find the 'price' column")) {
      console.log(`models POST: retried without price (column missing)`);
      const retryPayload = { ...payload };
      delete retryPayload.price;
      const { data, error: retryError } = await supabaseAdmin
        .from(table)
        .insert(retryPayload)
        .select("*")
        .single();
      return { data, error: retryError };
    }
    
    // Handle missing storage_path column
    if (error.message?.includes("could not find the 'storage_path' column")) {
      console.log(`models POST: retried without storage_path (column missing)`);
      const retryPayload = { ...payload };
      delete retryPayload.storage_path;
      const { data, error: retryError } = await supabaseAdmin
        .from(table)
        .insert(retryPayload)
        .select("*")
        .single();
      return { data, error: retryError };
    }
    
    // Handle other unknown column errors
    if (error.message?.includes("could not find the")) {
      console.log(`models POST: unknown column error - ${error.message}`);
      return { data: null, error: new Error("Server couldn't save this model. Please try again in a minute.") };
    }
    
    throw error;
  }
}

export async function POST(req: NextRequest) {
  try {
    // Check authentication
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    // Check role (CREATOR or SUPER only)
    const role = await getUserRole(user.id);
    if (!["CREATOR", "SUPER"].includes(role)) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const { 
      title, 
      description = "", 
      price = 0,
      currency = "USD",
      polygon_count = null,
      tags = [],
      model_id,
      files = []
    } = await req.json();

    if (!title || !model_id || !files.length) {
      return NextResponse.json({ error: "title, model_id, and files required" }, { status: 400 });
    }

    // Validate files array
    const originalFile = files.find((f: any) => f.file_type === 'original');
    if (!originalFile) {
      return NextResponse.json({ error: "Original file required" }, { status: 400 });
    }

    // Build clean insert payload (no legacy fields)
    const modelPayload = {
      id: model_id,
      title,
      description,
      price: price, // Keep as numeric, not cents
      currency,
      polygon_count,
      status: "LIVE",
      owner_id: user.id,
      // Legacy column - provide placeholder to satisfy NOT NULL constraint
      storage_path: `placeholder/${model_id}/original/unknown.bin`,
    };

    // Insert model with schema drift handling
    const { data: modelData, error: modelError } = await insertWithCompat("models", modelPayload, ['currency', 'price', 'storage_path']);

    if (modelError) {
      return NextResponse.json({ error: modelError.message }, { status: 400 });
    }

    // Insert model files
    const modelFiles = files.map((file: any) => ({
      model_id,
      file_type: file.file_type,
      file_url: file.file_url,
      format: file.format,
      size_mb: file.size_mb
    }));

    const { error: filesError } = await supabaseAdmin
      .from("model_files")
      .insert(modelFiles);

    if (filesError) {
      // Rollback model creation
      await supabaseAdmin.from("models").delete().eq("id", model_id);
      return NextResponse.json({ error: filesError.message }, { status: 400 });
    }

    // Insert tags (lowercase and dedupe)
    if (tags.length > 0) {
      const uniqueTags = [...new Set(tags.map((tag: string) => tag.toLowerCase().trim()))];
      const tagInserts = uniqueTags.map(tag => ({
        model_id,
        tag
      }));

      const { error: tagsError } = await supabaseAdmin
        .from("model_tags")
        .insert(tagInserts);

      if (tagsError) {
        // Rollback model and files
        await supabaseAdmin.from("model_files").delete().eq("model_id", model_id);
        await supabaseAdmin.from("models").delete().eq("id", model_id);
        return NextResponse.json({ error: tagsError.message }, { status: 400 });
      }
    }

    return NextResponse.json({ 
      id: model_id,
      files_count: modelFiles.length,
      tags_count: tags.length
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "save failed" }, { status: 500 });
  }
}
