# =========================
# Helper Functions for Configuration and Logging
# =========================

function Write-Log($msg) {
    try {
        "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $msg" | Out-File $Global:logFile -Append -Encoding UTF8

        $Global:LogEntriesSinceTrimCheck++
        if (
            $Global:maxLogEntries -gt 0 -and
            $Global:logTrimBatchSize -gt 0 -and
            $Global:LogEntriesSinceTrimCheck -ge $Global:logTrimBatchSize
        ) {
            $Global:LogEntriesSinceTrimCheck = 0
            Trim-LogFile -BatchMode
        }
    }
    catch {
        Write-Host "Logging failed: $_"
    }
}

function Trim-LogFile {
    param(
        [switch]$BatchMode
    )

    try {
        if (
            -not (Test-Path $Global:logFile) -or
            $Global:maxLogEntries -lt 1
        ) {
            return
        }

        $allLines = Get-Content $Global:logFile
        if ($allLines.Count -le $Global:maxLogEntries) {
            return
        }

        if ($BatchMode) {
            $skipCount = [Math]::Min($Global:logTrimBatchSize, $allLines.Count)
        }
        else {
            $linesToKeep = [Math]::Min($Global:maxLogEntries, $allLines.Count)
            $skipCount = $allLines.Count - $linesToKeep
        }

        $allLines | Select-Object -Skip $skipCount | Set-Content $Global:logFile -Encoding UTF8
    }
    catch {
        Write-Host "Log trim failed: $_"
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

    if ($ConfigObject.PSObject.Properties.Name -contains $PropertyName -and
        $null -ne $ConfigObject.$PropertyName) {
        return ,$ConfigObject.$PropertyName
    }
    return ,$DefaultValue
}

function Test-ConfigValue($Name, $Value) {
    switch ($Name) {
        { $_ -in 'intervalSecondsDynamic', 'intervalSecondsStatic', 'intervalSecondsConfig', 'intervalSecondsSmart' } {
            return ($Value -is [ValueType] -and $Value -isnot [bool] -and $Value -ge 1 -and $Value -le 86400)
        }
        { $_ -in 'maxLogEntries', 'logTrimBatchSize', 'port' } {
            $maximum = if ($Name -eq 'port') { 65535 } else { 100000 }
            return ($Value -is [ValueType] -and $Value -isnot [bool] -and $Value -ge 1 -and $Value -le $maximum -and [math]::Floor($Value) -eq $Value)
        }
        'enableCORS' { return ($Value -is [bool]) }
        'allowedIPs' {
            if ($Value -isnot [array]) { return $false }
            foreach ($ip in $Value) {
                $parsed = $null
                if ($ip -isnot [string] -or -not [System.Net.IPAddress]::TryParse($ip, [ref]$parsed)) { return $false }
            }
            return $true
        }
        'allowedSubnet' { return ($Value -is [string] -and ($Value -eq '' -or $Value -match '^[0-9a-fA-F.:*]+$')) }
        'allowedOrigin' { return ($Value -is [string] -and $Value -notmatch '[\r\n]' -and ($Value -eq '' -or $Value -eq '*' -or $Value -match '^https?://[^/\s]+$')) }
        'authToken' { return ($Value -is [string] -and -not [string]::IsNullOrWhiteSpace($Value) -and $Value -cne 'your-password-here' -and $Value -notmatch '[\r\n]') }
        'logFile' { return ($Value -is [string] -and -not [string]::IsNullOrWhiteSpace($Value)) }
        'scheme' { return ($Value -is [string] -and $Value -cin 'http', 'https') }
        'allowInsecureHttp' { return ($Value -is [bool]) }
        default { return $false }
    }
}

function Load-Config {
    try {
        if (-Not (Test-Path $ConfigPath)) {
            Write-Log "Config file missing."
            return $false
        }

        $fileInfo = Get-Item $ConfigPath

        if ($Global:ConfigLastWrite -eq $fileInfo.LastWriteTime) {
            return $true  # no change
        }

        $newConfig = Get-Content -LiteralPath $ConfigPath -Raw -ErrorAction Stop | ConvertFrom-Json -ErrorAction Stop

        # Validate the entire configuration before changing runtime state.
        if (-not (Test-ConfigValue 'port' $newConfig.port) -or -not (Test-ConfigValue 'authToken' $newConfig.authToken)) {
            throw 'Invalid port or authentication token.'
        }
        $knownFields = @('port', 'authToken', 'scheme', 'allowInsecureHttp', 'allowedIPs', 'allowedSubnet', 'enableCORS', 'allowedOrigin', 'intervalSecondsDynamic', 'intervalSecondsStatic', 'intervalSecondsSmart', 'intervalSecondsConfig', 'maxLogEntries', 'logTrimBatchSize', 'logFile')
        foreach ($property in $newConfig.PSObject.Properties) {
            if ($property.Name -in $knownFields -and -not (Test-ConfigValue $property.Name $property.Value)) {
                throw "Invalid configuration field: $($property.Name)"
            }
        }
        if ($newConfig.port -ne $Global:port) {
            Write-Log "port change detected, restart required."
        }

        # Overwrite global values
        $Global:port = Get-ConfigValue $newConfig "port" $Global:port
        $Global:scheme = Get-ConfigValue $newConfig "scheme" $Global:scheme
        $Global:allowInsecureHttp = Get-ConfigValue $newConfig "allowInsecureHttp" $Global:allowInsecureHttp
        $Global:allowedIPs = Get-ConfigValue $newConfig "allowedIPs" $Global:allowedIPs
        $Global:allowedSubnet = Get-ConfigValue $newConfig "allowedSubnet" $Global:allowedSubnet
        $Global:authToken = Get-ConfigValue $newConfig "authToken" $Global:authToken
        $Global:enableCORS = Get-ConfigValue $newConfig "enableCORS" $Global:enableCORS
        $Global:allowedOrigin = Get-ConfigValue $newConfig "allowedOrigin" $Global:allowedOrigin
        $Global:intervalSecondsDynamic = Get-ConfigValue $newConfig "intervalSecondsDynamic" $Global:intervalSecondsDynamic
        $Global:intervalSecondsStatic = Get-ConfigValue $newConfig "intervalSecondsStatic" $Global:intervalSecondsStatic
        $Global:intervalSecondsSmart = Get-ConfigValue $newConfig "intervalSecondsSmart" $Global:intervalSecondsSmart
        $Global:intervalSecondsConfig = Get-ConfigValue $newConfig "intervalSecondsConfig" $Global:intervalSecondsConfig
        $Global:maxLogEntries = [int](Get-ConfigValue $newConfig "maxLogEntries" $Global:maxLogEntries)
        $Global:logTrimBatchSize = [int](Get-ConfigValue $newConfig "logTrimBatchSize" $Global:logTrimBatchSize)

        if ($Global:maxLogEntries -lt 1) {
            $Global:maxLogEntries = 500
        }
        if ($Global:logTrimBatchSize -lt 1) {
            $Global:logTrimBatchSize = 100
        }
        if ($Global:logTrimBatchSize -gt $Global:maxLogEntries) {
            $Global:logTrimBatchSize = $Global:maxLogEntries
        }
        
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
        return $true
    }
    catch {
        Write-Log "Config reload failed: $($_.Exception.GetType().Name)"
        return $false
    }
}

function Save-Config {
    param($Changes = @{})
    try {
        # Reload manual edits before applying an API update.
        if (-not (Load-Config)) { throw 'Current configuration is invalid.' }
        $fileVersion = (Get-Item -LiteralPath $ConfigPath -ErrorAction Stop).LastWriteTimeUtc
        $existing = Get-Content -LiteralPath $ConfigPath -Raw -ErrorAction Stop | ConvertFrom-Json -ErrorAction Stop
        # logFile - if in script folder, save relative path
        $logFileToSave = $Global:logFile
        $normalizedScriptDir = $ScriptDir.TrimEnd('\', '/')
        $normalizedlogFile = $Global:logFile.TrimEnd('\', '/')
        if ($normalizedlogFile.StartsWith($normalizedScriptDir + '\')) {
            $logFileToSave = $normalizedlogFile.Substring($normalizedScriptDir.Length + 1)
        }
        
        $configObject = @{
            port = $Global:port
            scheme = $Global:scheme
            allowInsecureHttp = $Global:allowInsecureHttp
            allowedIPs = @($Global:allowedIPs)  # Force array
            allowedSubnet = $Global:allowedSubnet
            authToken = $Global:authToken
            enableCORS = $Global:enableCORS
            allowedOrigin = $Global:allowedOrigin
            intervalSecondsDynamic = $Global:intervalSecondsDynamic
            intervalSecondsStatic = $Global:intervalSecondsStatic
            intervalSecondsConfig = $Global:intervalSecondsConfig
            intervalSecondsSmart = $Global:intervalSecondsSmart
            maxLogEntries = $Global:maxLogEntries
            logTrimBatchSize = $Global:logTrimBatchSize
            logFile = $logFileToSave
        }
        
        foreach ($property in $existing.PSObject.Properties) {
            $configObject[$property.Name] = $property.Value
        }
        foreach ($key in $Changes.Keys) {
            if (-not (Test-ConfigValue $key $Changes[$key])) { throw "Invalid configuration field: $key" }
            $configObject[$key] = $Changes[$key]
        }
        if ($configObject.logTrimBatchSize -gt $configObject.maxLogEntries) {
            $configObject.logTrimBatchSize = $configObject.maxLogEntries
        }
        $json = $configObject | ConvertTo-Json -Depth 3
        # Compress empty arrays
        $tempPath = "$ConfigPath.$([guid]::NewGuid().ToString('N')).tmp"
        try {
            $json | Out-File -LiteralPath $tempPath -Encoding UTF8 -ErrorAction Stop
            if ((Get-Item -LiteralPath $ConfigPath -ErrorAction Stop).LastWriteTimeUtc -ne $fileVersion) {
                throw 'Configuration changed during save. Please retry.'
            }
            [System.IO.File]::Replace($tempPath, $ConfigPath, [NullString]::Value)
        }
        finally {
            if (Test-Path -LiteralPath $tempPath) { Remove-Item -LiteralPath $tempPath -ErrorAction Stop }
        }
        
        # Update LastWriteTime
        $Global:ConfigLastWrite = $null
        if (-not (Load-Config)) { throw "Saved configuration could not be loaded." }
        Write-Log "Config saved successfully."
        return $true
    }
    catch {
        Write-Log "Config save failed: $_"
        return $false
    }
}
