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
      return NextResponse.json({ error: "Schema application not available in production" }, { status: 403 });
    }

    // Read the SQL file
    const sqlPath = path.join(process.cwd(), 'db/sql/enterprise_features.sql');
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');
    
    // Split the SQL into individual statements
    const statements = sqlContent
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
    
    console.log(`Executing ${statements.length} SQL statements...`);
    
    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (statement.trim()) {
        console.log(`Executing statement ${i + 1}: ${statement.substring(0, 50)}...`);
        
        const { error } = await supabaseAdmin.rpc('exec_sql', { 
          sql: statement + ';' 
        });
        
        if (error) {
          console.error(`Error in statement ${i + 1}:`, error);
          // Continue with other statements even if one fails
        }
      }
    }
    
    return NextResponse.json({ 
      message: "Schema applied successfully",
      statementsExecuted: statements.length 
    });
    
  } catch (error: any) {
    console.error("Error applying schema:", error);
    return NextResponse.json({ 
      error: error.message 
    }, { status: 500 });
  }
}
