# =========================
# Helper Functions for Configuration and Logging
# =========================

function Write-Log($msg) {
    try {
        "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $msg" | Out-File $Global:logFile -Append -Encoding UTF8
    }
    catch {
        Write-Host "Logging failed: $_"
    }
}

function Get-ConfigValue {
    param(
        [Parameter(Mandatory=$true)]
        $ConfigObject,

        [Parameter(Mandatory=$true)]
        [string]$PropertyName,

        $DefaultValue
    )

    if (
        $ConfigObject.PSObject.Properties.Name -contains $PropertyName -and
        $ConfigObject.$PropertyName -ne $null -and
        $ConfigObject.$PropertyName -ne ""
    ) {
        return $ConfigObject.$PropertyName
    }

    return $DefaultValue
}

function Load-Config {
    try {
        if (-Not (Test-Path $ConfigPath)) {
            Write-Log "Config file missing."
            return
        }

        $fileInfo = Get-Item $ConfigPath

        if ($Global:ConfigLastWrite -eq $fileInfo.LastWriteTime) {
            return  # no change
        }

        $newConfig = Get-Content $ConfigPath -Raw | ConvertFrom-Json

        # Validate basic fields
        if (-Not $newConfig.port -or -Not $newConfig.authToken) {
            Write-Log "Invalid config structure, keeping old config."
            return
        }

        if ($newConfig.port -ne $Global:port) {
            Write-Log "port change detected, restart required."
        }

        # Overwrite global values
        $Global:port = Get-ConfigValue $newConfig "port" $Global:port
        $Global:allowedIPs = Get-ConfigValue $newConfig "allowedIPs" $Global:allowedIPs
        $Global:allowedSubnet = Get-ConfigValue $newConfig "allowedSubnet" $Global:allowedSubnet
        $Global:authToken = Get-ConfigValue $newConfig "authToken" $Global:authToken
        $Global:enableCORS = Get-ConfigValue $newConfig "enableCORS" $Global:enableCORS
        $Global:allowedOrigin = Get-ConfigValue $newConfig "allowedOrigin" $Global:allowedOrigin
        $Global:updateIntervalSeconds = Get-ConfigValue $newConfig "updateIntervalSeconds" $Global:updateIntervalSeconds
        $Global:updateStaticIntervalSeconds = Get-ConfigValue $newConfig "updateStaticIntervalSeconds" $Global:updateStaticIntervalSeconds
        $Global:updateConfigIntervalSeconds = Get-ConfigValue $newConfig "updateConfigIntervalSeconds" $Global:updateConfigIntervalSeconds
        
        # logFile - if relative path, join with script folder
        $logFileValue = Get-ConfigValue $newConfig "logFile" $Global:logFile
        if ($logFileValue -and -not [System.IO.Path]::IsPathRooted($logFileValue)) {
            $Global:logFile = Join-Path $ScriptDir $logFileValue
        } else {
            $Global:logFile = $logFileValue
        }
        # =========================

        $Global:ConfigLastWrite = $fileInfo.LastWriteTime

        Write-Log "Config reloaded successfully."
    }
    catch {
        Write-Log "Config reload failed: $_"
    }
}

function Save-Config {
    try {
        # logFile - if in script folder, save relative path
        $logFileToSave = $Global:logFile
        $normalizedScriptDir = $ScriptDir.TrimEnd('\', '/')
        $normalizedlogFile = $Global:logFile.TrimEnd('\', '/')
        if ($normalizedlogFile.StartsWith($normalizedScriptDir + '\')) {
            $logFileToSave = $normalizedlogFile.Substring($normalizedScriptDir.Length + 1)
        }
        
        $configObject = @{
            port = $Global:port
            allowedIPs = @($Global:allowedIPs)  # Force array
            allowedSubnet = $Global:allowedSubnet
            authToken = $Global:authToken
            enableCORS = $Global:enableCORS
            allowedOrigin = $Global:allowedOrigin
            updateIntervalSeconds = $Global:updateIntervalSeconds
            updateStaticIntervalSeconds = $Global:updateStaticIntervalSeconds
            updateConfigIntervalSeconds = $Global:updateConfigIntervalSeconds
            logFile = $logFileToSave
        }
        
        $json = $configObject | ConvertTo-Json -Depth 3
        # Compress empty arrays
        $json = $json -replace '\[\s+\]', '[]'
        $json | Out-File $ConfigPath -Encoding UTF8
        
        # Update LastWriteTime
        $fileInfo = Get-Item $ConfigPath
        $Global:ConfigLastWrite = $fileInfo.LastWriteTime
        
        Write-Log "Config saved successfully."
        return $true
    }
    catch {
        Write-Log "Config save failed: $_"
        return $false
    }
}
