# =========================
# HTTP Endpoint Handlers
# =========================

function Handle-Endpoint {
    param(
        [Parameter(Mandatory=$true)]
        $request,
        
        [Parameter(Mandatory=$true)]
        $response,
        
        [Parameter(Mandatory=$true)]
        [string]$remoteIP
    )
    
    $path = $request.Url.AbsolutePath
    $allowedMethods = switch ($path) {
        { $_ -in '/status', '/static', '/health' } { @('GET') }
        { $_ -in '/restart', '/shutdown' } { @('POST') }
        '/config' { @('GET', 'POST') }
    }
    if ($allowedMethods -and $request.HttpMethod -notin $allowedMethods) {
        $response.StatusCode = 405
        $response.Headers.Add('Allow', ($allowedMethods -join ', '))
        return $false
    }

    switch ($request.Url.AbsolutePath) {

        "/status" {
            $response.ContentType = "application/json"
            $statusData = @{}
            if ($null -ne $Global:DynamicData) {
                $statusData = @{} + $Global:DynamicData
            }
            $statusData.timestampServer = (Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
            $json = $statusData | ConvertTo-Json -Depth 4
            $buffer = [System.Text.Encoding]::UTF8.GetBytes($json)
            $response.ContentLength64 = $buffer.Length
            $response.OutputStream.Write($buffer, 0, $buffer.Length)
            return $false
        }

        "/static" {
            $response.ContentType = "application/json"
            $json = $Global:StaticInfo | ConvertTo-Json -Depth 6
            $buffer = [System.Text.Encoding]::UTF8.GetBytes($json)
            $response.ContentLength64 = $buffer.Length
            $response.OutputStream.Write($buffer, 0, $buffer.Length)
            return $false
        }

        "/health" {
            $response.ContentType = "text/plain"
            $buffer = [System.Text.Encoding]::UTF8.GetBytes("OK")
            $response.ContentLength64 = $buffer.Length
            $response.OutputStream.Write($buffer, 0, $buffer.Length)
            return $false
        }

        "/shutdown" {
            Write-Log "Shutdown requested from $remoteIP"
            $response.ContentType = "text/plain"
            $buffer = [System.Text.Encoding]::UTF8.GetBytes("Shutting down")
            $response.ContentLength64 = $buffer.Length
            $response.OutputStream.Write($buffer, 0, $buffer.Length)
            return $true  # signals termination
        }

        "/restart" {
            Write-Log "Restart requested from $remoteIP"
            $response.StatusCode = 202
            $response.ContentType = "text/plain"
            $buffer = [System.Text.Encoding]::UTF8.GetBytes("Restarting")
            $response.ContentLength64 = $buffer.Length
            $response.OutputStream.Write($buffer, 0, $buffer.Length)
            $Global:RestartRequested = $true
            return $true  # signals termination
        }

        "/config" {
            if ($request.HttpMethod -eq "GET") {
                # Return current configuration
                $response.ContentType = "application/json"
                $configData = @{
                    port = $Global:port
                    allowedIPs = $Global:allowedIPs
                    allowedSubnet = $Global:allowedSubnet
                    enableCORS = $Global:enableCORS
                    allowedOrigin = $Global:allowedOrigin
                    intervalSecondsDynamic = $Global:intervalSecondsDynamic
                    intervalSecondsStatic = $Global:intervalSecondsStatic
                    intervalSecondsConfig = $Global:intervalSecondsConfig
                    maxLogEntries = $Global:maxLogEntries
                    logTrimBatchSize = $Global:logTrimBatchSize
                    logFile = $Global:logFile
                }
                $json = $configData | ConvertTo-Json -Depth 6
                $buffer = [System.Text.Encoding]::UTF8.GetBytes($json)
                $response.ContentLength64 = $buffer.Length
                $response.OutputStream.Write($buffer, 0, $buffer.Length)
            }
            elseif ($request.HttpMethod -eq "POST") {
                # Accept new configuration
                try {
                    if ($request.ContentLength64 -lt 0 -or $request.ContentLength64 -gt 16384) { throw "Invalid request size." }
                    $reader = New-Object System.IO.StreamReader($request.InputStream)
                    $body = $reader.ReadToEnd()
                    $reader.Close()
                    
                    $newConfig = $body | ConvertFrom-Json
                    
                    $editable = @('intervalSecondsDynamic', 'intervalSecondsStatic', 'intervalSecondsConfig', 'maxLogEntries', 'logTrimBatchSize', 'enableCORS', 'allowedOrigin', 'allowedSubnet', 'allowedIPs')
                    $changes = @{}
                    if ($newConfig -isnot [pscustomobject]) { throw 'Expected a JSON object.' }
                    foreach ($property in $newConfig.PSObject.Properties) {
                        if ($property.Name -notin $editable -or -not (Test-ConfigValue $property.Name $property.Value)) {
                            throw "Invalid configuration field: $($property.Name)"
                        }
                        $changes[$property.Name] = $property.Value
                    }
                    $saved = Save-Config -Changes $changes
                    $response.ContentType = "application/json"
                    if ($saved) {
                        $result = @{ success = $true; message = "Config updated successfully" }
                    } else {
                        $response.StatusCode = 500
                        $result = @{ success = $false; message = "Config save failed" }
                    }
                    $json = $result | ConvertTo-Json
                    $buffer = [System.Text.Encoding]::UTF8.GetBytes($json)
                    $response.ContentLength64 = $buffer.Length
                    $response.OutputStream.Write($buffer, 0, $buffer.Length)
                }
                catch {
                    Write-Log "Config update failed: $_"
                    $response.StatusCode = 400
                    $response.ContentType = "application/json"
                    $result = @{ success = $false; message = "Invalid configuration" }
                    $json = $result | ConvertTo-Json
                    $buffer = [System.Text.Encoding]::UTF8.GetBytes($json)
                    $response.ContentLength64 = $buffer.Length
                    $response.OutputStream.Write($buffer, 0, $buffer.Length)
                }
            }
            else {
                $response.StatusCode = 405
                $response.ContentType = "text/plain"
                $buffer = [System.Text.Encoding]::UTF8.GetBytes("Method Not Allowed")
                $response.ContentLength64 = $buffer.Length
                $response.OutputStream.Write($buffer, 0, $buffer.Length)
            }
            return $false
        }

        default {
            $response.StatusCode = 404
            $response.ContentType = "text/plain"
            $buffer = [System.Text.Encoding]::UTF8.GetBytes("Not Found")
            $response.ContentLength64 = $buffer.Length
            $response.OutputStream.Write($buffer, 0, $buffer.Length)
            return $false
        }
    }
}
