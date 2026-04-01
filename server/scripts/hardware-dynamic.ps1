# =========================
# HW Dynamic Data Collection
# =========================
# This module collects real-time hardware metrics
# (CPU load, RAM usage, disk I/O, GPU utilization, network bandwidth)

function Update-HardwareData {
    $startTime = Get-Date
    $sectionTimes = @{}
    try {
        # Verify that StaticInfo exists
        if ($null -eq $Global:StaticInfo) {
            Write-Log "WARNING: StaticInfo not initialized, updating now"
            Update-StaticInfo
        }

        # CPU
        $sectionStart = Get-Date
        $cpuLoad = 0
        $cpuFreq = 0
        $cpuTemp = 0
        $cpuFanSpeed = 0
        try {
            # Use WMI Performance Counter class - fastest method, language-independent
            # Win32_PerfFormattedData_PerfOS_Processor provides real-time CPU usage
            # This is much faster than Win32_Processor regular queries
            $perfData = Get-CimInstance Win32_PerfFormattedData_PerfOS_Processor -Filter "Name='_Total'" -ErrorAction SilentlyContinue
            if ($perfData -and $null -ne $perfData.PercentProcessorTime) {
                $cpuLoad = [math]::Round($perfData.PercentProcessorTime, 1)
            }
            
            # Get CPU frequency from WMI only once every 10 updates (cache it)
            # Frequency doesn't change that often, no need to query it every 4 seconds
            if ($null -eq $Global:CachedCpuFreq -or $Global:CpuFreqUpdateCounter -ge 10) {
                $processor = Get-CimInstance Win32_Processor -Property CurrentClockSpeed -ErrorAction SilentlyContinue | Select-Object -First 1
                if ($processor -and $processor.CurrentClockSpeed) {
                    $Global:CachedCpuFreq = $processor.CurrentClockSpeed
                }
                $Global:CpuFreqUpdateCounter = 0
            } else {
                $Global:CpuFreqUpdateCounter++
            }
            $cpuFreq = if ($Global:CachedCpuFreq) { $Global:CachedCpuFreq } else { $Global:StaticInfo.cpu.clockSpeedMax / 1e6 }
            
            # NOTE: Win32_TemperatureProbe and Win32_Fan are disabled because they cause 1+ second delays
            # on most systems where they are not properly implemented. If you need temperature/fan data,
            # consider using external tools like LibreHardwareMonitor or OpenHardwareMonitor.
            # Leaving cpuTemp and cpuFanSpeed at 0
        }
        catch {
            Write-Log "ERROR reading CPU data: $_"
        }
        
        # Update dynamic CPU fields in StaticInfo structure
        $Global:StaticInfo.cpu.clockSpeedCurrent = $cpuFreq * 1e6  # Convert MHz to Hz
        $Global:StaticInfo.cpu.usedPercent = $cpuLoad
        $Global:StaticInfo.cpu.temperature = $cpuTemp
        $Global:StaticInfo.cpu.fanSpeed = $cpuFanSpeed
        
        $sectionTimes['CPU'] = ((Get-Date) - $sectionStart).TotalMilliseconds

        # RAM
        $sectionStart = Get-Date
        $os = Get-CimInstance Win32_OperatingSystem -Property FreePhysicalMemory -ErrorAction SilentlyContinue
        $ram = @{
            total = $Global:StaticInfo.ram.total * 1KB # Convert from KB to Bytes
            used = ($Global:StaticInfo.ram.total - $os.FreePhysicalMemory) * 1KB # Convert from KB to Bytes
            free = $os.FreePhysicalMemory * 1KB # Convert from KB to Bytes
            usedPercent = [math]::Round((($Global:StaticInfo.ram.total - $os.FreePhysicalMemory) / $Global:StaticInfo.ram.total) * 100, 2)
            modules = $Global:StaticInfo.ram.modules
        }
        $sectionTimes['RAM'] = ((Get-Date) - $sectionStart).TotalMilliseconds

        # Get disk I/O statistics
        $sectionStart = Get-Date
        $diskIO = @{}
        try {
            # Use Get-Counter (much faster than WMI CIM)
            $counterPaths = @(
                '\LogicalDisk(*)\Disk Read Bytes/sec',
                '\LogicalDisk(*)\Disk Write Bytes/sec',
                '\LogicalDisk(*)\% Disk Time'
            )
            $counters = Get-Counter -Counter $counterPaths -ErrorAction SilentlyContinue
            if ($counters) {
                foreach ($sample in $counters.CounterSamples) {
                    if ($sample.InstanceName -match '^([A-Z]):$') {
                        $letter = $matches[1]
                        if (-not $diskIO.ContainsKey($letter)) {
                            $diskIO[$letter] = @{ readBps = 0; writeBps = 0; busyPercent = 0 }
                        }
                        if ($sample.Path -like '*Read Bytes/sec*') {
                            $diskIO[$letter].readBps = $sample.CookedValue
                        } elseif ($sample.Path -like '*Write Bytes/sec*') {
                            $diskIO[$letter].writeBps = $sample.CookedValue
                        } elseif ($sample.Path -like '*% Disk Time*') {
                            $diskIO[$letter].busyPercent = [math]::Round($sample.CookedValue, 1)
                        }
                    }
                }
            }
        }
        catch {
            Write-Log "Error getting disk I/O: $_"
        }
        $sectionTimes['DiskIO'] = ((Get-Date) - $sectionStart).TotalMilliseconds

        # Get dynamic disk data (status only - S.M.A.R.T. is updated separately)
        # Cache disk status as it rarely changes - update only every 30 iterations (~2 mins)
        $sectionStart = Get-Date
        $diskDynamicData = @{}
        try {
            if ($null -eq $Global:CachedDiskStatus -or $Global:DiskStatusUpdateCounter -ge 30) {
                $Global:CachedDiskStatus = @{}
                # Get current status for each disk (lightweight query with specific properties)
                Get-CimInstance Win32_DiskDrive -Property DeviceID, Status -ErrorAction SilentlyContinue | ForEach-Object {
                    if ($_.DeviceID -match 'PHYSICALDRIVE(\d+)') {
                        $diskIdx = [int]$matches[1]
                        $Global:CachedDiskStatus[$_.DeviceID] = @{
                            status = if ($_.Status) { $_.Status } else { "Unknown" }
                            diskIndex = $diskIdx
                        }
                    }
                }
                $Global:DiskStatusUpdateCounter = 0
            } else {
                $Global:DiskStatusUpdateCounter++
            }
            $diskDynamicData = $Global:CachedDiskStatus
        }
        catch {
            Write-Log "Error getting disk status: $_"
        }
        $sectionTimes['DiskStatus'] = ((Get-Date) - $sectionStart).TotalMilliseconds
        
        # Mapping logical disks to physical (still needed for status updates)
        $sectionStart = Get-Date
        # This is now mostly cached in StaticInfo, but we keep minimal mapping for status lookup
        $sectionTimes['DiskMapping'] = ((Get-Date) - $sectionStart).TotalMilliseconds

        # Update dynamic disk data by modifying existing structures in StaticInfo
        $sectionStart = Get-Date
        
        # Get current disk space from PSDrive
        $psDriveData = @{}
        Get-PSDrive -PSProvider FileSystem | Where-Object { $null -ne $_.Free -and $_.Name -match '^[A-Z]$' } | ForEach-Object {
            $psDriveData[$_.Name] = @{
                used = $_.Used
                free = $_.Free
                total = $_.Used + $_.Free
            }
        }
        
        # Update each disk in StaticInfo with dynamic values
        foreach ($disk in $Global:StaticInfo.disks) {
            # Update disk space if available
            if ($psDriveData.ContainsKey($disk.name)) {
                $disk.used = $psDriveData[$disk.name].used
                $disk.free = $psDriveData[$disk.name].free
                $disk.total = $psDriveData[$disk.name].total
                $disk.usedPercent = [math]::Round(($disk.used / $disk.total) * 100, 2)
            }
            
            # Update I/O data
            if ($diskIO.ContainsKey($disk.name)) {
                $disk.readBps = $diskIO[$disk.name].readBps
                $disk.writeBps = $diskIO[$disk.name].writeBps
                $disk.busyPercent = $diskIO[$disk.name].busyPercent
            } else {
                $disk.readBps = 0
                $disk.writeBps = 0
                $disk.busyPercent = 0
            }
            
            # Update status from cached data
            if ($disk.ContainsKey('_physicalDiskID') -and $diskDynamicData.ContainsKey($disk._physicalDiskID)) {
                $disk.status = $diskDynamicData[$disk._physicalDiskID].status
            }
            
            # Update S.M.A.R.T. data from global cache
            if ($disk.ContainsKey('_diskIndex') -and $disk._diskIndex -ge 0 -and $Global:SmartData.ContainsKey($disk._diskIndex)) {
                $smart = $Global:SmartData[$disk._diskIndex]
                $disk.temperature = if ($smart.ContainsKey('temperature')) { $smart.temperature } else { 0 }
                $disk.predictFailure = if ($smart.ContainsKey('predictFailure')) { $smart.predictFailure } else { $false }
                $disk.healthStatus = if ($smart.ContainsKey('reason')) { $smart.reason } else { "Unknown" }
            }
        }
        
        $sectionTimes['Disks'] = ((Get-Date) - $sectionStart).TotalMilliseconds

        # GPU - get dynamic data
        $sectionStart = Get-Date
        $gpus = @()
        try {
            # Get nvidia-smi dynamic data
            $nvidiaDynamicData = @{}
            if ($Global:HasNvidiaSmi) {
                $gpuRaw = nvidia-smi --query-gpu=index,memory.used,utilization.gpu,temperature.gpu,power.draw,fan.speed,clocks.gr,clocks.mem --format=csv,noheader,nounits 2>$null
                
                if ($gpuRaw) {
                    $gpuLines = if ($gpuRaw -is [array]) { $gpuRaw } else { @($gpuRaw) }
                    
                    foreach ($line in $gpuLines) {
                        $parts = $line.Split(",")
                        $index = [int]$parts[0].Trim()
                        $nvidiaDynamicData[$index] = @{
                            memoryUsed = [int]$parts[1].Trim() * 1MB # Convert from MB to Bytes
                            usedPercent = [int]$parts[2].Trim()
                            temperature = [int]$parts[3].Trim()
                            powerDraw = [math]::Round([double]$parts[4].Trim(), 1) # Watts
                            fanSpeed = if ($parts[5].Trim() -match '^\d+$') { [int]$parts[5].Trim() } else { 0 } # Percent
                            clockSpeed = [int]$parts[6].Trim() # MHz
                            memoryClockSpeed = [int]$parts[7].Trim() # MHz
                        }
                    }
                }
            }

            # Get current status and display info for all GPUs
            $gpuStatus = @{}
            $gpuIndex = 0
            Get-CimInstance Win32_VideoController | ForEach-Object {
                $gpuStatus[$gpuIndex] = @{
                    status = $_.Status
                    currentRefreshRate = if ($_.CurrentRefreshRate) { $_.CurrentRefreshRate } else { 0 }
                    currentHorizontalResolution = if ($_.CurrentHorizontalResolution) { $_.CurrentHorizontalResolution } else { 0 }
                    currentVerticalResolution = if ($_.CurrentVerticalResolution) { $_.CurrentVerticalResolution } else { 0 }
                }
                $gpuIndex++
            }

            # Combine static info with dynamic data
            $gpuIndex = 0
            foreach ($staticGpu in $Global:StaticInfo.gpu) {
                $gpu = $staticGpu.Clone()
                
                # Add current status and display info
                if ($gpuStatus.ContainsKey($gpuIndex)) {
                    $gpu.status = $gpuStatus[$gpuIndex].status
                    $gpu.currentRefreshRate = $gpuStatus[$gpuIndex].currentRefreshRate
                    $gpu.currentHorizontalResolution = $gpuStatus[$gpuIndex].currentHorizontalResolution
                    $gpu.currentVerticalResolution = $gpuStatus[$gpuIndex].currentVerticalResolution
                } else {
                    $gpu.status = "Unknown"
                    $gpu.currentRefreshRate = 0
                    $gpu.currentHorizontalResolution = 0
                    $gpu.currentVerticalResolution = 0
                }
                
                # If it's NVIDIA card, add live data from nvidia-smi
                if ($staticGpu.isNvidia -and $staticGpu.nvidiaIndex -ge 0 -and $nvidiaDynamicData.ContainsKey($staticGpu.nvidiaIndex)) {
                    $nvidia = $nvidiaDynamicData[$staticGpu.nvidiaIndex]
                    $gpu.memoryUsed = $nvidia.memoryUsed
                    $gpu.memoryUsedPercent = [math]::Round(($nvidia.memoryUsed / $staticGpu.memoryTotal) * 100, 1)
                    $gpu.usedPercent = $nvidia.usedPercent
                    $gpu.temperature = $nvidia.temperature
                    $gpu.powerDraw = $nvidia.powerDraw
                    $gpu.fanSpeed = $nvidia.fanSpeed
                    $gpu.clockSpeed = $nvidia.clockSpeed * 1e6 # Convert MHz to Hz
                    $gpu.memoryClockSpeed = $nvidia.memoryClockSpeed * 1e6 # Convert MHz to Hz
                } else {
                    # For non-NVIDIA cards, we don't have dynamic data
                    $gpu.memoryUsed = 0
                    $gpu.memoryUsedPercent = 0
                    $gpu.usedPercent = 0
                    $gpu.temperature = 0
                    $gpu.powerDraw = 0
                    $gpu.fanSpeed = 0
                    $gpu.clockSpeed = 0
                    $gpu.memoryClockSpeed = 0
                }
                
                # Remove nvidiaIndex from output (only needed internally)
                $gpu.Remove('nvidiaIndex')
                
                $gpus += $gpu
                $gpuIndex++
            }
        }
        catch {
            Write-Log "Error getting GPU dynamic data: $_"
        }
        $sectionTimes['GPU'] = ((Get-Date) - $sectionStart).TotalMilliseconds

        # Network adapters - get performance counters only
        $sectionStart = Get-Date
        $networks = @()
        try {
            # Get network performance counters for bandwidth usage
            $netCounters = @{}
            try {
                # Use Get-Counter (much faster than WMI CIM)
                $counterPaths = @(
                    '\Network Interface(*)\Bytes Sent/sec',
                    '\Network Interface(*)\Bytes Received/sec'
                )
                $counters = Get-Counter -Counter $counterPaths -ErrorAction SilentlyContinue
                if ($counters) {
                    foreach ($sample in $counters.CounterSamples) {
                        $adapterName = $sample.InstanceName
                        if (-not $netCounters.ContainsKey($adapterName)) {
                            $netCounters[$adapterName] = @{ bytesSentPerSec = 0; bytesReceivedPerSec = 0 }
                        }
                        if ($sample.Path -like '*Bytes Sent/sec*') {
                            $netCounters[$adapterName].bytesSentPerSec = $sample.CookedValue
                        } elseif ($sample.Path -like '*Bytes Received/sec*') {
                            $netCounters[$adapterName].bytesReceivedPerSec = $sample.CookedValue
                        }
                    }
                }
            }
            catch {
                Write-Log "Error getting network counters: $_"
            }

            # Combine static info with dynamic performance data
            foreach ($staticNet in $Global:StaticInfo.network) {
                $network = $staticNet.Clone()
                
                # Add bandwidth usage data
                # Match by interface description as counter names can differ
                $matchingCounter = $null
                foreach ($counterName in $netCounters.Keys) {
                    if ($counterName -like "*$($staticNet.description)*" -or 
                        $counterName -eq $staticNet.name -or
                        $counterName -eq $staticNet.description) {
                        $matchingCounter = $counterName
                        break
                    }
                }
                
                if ($matchingCounter -and $netCounters.ContainsKey($matchingCounter)) {
                    $network.bytesSentPerSec = [math]::Round($netCounters[$matchingCounter].bytesSentPerSec, 0)
                    $network.bytesReceivedPerSec = [math]::Round($netCounters[$matchingCounter].bytesReceivedPerSec, 0)
                    $network.totalBytesPerSec = $network.bytesSentPerSec + $network.bytesReceivedPerSec
                    $network.usedPercent = if ($staticNet.linkSpeed -gt 0) { [math]::Round(($network.totalBytesPerSec * 8) / $staticNet.linkSpeed * 100, 2) } else { 0 } # Convert to bits per second
                } else {
                    $network.bytesSentPerSec = 0
                    $network.bytesReceivedPerSec = 0
                    $network.totalBytesPerSec = 0
                    $network.usedPercent = 0
                }
                
                # Remove interfaceIndex from output (only needed internally)
                $network.Remove('interfaceIndex')
                
                $networks += $network
            }
        }
        catch {
            Write-Log "Error getting network performance data: $_"
        }
        $sectionTimes['Network'] = ((Get-Date) - $sectionStart).TotalMilliseconds

        # Build dynamic-only cache for /status endpoint
        $sectionStart = Get-Date

        $diskDynamic = @()
        foreach ($disk in $Global:StaticInfo.disks) {
            $diskDynamic += @{
                name = $disk.name
                used = $disk.used
                free = $disk.free
                total = $disk.total
                usedPercent = $disk.usedPercent
                readBps = $disk.readBps
                writeBps = $disk.writeBps
                busyPercent = $disk.busyPercent
                temperature = $disk.temperature
                status = $disk.status
                predictFailure = $disk.predictFailure
                healthStatus = $disk.healthStatus
            }
        }

        $gpuDynamic = @()
        foreach ($gpu in $gpus) {
            $gpuDynamic += @{
                usedPercent = $gpu.usedPercent
                memoryUsed = $gpu.memoryUsed
                memoryUsedPercent = $gpu.memoryUsedPercent
                temperature = $gpu.temperature
                powerDraw = $gpu.powerDraw
                fanSpeed = $gpu.fanSpeed
                clockSpeed = $gpu.clockSpeed
                memoryClockSpeed = $gpu.memoryClockSpeed
                status = $gpu.status
                currentRefreshRate = $gpu.currentRefreshRate
                currentHorizontalResolution = $gpu.currentHorizontalResolution
                currentVerticalResolution = $gpu.currentVerticalResolution
            }
        }

        $networkDynamic = @()
        foreach ($network in $networks) {
            $networkDynamic += @{
                bytesSentPerSec = $network.bytesSentPerSec
                bytesReceivedPerSec = $network.bytesReceivedPerSec
                totalBytesPerSec = $network.totalBytesPerSec
                usedPercent = $network.usedPercent
            }
        }

        $Global:DynamicData = @{
            cpu = @{
                clockSpeedCurrent = $Global:StaticInfo.cpu.clockSpeedCurrent
                usedPercent = $Global:StaticInfo.cpu.usedPercent
                temperature = $Global:StaticInfo.cpu.temperature
                fanSpeed = $Global:StaticInfo.cpu.fanSpeed
            }
            ram = @{
                used = $ram.used
                free = $ram.free
                usedPercent = $ram.usedPercent
            }
            disk = $diskDynamic
            gpu = $gpuDynamic
            network = $networkDynamic
            timestampData = (Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
        }
        $sectionTimes['BuildDynamicCache'] = ((Get-Date) - $sectionStart).TotalMilliseconds

        # Build final cache
        $sectionStart = Get-Date
        $Global:CachedData = @{
            data = @{
                cpu = $Global:StaticInfo.cpu
                ram = $ram
                disk = $Global:StaticInfo.disks
                gpu = $gpus
                network = $networks
            }
            osCaption = $Global:StaticInfo.osCaption
            hostname = $Global:StaticInfo.hostname
            timestampData = (Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
        }
        $sectionTimes['BuildCache'] = ((Get-Date) - $sectionStart).TotalMilliseconds

        $Global:LastUpdate = Get-Date
        
        # Log slow updates with detailed timing
        $duration = ((Get-Date) - $startTime).TotalMilliseconds

        # Include existing timing diagnostics in dynamic payload (no extra HW queries)
        if ($null -ne $Global:DynamicData) {
            $Global:DynamicData.diagnostics = @{
                collectionDurationMs = $duration
                sectionTimesMs = $sectionTimes
            }
        }

        if ($duration -gt 1000) {
            $timingDetails = ($sectionTimes.GetEnumerator() | ForEach-Object { "$($_.Key)=$([math]::Round($_.Value,1))ms" }) -join ', '
            Write-Log "WARNING: Update-HardwareData took ${duration}ms [$timingDetails]"
        }
    }
    catch {
        Write-Log "ERROR in Update-HardwareData: $_"
    }
}
