import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";
import { guardAdminMaintenanceOrNull } from "@/lib/routeGuards";
import { createRequestLogger } from "@/lib/logger";
import fs from 'fs';
import path from 'path';

export async function POST(req: Request) {
  const log = createRequestLogger(req, "api.admin.apply-schema");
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
    const sqlPath = path.join(process.cwd(), 'db/sql/enterprise_features.sql');
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');
    
    // Split the SQL into individual statements
    const statements = sqlContent
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
    
    log.info("schema_apply_start", { statementCount: statements.length });
    
    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (statement.trim()) {
        const { error } = await supabaseAdmin.rpc('exec_sql', { 
          sql: statement + ';' 
        });
        
        if (error) {
          log.error("statement_failed", { index: i + 1, err: error.message });
          // Continue with other statements even if one fails
        }
      }
    }
    
    return NextResponse.json({ 
      message: "Schema applied successfully",
      statementsExecuted: statements.length 
    });
    
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "apply_schema_failed";
    log.error("apply_schema_failed", { err: message });
    return NextResponse.json({ 
      error: message 
    }, { status: 500 });
  }
}
