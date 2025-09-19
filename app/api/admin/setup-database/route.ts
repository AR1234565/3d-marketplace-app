import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";
import fs from 'fs';
import path from 'path';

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
      return NextResponse.json({ error: "Database setup not available in production" }, { status: 403 });
    }

    console.log('Setting up database schema...');
    
    // Read the SQL file
    const sqlPath = path.join(process.cwd(), 'db/sql/add_missing_columns.sql');
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');
    
    // Split the SQL into individual statements
    const statements = sqlContent
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
    
    console.log(`Executing ${statements.length} SQL statements...`);
    
    const results = [];
    
    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (statement.trim()) {
        console.log(`Executing statement ${i + 1}: ${statement.substring(0, 50)}...`);
        
        try {
          const { data, error } = await supabaseAdmin.rpc('exec_sql', { 
            sql: statement + ';' 
          });
          
          if (error) {
            console.error(`Error in statement ${i + 1}:`, error);
            results.push({ statement: i + 1, error: error.message });
          } else {
            results.push({ statement: i + 1, success: true });
          }
        } catch (err: any) {
          console.error(`Exception in statement ${i + 1}:`, err);
          results.push({ statement: i + 1, error: err.message });
        }
      }
    }
    
    const successCount = results.filter(r => r.success).length;
    const errorCount = results.filter(r => r.error).length;
    
    return NextResponse.json({ 
      message: `Database setup completed. ${successCount} statements succeeded, ${errorCount} failed.`,
      results,
      successCount,
      errorCount
    });
    
  } catch (error: any) {
    console.error("Error setting up database:", error);
    return NextResponse.json({ 
      error: error.message 
    }, { status: 500 });
  }
}
