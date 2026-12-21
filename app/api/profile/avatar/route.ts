import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { createLogger } from "@/lib/logger";

const log = createLogger("api.profile.avatar");

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('avatar') as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: "Invalid file type. Only JPEG, PNG, and WebP are allowed." }, { status: 400 });
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      return NextResponse.json({ error: "File too large. Maximum size is 5MB." }, { status: 400 });
    }

    // Derive the extension from the validated MIME type, not from the client's
    // filename: a file called "avatar" (no dot) used to yield a nonsense
    // extension, and the name itself is attacker-controlled.
    const EXT_BY_MIME: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
    };
    const fileExt = EXT_BY_MIME[file.type] ?? 'bin';
    // Matches the existing bucket layout: avatars/<user-id>/avatar.<ext>, which
    // is also what profiles.avatar_url stores.
    const folder = `avatars/${user.id}`;
    const filePath = `${folder}/avatar.${fileExt}`;

    // Convert file to buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabaseAdmin.storage
      .from('avatars')
      .upload(filePath, buffer, {
        contentType: file.type,
        upsert: true, // Allow overwriting existing avatars
      });

    if (uploadError) {
      log.error('Avatar upload error:', { detail: uploadError });
      return NextResponse.json({ error: "Failed to upload avatar" }, { status: 500 });
    }

    // Update user profile with new avatar URL
    const { error: updateError } = await supabaseAdmin
      .from('profiles')
      .update({ 
        avatar_url: filePath,
        updated_at: new Date().toISOString()
      })
      .eq('id', user.id);

    if (updateError) {
      log.error('Profile update error:', { detail: updateError });
      return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
    }

    // Remove any previous avatar in this user's folder. Without this, changing
    // format (png -> jpg) leaves the old object orphaned in storage forever.
    // Runs after the profile update, so a failed save never deletes the old one.
    try {
      const { data: existing } = await supabaseAdmin.storage
        .from('avatars')
        .list(folder);
      const stale = (existing ?? [])
        .map((object) => `${folder}/${object.name}`)
        .filter((path) => path !== filePath);
      if (stale.length > 0) {
        await supabaseAdmin.storage.from('avatars').remove(stale);
      }
    } catch (cleanupError: any) {
      // Best effort: a leftover object is untidy, not broken.
      log.warn('stale avatar cleanup failed', { detail: cleanupError?.message || cleanupError });
    }

    // Generate signed URL for the avatar
    const { data: signedUrlData } = await supabaseAdmin.storage
      .from('avatars')
      .createSignedUrl(filePath, 60 * 60 * 24 * 365); // 1 year

    return NextResponse.json({
      success: true,
      avatar_url: signedUrlData?.signedUrl || null,
      file_path: filePath
    });

  } catch (error) {
    log.error('Avatar upload error:', { detail: error });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get current avatar path
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('avatar_url')
      .eq('id', user.id)
      .single();

    if (profile?.avatar_url) {
      // Delete from storage
      const { error: deleteError } = await supabaseAdmin.storage
        .from('avatars')
        .remove([profile.avatar_url]);

      if (deleteError) {
        log.error('Avatar deletion error:', { detail: deleteError });
      }
    }

    // Update profile to remove avatar URL
    const { error: updateError } = await supabaseAdmin
      .from('profiles')
      .update({ 
        avatar_url: null,
        updated_at: new Date().toISOString()
      })
      .eq('id', user.id);

    if (updateError) {
      log.error('Profile update error:', { detail: updateError });
      return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
    }

    return NextResponse.json({ success: true });

  } catch (error) {
    log.error('Avatar deletion error:', { detail: error });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
