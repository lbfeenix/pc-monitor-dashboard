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
    
    switch ($request.Url.AbsolutePath) {

        "/status" {
            $response.ContentType = "application/json"
            $json = $Global:CachedData | ConvertTo-Json -Depth 4
            $buffer = [System.Text.Encoding]::UTF8.GetBytes($json)
            $response.ContentLength64 = $buffer.Length
            $response.OutputStream.Write($buffer, 0, $buffer.Length)
            return $false
        }

        "/static" {
            $response.ContentType = "application/json"
            $json = $Global:StaticInfo | ConvertTo-Json -Depth 3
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
            $response.ContentType = "text/plain"
            $buffer = [System.Text.Encoding]::UTF8.GetBytes("Restarting")
            $response.ContentLength64 = $buffer.Length
            $response.OutputStream.Write($buffer, 0, $buffer.Length)
            $response.OutputStream.Close()
            Start-Process powershell -ArgumentList "-ExecutionPolicy Bypass -File `"$PSCommandPath`""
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
                    updateIntervalSeconds = $Global:updateIntervalSeconds
                    updateStaticIntervalSeconds = $Global:updateStaticIntervalSeconds
                    updateConfigIntervalSeconds = $Global:updateConfigIntervalSeconds
                    logFile = $Global:logFile
                }
                $json = $configData | ConvertTo-Json -Depth 3
                $buffer = [System.Text.Encoding]::UTF8.GetBytes($json)
                $response.ContentLength64 = $buffer.Length
                $response.OutputStream.Write($buffer, 0, $buffer.Length)
            }
            elseif ($request.HttpMethod -eq "POST") {
                # Accept new configuration
                try {
                    $reader = New-Object System.IO.StreamReader($request.InputStream)
                    $body = $reader.ReadToEnd()
                    $reader.Close()
                    
                    $newConfig = $body | ConvertFrom-Json
                    
                    # Apply changes to global variables (immediate effect)
                    if ($null -ne $newConfig.updateIntervalSeconds) {
                        $Global:updateIntervalSeconds = $newConfig.updateIntervalSeconds
                        Write-Log "updateIntervalSeconds changed to $($Global:updateIntervalSeconds) from $remoteIP"
                    }
                    if ($null -ne $newConfig.updateStaticIntervalSeconds) {
                        $Global:updateStaticIntervalSeconds = $newConfig.updateStaticIntervalSeconds
                        Write-Log "updateStaticIntervalSeconds changed to $($Global:updateStaticIntervalSeconds) from $remoteIP"
                    }
                    if ($null -ne $newConfig.updateConfigIntervalSeconds) {
                        $Global:updateConfigIntervalSeconds = $newConfig.updateConfigIntervalSeconds
                        Write-Log "updateConfigIntervalSeconds changed to $($Global:updateConfigIntervalSeconds) from $remoteIP"
                    }
                    if ($null -ne $newConfig.enableCORS) {
                        $Global:enableCORS = $newConfig.enableCORS
                        Write-Log "enableCORS changed to $($Global:enableCORS) from $remoteIP"
                    }
                    if ($null -ne $newConfig.allowedOrigin) {
                        $Global:allowedOrigin = $newConfig.allowedOrigin
                        Write-Log "allowedOrigin changed to $($Global:allowedOrigin) from $remoteIP"
                    }
                    if ($null -ne $newConfig.allowedSubnet) {
                        $Global:allowedSubnet = $newConfig.allowedSubnet
                        Write-Log "allowedSubnet changed to $($Global:allowedSubnet) from $remoteIP"
                    }
                    if ($null -ne $newConfig.allowedIPs) {
                        $Global:allowedIPs = $newConfig.allowedIPs
                        Write-Log "allowedIPs changed from $remoteIP"
                    }
                    
                    # Save to file (persistence)
                    $saved = Save-Config
                    
                    $response.ContentType = "application/json"
                    if ($saved) {
                        $result = @{ success = $true; message = "Config updated successfully" }
                    } else {
                        $result = @{ success = $false; message = "Config updated in memory but file save failed" }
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
                    $result = @{ success = $false; message = "Invalid JSON: $_" }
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
