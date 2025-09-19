import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";

export async function POST(req: Request) {
  try {
    // SECURITY: Require SUPER role authentication
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const role = await getUserRole(user.id);
    if (role !== "SUPER") {
      return NextResponse.json({ error: "Insufficient permissions. SUPER role required." }, { status: 403 });
    }

    // SECURITY: Only allow in development environment
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "Schema modification not available in production" }, { status: 403 });
    }

    console.log('Fixing file_url column issue...');
    
    // Check if file_url column exists
    const { data: columns, error: columnError } = await supabaseAdmin.rpc('exec_sql', {
      sql: `
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'model_files' 
        AND table_schema = 'public'
        AND column_name IN ('file_url', 'storage_path');
      `
    });
    
    console.log('Current columns:', columns);
    
    // If file_url doesn't exist but storage_path does, we need to update the queries
    // For now, let's just add the file_url column if it doesn't exist
    const { error: addColumnError } = await supabaseAdmin.rpc('exec_sql', {
      sql: `
        ALTER TABLE public.model_files 
        ADD COLUMN IF NOT EXISTS file_url TEXT;
      `
    });
    
    if (addColumnError) {
      console.error('Error adding file_url column:', addColumnError);
    }
    
    // Update existing records to populate file_url from storage_path
    const { error: updateError } = await supabaseAdmin.rpc('exec_sql', {
      sql: `
        UPDATE public.model_files 
        SET file_url = storage_path 
        WHERE file_url IS NULL AND storage_path IS NOT NULL;
      `
    });
    
    if (updateError) {
      console.error('Error updating file_url values:', updateError);
    }
    
    return NextResponse.json({ 
      message: "File URL column fix completed",
      addedColumn: !addColumnError,
      updatedRecords: !updateError
    });
    
  } catch (error: any) {
    console.error("Error fixing file_url column:", error);
    return NextResponse.json({ 
      error: error.message 
    }, { status: 500 });
  }
}
