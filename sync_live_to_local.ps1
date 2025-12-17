# PowerShell script to sync live Supabase to local
# Usage: .\sync_live_to_local.ps1

param(
    [Parameter(Mandatory=$true)]
    [string]$LiveConnectionString,

    # Optional: provide password separately (preferred vs embedding in connection string)
    [SecureString]$LivePassword,
    
    [string]$LocalConnectionString = "postgresql://postgres:postgres@localhost:54322/postgres",
    
    [string]$OutputDir = "supabase_sync",

    # Which schemas to sync from live into local. Default is just your app schema.
    [string[]]$Schemas = @("public"),

    # If set, do NOT exclude Supabase-managed schemas (auth/storage/realtime/extensions/etc).
    # WARNING: Restoring these into local Supabase often fails due to ownership/superuser restrictions.
    [switch]$IncludeSupabaseInternal,

    # Use a single custom-format dump + pg_restore (more reliable than raw SQL for complex schemas)
    [switch]$UseCustomDump,

    # When used with -UseCustomDump, drops existing objects before restore
    [switch]$CleanLocal
)

Write-Host "Syncing Live Supabase to Local..." -ForegroundColor Cyan

if (-not (Get-Command pg_dump -ErrorAction SilentlyContinue)) {
    Write-Host "pg_dump not found. Install PostgreSQL client tools and ensure pg_dump is on PATH." -ForegroundColor Red
    exit 1
}

if (-not (Get-Command psql -ErrorAction SilentlyContinue)) {
    Write-Host "psql not found. Install PostgreSQL client tools and ensure psql is on PATH." -ForegroundColor Red
    exit 1
}

if ($UseCustomDump -and -not (Get-Command pg_restore -ErrorAction SilentlyContinue)) {
    Write-Host "pg_restore not found. Install PostgreSQL client tools and ensure pg_restore is on PATH." -ForegroundColor Red
    exit 1
}

$liveConn = $LiveConnectionString.Trim()

$excludeSchemas = @(
    "auth",
    "realtime",
    "storage",
    "extensions",
    "supabase_migrations",
    "graphql_public",
    "pgbouncer",
    "vault"
)

if ($IncludeSupabaseInternal) {
    $excludeSchemas = @()
}

$pgDumpSchemaArgs = @()
foreach ($s in $Schemas) {
    if ($s) { $pgDumpSchemaArgs += @('--schema', $s) }
}

$pgDumpExcludeArgs = @()
foreach ($es in $excludeSchemas) {
    if ($es) { $pgDumpExcludeArgs += @('--exclude-schema', $es) }
}

$pgRestoreSchemaArgs = @()
foreach ($s in $Schemas) {
    if ($s) { $pgRestoreSchemaArgs += @('--schema', $s) }
}

$pgRestoreExcludeArgs = @()
foreach ($es in $excludeSchemas) {
    if ($es) { $pgRestoreExcludeArgs += @('--exclude-schema', $es) }
}

# If the user embedded a password in the connection string, strip it out (safer) and use it as LivePassword if not provided.
# Example: postgresql://postgres:secret@host:5432/postgres  ->  postgresql://postgres@host:5432/postgres
if ($liveConn -match '^postgresql:\/\/([^:\/@]+):([^@]*)@') {
    $embeddedPass = $Matches[2]
    $liveConn = $liveConn -replace '^postgresql:\/\/([^:\/@]+):[^@]*@', 'postgresql://$1@'
    if (-not $LivePassword) {
        $LivePassword = ConvertTo-SecureString -String $embeddedPass -AsPlainText -Force
    }
}

# Supabase hosted Postgres generally requires SSL. If the user didn't add it, append it.
if ($liveConn -match "supabase\\.co" -and $liveConn -notmatch "sslmode=") {
    if ($liveConn -match "\\?") {
        $liveConn = "$liveConn&sslmode=require"
    } else {
        $liveConn = "$liveConn?sslmode=require"
    }
}

# Create output directory
if (-not (Test-Path $OutputDir)) {
    New-Item -ItemType Directory -Path $OutputDir | Out-Null
}

if (-not $LivePassword) {
    $LivePassword = Read-Host "Enter LIVE database password" -AsSecureString
}

$prevPgPassword = $env:PGPASSWORD
$bstrPwd = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($LivePassword)
try {
    $env:PGPASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstrPwd)
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstrPwd)
}

