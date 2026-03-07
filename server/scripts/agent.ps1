# =========================
# Hardware Monitoring Agent
# =========================
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ServerDir = Split-Path -Parent $ScriptDir
$ConfigPath = Join-Path $ServerDir "config.json"
$Global:AgentScriptPath = $MyInvocation.MyCommand.Path

if (-Not (Test-Path $ConfigPath)) {
    Write-Host "Config file not found: $ConfigPath"
    Write-Host "Please create config.json from config.example.json in the server directory"
    exit 1
}

# =========================
# Global Variables
# =========================
$Global:CachedData = @{}
$Global:DynamicData = @{}
$Global:LastUpdate = Get-Date "2000-01-01"
$Global:StaticInfo = $null
$Global:LastStaticUpdate = Get-Date "2000-01-01"
$Global:SmartData = @{}
$Global:LastSmartUpdate = Get-Date "2000-01-01"
$Global:ConfigLastWrite = $null
$Global:HasNvidiaSmi = $null

$Global:port = 8790
$Global:allowedIPs = @()
$Global:allowedSubnet = "192.168.1.*"
$Global:authToken = ""
$Global:enableCORS = $true
$Global:allowedOrigin = "*"
$Global:intervalSecondsDynamic = 2
$Global:intervalSecondsStatic = 60
$Global:intervalSecondsSmart = 10
$Global:intervalSecondsConfig = 30
$Global:logFile = Join-Path $ServerDir "agent.log"
$Global:maxLogEntries = 500
$Global:logTrimBatchSize = 100
$Global:LogEntriesSinceTrimCheck = 0

# =========================
# Load Modules
# =========================
. (Join-Path $ScriptDir "functions.ps1")
. (Join-Path $ScriptDir "hardware-static.ps1")
. (Join-Path $ScriptDir "hardware-smart.ps1")
. (Join-Path $ScriptDir "hardware-dynamic.ps1")
. (Join-Path $ScriptDir "endpoints.ps1")

Load-Config
Trim-LogFile

# =========================
# Initialization
# =========================

# Check nvidia-smi
if ($null -eq $Global:HasNvidiaSmi) {
    $Global:HasNvidiaSmi = $null -ne (Get-Command "nvidia-smi" -ErrorAction SilentlyContinue)
    Write-Log "NVIDIA SMI detected: $Global:HasNvidiaSmi"
}

# Initialize static info at startup
Write-Log "Initializing static info..."
Update-StaticInfo

# Initialize S.M.A.R.T. data
Write-Log "Gathering S.M.A.R.T. data..."
Update-SmartData

# Initialize first data set
Write-Log "Gathering initial hardware data..."
Update-HardwareData

$listener = $null
$startupPrefixes = @(
    "http://+:$port/",
    "http://localhost:$port/",
    "http://127.0.0.1:$port/"
)

$listenerStarted = $false
$lastStartError = $null
$lastStartErrorMessage = "Unknown startup error."

foreach ($prefix in $startupPrefixes) {
    $candidateListener = $null
    try {
        $candidateListener = New-Object System.Net.HttpListener
        $candidateListener.Prefixes.Add($prefix)
        $candidateListener.Start()
        $listener = $candidateListener
        $listenerStarted = $true
        Write-Log "Agent started on prefix $prefix"
        break
    }
    catch {
        $lastStartError = $_
        if ($null -ne $_.Exception -and -not [string]::IsNullOrWhiteSpace($_.Exception.Message)) {
            $lastStartErrorMessage = $_.Exception.Message
        }
        else {
            $lastStartErrorMessage = "$_"
        }

        Write-Log "Listener start failed on prefix $prefix : $lastStartErrorMessage"

        if ($null -ne $candidateListener) {
            try {
                $candidateListener.Close()
            }
            catch {
            }
        }
    }
}

if (-not $listenerStarted) {
    $currentUser = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
    Write-Host "Failed to start HTTP listener on port $port."
    Write-Host "Last error: $lastStartErrorMessage"
    Write-Host ""
    Write-Host "To allow non-admin wildcard binding, run PowerShell as Administrator and execute:"
    Write-Host "  netsh http add urlacl url=http://+:$port/ user=\"$currentUser\""
    Write-Host ""
    Write-Host "Or start this script in an elevated PowerShell session."
    exit 1
}

