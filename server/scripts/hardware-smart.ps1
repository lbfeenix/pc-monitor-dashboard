# =========================
# HW S.M.A.R.T. Data Collection
# =========================
# This module collects S.M.A.R.T. data for disk health monitoring
# (temperature, failure prediction, health status)

function Update-SmartData {
    $startTime = Get-Date
    try {
        # Get S.M.A.R.T. data for disk health and temperature
        $smartData = @{}
        try {
            # Try to get S.M.A.R.T. data from WMI
            $smartInfo = Get-CimInstance -Namespace root\wmi -ClassName MSStorageDriver_FailurePredictStatus -ErrorAction SilentlyContinue
            $smartThresholds = Get-CimInstance -Namespace root\wmi -ClassName MSStorageDriver_FailurePredictData -ErrorAction SilentlyContinue
            
            if ($smartInfo) {
                foreach ($smart in $smartInfo) {
                    # Extract disk index from InstanceName
                    if ($smart.InstanceName -match 'PhysicalDrive(\d+)') {
                        $diskIdx = [int]$matches[1]
                        if (-not $smartData.ContainsKey($diskIdx)) {
                            $smartData[$diskIdx] = @{}
                        }
                        $smartData[$diskIdx].predictFailure = $smart.PredictFailure
                        $smartData[$diskIdx].reason = if ($smart.Reason) { $smart.Reason } else { "OK" }
                    }
                }
            }
            
            # Try to get temperature from S.M.A.R.T. attributes
            if ($smartThresholds) {
                foreach ($smart in $smartThresholds) {
                    if ($smart.InstanceName -match 'PhysicalDrive(\d+)') {
                        $diskIdx = [int]$matches[1]
                        if (-not $smartData.ContainsKey($diskIdx)) {
                            $smartData[$diskIdx] = @{}
                        }
                        
                        # Parse VendorSpecific data to extract temperature (attribute 194 or 0xC2)
                        if ($smart.VendorSpecific -and $smart.VendorSpecific.Count -gt 0) {
                            # SMART data structure: each attribute is 12 bytes
                            # Offset 0: Attribute ID
                            # Offset 5: Raw value (6 bytes, little-endian)
                            for ($i = 2; $i -lt $smart.VendorSpecific.Count - 12; $i += 12) {
                                $attrId = $smart.VendorSpecific[$i]
                                
                                # Attribute 194 (0xC2) is temperature in most drives
                                if ($attrId -eq 194 -or $attrId -eq 0xC2) {
                                    $temp = $smart.VendorSpecific[$i + 5]
                                    if ($temp -gt 0 -and $temp -lt 120) {  # Sanity check
                                        $smartData[$diskIdx].temperature = $temp
                                    }
                                }
                                # Attribute 190 (0xBE) is also temperature on some drives
                                elseif (($attrId -eq 190 -or $attrId -eq 0xBE) -and -not $smartData[$diskIdx].ContainsKey('temperature')) {
                                    $temp = $smart.VendorSpecific[$i + 5]
                                    if ($temp -gt 0 -and $temp -lt 120) {
                                        $smartData[$diskIdx].temperature = $temp
                                    }
                                }
                            }
                        }
                    }
                }
            }
            
            $Global:SmartData = $smartData
        }
        catch {
            Write-Log "Error getting S.M.A.R.T. data: $_"
        }
        
        $Global:LastSmartUpdate = Get-Date
        
        # Log slow updates
        $duration = ((Get-Date) - $startTime).TotalMilliseconds
        if ($duration -gt 500) {
            Write-Log "WARNING: Update-SmartData took ${duration}ms"
        }
    }
    catch {
        Write-Log "ERROR in Update-SmartData: $_"
    }
}