try {
    if ($UseCustomDump) {
        Write-Host "Step 1: Exporting full dump (schema + data) from live database..." -ForegroundColor Yellow
        $dumpFile = Join-Path $OutputDir "full.dump"
        $dumpArgs = @(
            $liveConn,
            '--format=custom',
            '--no-owner',
            '--no-acl',
            '-f', $dumpFile
        ) + $pgDumpSchemaArgs + $pgDumpExcludeArgs
        & pg_dump @dumpArgs

        if ($LASTEXITCODE -ne 0) {
            Write-Host "Failed to export full dump" -ForegroundColor Red
            exit 1
        }

        Write-Host "Full dump exported to $dumpFile" -ForegroundColor Green

        Write-Host "Step 2: Restoring dump to local database..." -ForegroundColor Yellow

        # Local Supabase often has an auth trigger that depends on public.handle_new_user().
        # When we restore only the public schema with --clean, pg_restore tries to DROP the function,
        # which fails if the auth trigger still exists. Temporarily remove it and add it back after.
        if (-not $IncludeSupabaseInternal -and ($Schemas -contains 'public')) {
            Write-Host "Preparing local DB for restore (dropping dependent auth trigger)..." -ForegroundColor Yellow
            & psql $LocalConnectionString -v ON_ERROR_STOP=0 -c "DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;" | Out-Null
            & psql $LocalConnectionString -v ON_ERROR_STOP=0 -c "DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;" | Out-Null
        }

        if ($CleanLocal) {
            $restoreArgs = @(
                '--clean',
                '--if-exists',
                '--no-owner',
                '--no-acl',
                "--dbname=$LocalConnectionString",
                $dumpFile
            ) + $pgRestoreSchemaArgs + $pgRestoreExcludeArgs
            & pg_restore @restoreArgs
        } else {
            $restoreArgs = @(
                '--no-owner',
                '--no-acl',
                "--dbname=$LocalConnectionString",
                $dumpFile
            ) + $pgRestoreSchemaArgs + $pgRestoreExcludeArgs
            & pg_restore @restoreArgs
        }

        if ($LASTEXITCODE -ne 0) {
            Write-Host "Failed to restore dump to local" -ForegroundColor Red
            exit 1
        }

        Write-Host "Restore complete" -ForegroundColor Green

        if (-not $IncludeSupabaseInternal -and ($Schemas -contains 'public')) {
            Write-Host "Recreating auth signup trigger (if possible)..." -ForegroundColor Yellow
                        & psql $LocalConnectionString -v ON_ERROR_STOP=0 -c 'DO $$ BEGIN
    IF EXISTS (
        SELECT 1
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = ''public'' AND p.proname = ''handle_new_user''
    ) THEN
        IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = ''on_auth_user_created'') THEN
            CREATE TRIGGER on_auth_user_created
            AFTER INSERT ON auth.users
            FOR EACH ROW
            EXECUTE FUNCTION public.handle_new_user();
        END IF;
    END IF;
END $$;' | Out-Null
        }

        Write-Host "`nSync complete! Files saved in $OutputDir" -ForegroundColor Cyan
        Write-Host "Note: Review the files before committing to git" -ForegroundColor Yellow
        exit 0
    }

    Write-Host "Step 1: Exporting schema from live database..." -ForegroundColor Yellow
    $schemaFile = Join-Path $OutputDir "schema.sql"
    $schemaArgs = @(
        $liveConn,
        '--schema-only',
        '--no-owner',
        '--no-acl',
        '-f', $schemaFile
    ) + $pgDumpSchemaArgs + $pgDumpExcludeArgs
    & pg_dump @schemaArgs

    if ($LASTEXITCODE -ne 0) {
        Write-Host "Failed to export schema" -ForegroundColor Red
        exit 1
    }

    Write-Host "Schema exported to $schemaFile" -ForegroundColor Green

    Write-Host "Step 2: Exporting data from live database..." -ForegroundColor Yellow
    $dataFile = Join-Path $OutputDir "data.sql"
    $dataArgs = @(
        $liveConn,
        '--data-only',
        '--no-owner',
        '--no-acl',
        '-f', $dataFile
    ) + $pgDumpSchemaArgs + $pgDumpExcludeArgs
    & pg_dump @dataArgs

    if ($LASTEXITCODE -ne 0) {
        Write-Host "Failed to export data" -ForegroundColor Red
        exit 1
    }

    Write-Host "Data exported to $dataFile" -ForegroundColor Green

    Write-Host "Step 3: Importing schema to local database..." -ForegroundColor Yellow
    psql $LocalConnectionString -f $schemaFile

    if ($LASTEXITCODE -ne 0) {
        Write-Host "Failed to import schema" -ForegroundColor Red
        exit 1
    }

    Write-Host "Schema imported" -ForegroundColor Green

    Write-Host "Step 4: Importing data to local database..." -ForegroundColor Yellow
    psql $LocalConnectionString -f $dataFile

    if ($LASTEXITCODE -ne 0) {
        Write-Host "Data import had errors (this might be normal if tables already exist)" -ForegroundColor Yellow
    } else {
        Write-Host "Data imported" -ForegroundColor Green
    }

    Write-Host "`nSync complete! Files saved in $OutputDir" -ForegroundColor Cyan
    Write-Host "Note: Review the files before committing to git" -ForegroundColor Yellow
}
finally {
    $env:PGPASSWORD = $prevPgPassword
}