# =========================
# Main Loop
# =========================
$running = $true
$lastConfigCheck = Get-Date

while ($running) {
    try {
        # Wait for HTTP request (blocking) - first respond, then update
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response

        if ($enableCORS) {
            $response.Headers.Add("Access-Control-Allow-Origin", $allowedOrigin)
            $response.Headers.Add("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            $response.Headers.Add("Access-Control-Allow-Headers", "Content-Type, X-Auth")
            $response.Headers.Add("Access-Control-Max-Age", "60") # cache preflight for 1 minute
        }

        if ($request.HttpMethod -eq "OPTIONS") {
            $response.StatusCode = 200
            $response.Close()
            continue
        }

        $remoteIP = $request.RemoteEndPoint.Address.ToString()

        # IP Verification
        if (
            ($allowedIPs -notcontains $remoteIP) -and
            ($remoteIP -notlike $allowedSubnet) -and
            ($remoteIP -ne "127.0.0.1") -and
            ($remoteIP -ne "::1")
        ) {
            Write-Log "Not AllowedIP requested from $remoteIP"
            $response.StatusCode = 403
            $response.Close()
            continue
        }

        # Token Verification
        $authFromHeader = $request.Headers["X-Auth"]
        $authFromQuery = $request.QueryString["auth"]

        if ($request.HttpMethod -eq "GET") {
            if ($authFromHeader -ne $authToken -and $authFromQuery -ne $authToken) {
                Write-Log "Not X-Auth/auth requested from $remoteIP"
                $response.StatusCode = 403
                $response.Close()
                continue
            }
        }
        else {
            if ($authFromHeader -ne $authToken) {
                Write-Log "Not X-Auth requested from $remoteIP"
                $response.StatusCode = 403
                $response.Close()
                continue
            }
        }

        # Process endpoint
        $shouldStop = Handle-Endpoint -request $request -response $response -remoteIP $remoteIP
        
        if (-not $shouldStop) {
            $response.OutputStream.Close()
        }
        
        if ($shouldStop) {
            $running = $false
            continue
        }
        
        # Check config only once every x seconds
        $timeSinceConfigUpdate = (Get-Date) - $lastConfigCheck
        if ($timeSinceConfigUpdate.TotalSeconds -gt $Global:intervalSecondsConfig) {
            Load-Config
            $lastConfigCheck = Get-Date
        }
        
        # Update data AFTER responding to request (but only if needed)
        $timeSinceDynamicUpdate = (Get-Date) - $Global:LastUpdate
        $timeSinceStaticUpdate = (Get-Date) - $Global:LastStaticUpdate
        $timeSinceSmartUpdate = (Get-Date) - $Global:LastSmartUpdate
        
        # Update only if more than half the interval has passed since last update
        if ($timeSinceStaticUpdate.TotalSeconds -gt ($intervalSecondsStatic * 0.75)) {
            Update-StaticInfo
        }
        if ($timeSinceSmartUpdate.TotalSeconds -gt ($intervalSecondsSmart * 0.75)) {
            Update-SmartData
        }
        if ($timeSinceDynamicUpdate.TotalSeconds -gt ($intervalSecondsDynamic * 0.75)) {
            Update-HardwareData
        }
    }
    catch {
        $listenerUnavailable = ($null -eq $listener) -or (-not $listener.IsListening)
        $errorText = if ($null -ne $_.Exception) { $_.Exception.ToString() } else { "$_" }

        if ($listenerUnavailable -or $errorText -match "Cannot access a disposed object") {
            Write-Log "Listener is no longer available, stopping loop. Error: $errorText"
            $running = $false
            break
        }

        Write-Log "LOOP ERROR: $errorText"
        Start-Sleep -Milliseconds 200
    }
}

Write-Log "Agent stopped"
if ($null -ne $listener) {
    try {
        if ($listener.IsListening) {
            $listener.Stop()
        }
        $listener.Close()
    }
    catch {
        Write-Log "Listener cleanup error: $_"
    }
}
