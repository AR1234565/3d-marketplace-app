import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";
import { guardAdminMaintenanceOrNull } from "@/lib/routeGuards";
import { createRequestLogger } from "@/lib/logger";
import fs from 'fs';
import path from 'path';

export async function POST(req: Request) {
  const log = createRequestLogger(req, "api.admin.setup-database");
  try {
    const maintenanceBlock = guardAdminMaintenanceOrNull();
    if (maintenanceBlock) return maintenanceBlock;

    // SECURITY: Require SUPER role authentication
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const role = await getUserRole(user.id);
    if (role !== "SUPER") {
      return NextResponse.json({ error: "Insufficient permissions. SUPER role required." }, { status: 403 });
    }

    // Read the SQL file
    const sqlPath = path.join(process.cwd(), 'db/sql/add_missing_columns.sql');
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');
    
    // Split the SQL into individual statements
    const statements = sqlContent
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
    
    log.info("setup_start", { statementCount: statements.length });
    
    const results = [];
    
    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (statement.trim()) {
        try {
          const { error } = await supabaseAdmin.rpc('exec_sql', { 
            sql: statement + ';' 
          });
          
          if (error) {
            log.error("statement_failed", { index: i + 1, err: error.message });
            results.push({ statement: i + 1, error: error.message });
          } else {
            results.push({ statement: i + 1, success: true });
          }
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : "unknown";
          log.error("statement_exception", { index: i + 1, err: msg });
          results.push({ statement: i + 1, error: msg });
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
    
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "setup_failed";
    log.error("setup_failed", { err: message });
    return NextResponse.json({ 
      error: message 
    }, { status: 500 });
  }
}
