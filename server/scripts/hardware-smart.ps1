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
            # Create mapping between SMART InstanceName and Physical Drive Index
            $instanceToIndex = @{}
            Get-CimInstance Win32_DiskDrive -ErrorAction SilentlyContinue | ForEach-Object {
                $index = $_.Index
                $pnpId = $_.PNPDeviceID
                # Extract the base part of PNPDeviceID (before the last backslash)
                # e.g., "SCSI\DISK&VEN_ST8000VX&PROD_0022-2EJ112\4&632E028&0&000400" -> "SCSI\DISK&VEN_ST8000VX&PROD_0022-2EJ112"
                if ($pnpId -match '^([^\\]+\\[^\\]+)\\') {
                    $baseId = $matches[1].ToLower()
                    $instanceToIndex[$baseId] = $index
                }
            }
            
            # Try to get S.M.A.R.T. data from WMI
            $smartInfo = Get-CimInstance -Namespace root\wmi -ClassName MSStorageDriver_FailurePredictStatus -ErrorAction SilentlyContinue
            $smartThresholds = Get-CimInstance -Namespace root\wmi -ClassName MSStorageDriver_FailurePredictData -ErrorAction SilentlyContinue
            
            if ($smartInfo) {
                foreach ($smart in $smartInfo) {
                    # Extract disk index by matching InstanceName with PNPDeviceID
                    $diskIdx = -1
                    $instanceName = $smart.InstanceName.ToLower()
                    
                    foreach ($baseId in $instanceToIndex.Keys) {
                        if ($instanceName.StartsWith($baseId)) {
                            $diskIdx = [int]$instanceToIndex[$baseId]
                            break
                        }
                    }
                    
                    if ($diskIdx -ge 0) {
                        if (-not $smartData.ContainsKey($diskIdx)) {
                            $smartData[$diskIdx] = @{}
                        }
                        $smartData[$diskIdx].predictFailure = $smart.PredictFailure
                        $smartData[$diskIdx].reason = if ($smart.Reason) { $smart.Reason } else { "OK" }
                    }
                }
            }
            
            # Try to get temperature and health indicators from S.M.A.R.T. attributes
            if ($smartThresholds) {
                foreach ($smart in $smartThresholds) {
                    # Extract disk index by matching InstanceName with PNPDeviceID
                    $diskIdx = -1
                    $instanceName = $smart.InstanceName.ToLower()
                    
                    foreach ($baseId in $instanceToIndex.Keys) {
                        if ($instanceName.StartsWith($baseId)) {
                            $diskIdx = [int]$instanceToIndex[$baseId]
                            break
                        }
                    }
                    
                    if ($diskIdx -ge 0) {
                        if (-not $smartData.ContainsKey($diskIdx)) {
                            $smartData[$diskIdx] = @{}
                        }
                        
                        # Parse VendorSpecific data to extract temperature and health indicators
                        if ($smart.VendorSpecific -and $smart.VendorSpecific.Count -gt 0) {
                            # SMART data structure: each attribute is 12 bytes
                            # Offset 0: Attribute ID
                            # Offset 3: Current Value
                            # Offset 4: Worst Value  
                            # Offset 5: Raw value (first byte, most relevant for counters)
                            
                            # Critical attributes for health status
                            $reallocatedSectors = 0      # ID 5
                            $currentPendingSectors = 0   # ID 197
                            $offlineUncorrectable = 0    # ID 198
                            $reportedUncorrectable = 0   # ID 187
                            $commandTimeout = 0          # ID 188
                            $powerOnHours = 0            # ID 9
                            $powerCycleCount = 0         # ID 12
                            
                            for ($i = 2; $i -lt $smart.VendorSpecific.Count - 12; $i += 12) {
                                $attrId = $smart.VendorSpecific[$i]
                                $current = $smart.VendorSpecific[$i + 3]
                                $worst = $smart.VendorSpecific[$i + 4]
                                $raw = $smart.VendorSpecific[$i + 5]
                                
                                switch ($attrId) {
                                    # Temperature attributes
                                    194 {  # Temperature Celsius
                                        if ($raw -gt 0 -and $raw -lt 120) {
                                            $smartData[$diskIdx].temperature = $raw
                                        }
                                    }
                                    190 {  # Airflow Temperature (fallback if 194 not found)
                                        if ($raw -gt 0 -and $raw -lt 120 -and -not $smartData[$diskIdx].ContainsKey('temperature')) {
                                            $smartData[$diskIdx].temperature = $raw
                                        }
                                    }
                                    
                                    # Critical health attributes
                                    5   { $reallocatedSectors = $raw }      # Reallocated Sectors
                                    197 { $currentPendingSectors = $raw }   # Current Pending Sectors
                                    198 { $offlineUncorrectable = $raw }    # Offline Uncorrectable
                                    187 { $reportedUncorrectable = $raw }   # Reported Uncorrectable Errors
                                    188 { $commandTimeout = $raw }          # Command Timeout
                                    9   { $powerOnHours = $raw }            # Power-On Hours
                                    12  { $powerCycleCount = $raw }         # Power Cycle Count
                                }
                            }
                            
                            # Determine health status based on critical attributes
                            $healthIssues = @()
                            if ($reallocatedSectors -gt 0) {
                                $healthIssues += "Reallocated: $reallocatedSectors"
                            }
                            if ($currentPendingSectors -gt 0) {
                                $healthIssues += "Pending: $currentPendingSectors"
                            }
                            if ($offlineUncorrectable -gt 0) {
                                $healthIssues += "Uncorrectable: $offlineUncorrectable"
                            }
                            if ($reportedUncorrectable -gt 0) {
                                $healthIssues += "Errors: $reportedUncorrectable"
                            }
                            if ($commandTimeout -gt 5) {
                                $healthIssues += "Timeouts: $commandTimeout"
                            }
                            
                            # Update health status with more informative message
                            if ($healthIssues.Count -gt 0) {
                                $smartData[$diskIdx].reason = "Warning: " + ($healthIssues -join ", ")
                            } elseif ($smartData[$diskIdx].predictFailure) {
                                $smartData[$diskIdx].reason = "Failure predicted"
                            } else {
                                $smartData[$diskIdx].reason = "Healthy"
                            }
                            
                            # Store additional metrics for potential future use
                            $smartData[$diskIdx].powerOnHours = $powerOnHours
                            $smartData[$diskIdx].powerCycleCount = $powerCycleCount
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
