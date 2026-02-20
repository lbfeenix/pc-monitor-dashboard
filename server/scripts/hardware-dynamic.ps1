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
            # Get CPU load and frequency from WMI (works on all localized Windows versions)
            $processor = Get-CimInstance Win32_Processor -Property CurrentClockSpeed, LoadPercentage -ErrorAction SilentlyContinue | Select-Object -First 1
            if ($processor) {
                $cpuFreq = $processor.CurrentClockSpeed
                $cpuLoad = if ($processor.LoadPercentage) { [double]$processor.LoadPercentage } else { 0 }
            }
            
            # Try to get CPU temperature from WMI (may not work on most systems)
            $tempProbe = Get-CimInstance Win32_TemperatureProbe -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq "OK" } | Select-Object -First 1
            if ($tempProbe -and $tempProbe.CurrentReading) {
                # CurrentReading is in tenths of degrees Kelvin, convert to Celsius
                $cpuTemp = [math]::Round(($tempProbe.CurrentReading / 10) - 273.15, 1)
            }
            
            # Try to get CPU fan speed from WMI (may not work on most systems)
            $fan = Get-CimInstance Win32_Fan -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq "OK" } | Select-Object -First 1
            if ($fan -and $fan.DesiredSpeed) {
                # DesiredSpeed is in RPM, but we want percentage if possible
                # Most systems don't provide this, so it will likely stay 0
                $cpuFanSpeed = $fan.DesiredSpeed
            }
        }
        catch {
            Write-Log "ERROR reading CPU data: $_"
        }
        
        $cpu = @{
            name = $Global:StaticInfo.cpu.name
            manufacturer = $Global:StaticInfo.cpu.manufacturer
            processorId = $Global:StaticInfo.cpu.processorId
            socketDesignation = $Global:StaticInfo.cpu.socketDesignation
            architecture = $Global:StaticInfo.cpu.architecture
            numberOfCores = $Global:StaticInfo.cpu.numberOfCores
            numberOfLogicalProcessors = $Global:StaticInfo.cpu.numberOfLogicalProcessors
            l2CacheSize = $Global:StaticInfo.cpu.l2CacheSize
            l3CacheSize = $Global:StaticInfo.cpu.l3CacheSize
            virtualizationEnabled = $Global:StaticInfo.cpu.virtualizationEnabled
            stepping = $Global:StaticInfo.cpu.stepping
            revision = $Global:StaticInfo.cpu.revision
            clockSpeedMax = $Global:StaticInfo.cpu.maxClockSpeed * 1e6 # Convert MHz to Hz
            clockSpeedCurrent = $cpuFreq * 1e6 # Convert MHz to Hz
            usedPercent = $cpuLoad
            temperature = $cpuTemp
            fanSpeed = $cpuFanSpeed
        }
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
            # Use WMI performance class (language-independent)
            Get-CimInstance Win32_PerfFormattedData_PerfDisk_LogicalDisk -ErrorAction SilentlyContinue | ForEach-Object {
                if ($_.Name -match '^([A-Z]):$') {
                    $letter = $matches[1]
                    $diskIO[$letter] = @{
                        readBps = $_.DiskReadBytesPersec
                        writeBps = $_.DiskWriteBytesPersec
                        busyPercent = [math]::Round($_.PercentDiskTime, 1)
                    }
                }
            }
        }
        catch {
            Write-Log "Error getting disk I/O: $_"
        }
        $sectionTimes['DiskIO'] = ((Get-Date) - $sectionStart).TotalMilliseconds

        # Get dynamic disk data (status only - S.M.A.R.T. is updated separately)
        $sectionStart = Get-Date
        $diskDynamicData = @{}
        try {
            # Get current status for each disk (lightweight query with specific properties)
            Get-CimInstance Win32_DiskDrive -Property DeviceID, Status -ErrorAction SilentlyContinue | ForEach-Object {
                if ($_.DeviceID -match 'PHYSICALDRIVE(\d+)') {
                    $diskIdx = [int]$matches[1]
                    $diskDynamicData[$_.DeviceID] = @{
                        status = if ($_.Status) { $_.Status } else { "Unknown" }
                        diskIndex = $diskIdx
                    }
                }
            }
        }
        catch {
            Write-Log "Error getting disk status: $_"
        }
        $sectionTimes['DiskStatus'] = ((Get-Date) - $sectionStart).TotalMilliseconds
        
        # Mapping logical disks to physical
        $sectionStart = Get-Date
        $logicalToPhysical = @{}
        try {
            Get-CimInstance Win32_LogicalDiskToPartition | ForEach-Object {
                $partitionID = $_.Antecedent.DeviceID
                $logicalID = $_.Dependent.DeviceID
                
                # Extract disk letter (from "C:" take "C")
                if ($logicalID -match '^([A-Z]):$') {
                    $driveLetter = $matches[1]
                    
                    # Extract disk number from partition (from "Disk #0, Partition #2" take "0")
                    if ($partitionID -match 'Disk #(\d+)') {
                        $diskNumber = $matches[1]
                        $physicalDiskID = "\\.\PHYSICALDRIVE$diskNumber"
                        $logicalToPhysical[$driveLetter] = $physicalDiskID
                    }
                }
            }
        }
        catch {
            Write-Log "Error mapping logical to physical disks: $_"
        }
        $sectionTimes['DiskMapping'] = ((Get-Date) - $sectionStart).TotalMilliseconds

        # Add disks with I/O statistics and physical information
        $sectionStart = Get-Date
        $disks = @()
        Get-PSDrive -PSProvider FileSystem | Where-Object {$null -ne $_.Free} | ForEach-Object {
            $disk = @{
                name = $_.Name
                description = $_.Description
                total = ($_.Used + $_.Free)
                used = $_.Used
                free = $_.Free
                usedPercent = [math]::Round(($_.Used / ($_.Used + $_.Free)) * 100, 2)
            }
            
            # Add I/O data if exists
            if ($diskIO.ContainsKey($_.Name)) {
                $disk.readBps = $diskIO[$_.Name].readBps
                $disk.writeBps = $diskIO[$_.Name].writeBps
                $disk.busyPercent = $diskIO[$_.Name].busyPercent
            } else {
                $disk.readBps = 0
                $disk.writeBps = 0
                $disk.busyPercent = 0
            }
            
            # Add physical information about disk
            if ($logicalToPhysical.ContainsKey($_.Name) -and $Global:StaticInfo.disk.ContainsKey($logicalToPhysical[$_.Name])) {
                $physInfo = $Global:StaticInfo.disk[$logicalToPhysical[$_.Name]]
                $disk.model = $physInfo.model
                $disk.mediaType = $physInfo.mediaType
                $disk.interfaceType = $physInfo.interfaceType
                $disk.physicalSize = $physInfo.size
                $disk.serialNumber = $physInfo.serialNumber
                $disk.firmwareRevision = $physInfo.firmwareRevision
                $disk.partitions = $physInfo.partitions
                $disk.capabilityDescriptions = $physInfo.capabilityDescriptions
                
                # Add current status from dynamic data
                if ($diskDynamicData.ContainsKey($logicalToPhysical[$_.Name])) {
                    $disk.status = $diskDynamicData[$logicalToPhysical[$_.Name]].status
                    $diskIdx = $diskDynamicData[$logicalToPhysical[$_.Name]].diskIndex
                } else {
                    $disk.status = "Unknown"
                    $diskIdx = if ($physInfo.ContainsKey('diskIndex')) { $physInfo.diskIndex } else { -1 }
                }
                
                # Add S.M.A.R.T. data from global cache
                if ($diskIdx -ge 0 -and $Global:SmartData.ContainsKey($diskIdx)) {
                    $smart = $Global:SmartData[$diskIdx]
                    $disk.temperature = if ($smart.ContainsKey('temperature')) { $smart.temperature } else { 0 }
                    $disk.predictFailure = if ($smart.ContainsKey('predictFailure')) { $smart.predictFailure } else { $false }
                    $disk.healthStatus = if ($smart.ContainsKey('reason')) { $smart.reason } else { "Unknown" }
                } else {
                    $disk.temperature = 0
                    $disk.predictFailure = $false
                    $disk.healthStatus = "Unknown"
                }
            } else {
                $disk.model = "Unknown"
                $disk.mediaType = "Unknown"
                $disk.interfaceType = "Unknown"
                $disk.physicalSize = 0
                $disk.serialNumber = "Unknown"
                $disk.firmwareRevision = "Unknown"
                $disk.partitions = 0
                $disk.status = "Unknown"
                $disk.capabilityDescriptions = "Unknown"
                $disk.temperature = 0
                $disk.predictFailure = $false
                $disk.healthStatus = "Unknown"
            }
            
            $disks += $disk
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
                # Use WMI performance class (language-independent)
                Get-CimInstance Win32_PerfFormattedData_Tcpip_NetworkInterface -ErrorAction SilentlyContinue | ForEach-Object {
                    $adapterName = $_.Name
                    $netCounters[$adapterName] = @{
                        bytesSentPerSec = $_.BytesSentPersec
                        bytesReceivedPerSec = $_.BytesReceivedPersec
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

        # Build final cache
        $sectionStart = Get-Date
        $Global:CachedData = @{
            data = @{
                cpu = $cpu
                ram = $ram
                disk = $disks
                gpu = $gpus
                network = $networks
            }
            osCaption = $Global:StaticInfo.osCaption
            hostname = $Global:StaticInfo.hostname
            timestamp = (Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
        }
        $sectionTimes['BuildCache'] = ((Get-Date) - $sectionStart).TotalMilliseconds

        $Global:LastUpdate = Get-Date
        
        # Log slow updates with detailed timing
        $duration = ((Get-Date) - $startTime).TotalMilliseconds
        if ($duration -gt 500) {
            $timingDetails = ($sectionTimes.GetEnumerator() | ForEach-Object { "$($_.Key)=$([math]::Round($_.Value,1))ms" }) -join ', '
            Write-Log "WARNING: Update-HardwareData took ${duration}ms [$timingDetails]"
        }
    }
    catch {
        Write-Log "ERROR in Update-HardwareData: $_"
    }
}
