# =========================
# HW Data Collection
# =========================

function Update-StaticInfo {
    try {
        $processor = Get-CimInstance Win32_Processor | Select-Object -First 1
        $cpu = @{
            name = $processor.Name
            coresAndThreads = "$($processor.NumberOfCores)C/$($processor.NumberOfLogicalProcessors)T"
            maxClockSpeed = $processor.MaxClockSpeed
        }

        $os = Get-CimInstance Win32_OperatingSystem
        $ram = @{
            total = $os.TotalVisibleMemorySize
        }
        
        $Global:StaticInfo = @{
            cpu = $cpu
            ram = $ram
            osCaption = $os.Caption
            hostname = $env:COMPUTERNAME
        }
        
        $Global:LastStaticUpdate = Get-Date
    }
    catch {
        Write-Log "ERROR in Update-StaticInfo: $_"
    }
}

function Update-HardwareData {
    $startTime = Get-Date
    try {
        # Verify that StaticInfo exists
        if ($null -eq $Global:StaticInfo) {
            Write-Log "WARNING: StaticInfo not initialized, updating now"
            Update-StaticInfo
        }

        $cpuLoad = 0
        $cpuFreq = 0
        try {
            $processor = Get-CimInstance Win32_Processor | Select-Object -First 1
            $cpuLoad = [math]::Round($processor.LoadPercentage, 2)
            $cpuFreq = $processor.CurrentClockSpeed
        }
        catch {
            Write-Log "ERROR reading CPU data: $_"
        }
        
        $cpu = @{
            name = $Global:StaticInfo.cpu.name
            coresAndThreads = $Global:StaticInfo.cpu.coresAndThreads
            maxClockSpeed = $Global:StaticInfo.cpu.maxClockSpeed
            currentClockSpeed = $cpuFreq
            usedPercent = $cpuLoad
        }

        $os = Get-CimInstance Win32_OperatingSystem
        $ram = @{
            total = [math]::Round($Global:StaticInfo.ram.total / 1MB, 2)
            used = [math]::Round(($Global:StaticInfo.ram.total - $os.FreePhysicalMemory) / 1MB, 2)
            free = [math]::Round($os.FreePhysicalMemory / 1MB, 2)
            usedPercent = [math]::Round((($Global:StaticInfo.ram.total - $os.FreePhysicalMemory) / $Global:StaticInfo.ram.total) * 100, 2)
        }

        # Get disk I/O statistics
        $diskIO = @{}
        try {
            $counters = Get-Counter @(
                '\PhysicalDisk(*)\Disk Read Bytes/sec',
                '\PhysicalDisk(*)\Disk Write Bytes/sec',
                '\PhysicalDisk(*)\% Disk Time'
            ) -ErrorAction SilentlyContinue
            
            foreach ($sample in $counters.CounterSamples) {
                $diskName = $sample.InstanceName
                if ($diskName -eq "_Total") { continue }
                
                # Extract disk letter (from "0 C:" take "C")
                $letter = if ($diskName -match '\s([A-Z]):') { $matches[1] } else { $null }
                
                if ($letter -and -not $diskIO.ContainsKey($letter)) {
                    $diskIO[$letter] = @{
                        readMBps = 0
                        writeMBps = 0
                        busyPercent = 0
                    }
                }
                
                if ($letter) {
                    if ($sample.Path -like "*Read Bytes*") {
                        $diskIO[$letter].readMBps = [math]::Round($sample.CookedValue / 1MB, 2)
                    }
                    elseif ($sample.Path -like "*Write Bytes*") {
                        $diskIO[$letter].writeMBps = [math]::Round($sample.CookedValue / 1MB, 2)
                    }
                    elseif ($sample.Path -like "*% Disk Time*") {
                        $diskIO[$letter].busyPercent = [math]::Round($sample.CookedValue, 1)
                    }
                }
            }
        }
        catch {
            Write-Log "Error getting disk I/O: $_"
        }

        # Get information about physical disks
        $physicalDisks = @{}
        try {
            Get-CimInstance Win32_DiskDrive | ForEach-Object {
                $physicalDisks[$_.DeviceID] = @{
                    model = $_.Model
                    mediaType = $_.MediaType
                    interfaceType = $_.InterfaceType
                    sizeGB = [math]::Round($_.Size / 1GB, 2)
                }
            }
        }
        catch {
            Write-Log "Error getting physical disk info: $_"
        }

        # Mapping logical disks to physical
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

        # Add disks with I/O statistics and physical information
        $disks = @()
        Get-PSDrive -PSProvider FileSystem | Where-Object {$_.Free -ne $null} | ForEach-Object {
            $disk = @{
                name = $_.Name
                description = $_.Description
                total = [math]::Round(($_.Used + $_.Free) / 1GB, 2)
                used = [math]::Round($_.Used / 1GB, 2)
                free = [math]::Round($_.Free / 1GB, 2)
                usedPercent = [math]::Round(($_.Used / ($_.Used + $_.Free)) * 100, 2)
            }
            
            # Add I/O data if exists
            if ($diskIO.ContainsKey($_.Name)) {
                $disk.readMBps = $diskIO[$_.Name].readMBps
                $disk.writeMBps = $diskIO[$_.Name].writeMBps
                $disk.busyPercent = $diskIO[$_.Name].busyPercent
            } else {
                $disk.readMBps = 0
                $disk.writeMBps = 0
                $disk.busyPercent = 0
            }
            
            # Add physical information about disk
            if ($logicalToPhysical.ContainsKey($_.Name) -and $physicalDisks.ContainsKey($logicalToPhysical[$_.Name])) {
                $physInfo = $physicalDisks[$logicalToPhysical[$_.Name]]
                $disk.model = $physInfo.model
                $disk.mediaType = $physInfo.mediaType
                $disk.interfaceType = $physInfo.interfaceType
                $disk.physicalSizeGB = $physInfo.sizeGB
            } else {
                $disk.model = "Unknown"
                $disk.mediaType = "Unknown"
                $disk.interfaceType = "Unknown"
                $disk.physicalSizeGB = 0
            }
            
            $disks += $disk
        }

        # GPU - first get nvidia-smi data into hash table
        $nvidiaData = @{}
        if ($Global:HasNvidiaSmi) {
            $gpuRaw = nvidia-smi --query-gpu=index,name,memory.total,memory.used,utilization.gpu,temperature.gpu --format=csv,noheader,nounits 2>$null
            
            if ($gpuRaw) {
                $gpuLines = if ($gpuRaw -is [array]) { $gpuRaw } else { @($gpuRaw) }
                
                foreach ($line in $gpuLines) {
                    $parts = $line.Split(",")
                    $index = [int]$parts[0].Trim()
                    $nvidiaData[$index] = @{
                        name = $parts[1].Trim()
                        memoryTotalMB = [int]$parts[2].Trim()
                        memoryUsedMB = [int]$parts[3].Trim()
                        usedPercent = [int]$parts[4].Trim()
                        temp = [int]$parts[5].Trim()
                    }
                }
            }
        }

        # Go through all GPUs and pair with nvidia data
        $gpus = @()
        $nvidiaIndex = 0
        Get-CimInstance Win32_VideoController | ForEach-Object {
            $gpu = @{
                name = $_.Name
                vramMB = [math]::Round($_.AdapterRAM / 1MB, 0)
                driver = $_.DriverVersion
                status = $_.Status
            }
            
            # If it's NVIDIA card, add live data
            if ($_.Name -match "NVIDIA" -and $nvidiaData.ContainsKey($nvidiaIndex)) {
                $nvidia = $nvidiaData[$nvidiaIndex]
                $gpu.memoryUsedMB = $nvidia.memoryUsedMB
                $gpu.memoryUsedPercent = [math]::Round(($nvidia.memoryUsedMB / $nvidia.memoryTotalMB) * 100, 1)
                $gpu.usedPercent = $nvidia.usedPercent
                $gpu.temp = $nvidia.temp
                $gpu.isNvidia = $true
                $nvidiaIndex++
            } else {
                $gpu.memoryUsedMB = 0
                $gpu.memoryUsedPercent = 0
                $gpu.usedPercent = 0
                $gpu.temp = 0
                $gpu.isNvidia = $false
            }
            
            $gpus += $gpu
        }

        $Global:CachedData = @{
            data = @{
                cpu = $cpu
                ram = $ram
                disks = $disks
                gpus = $gpus
                network = @() # TODO: add network data
            }
            osCaption = $Global:StaticInfo.osCaption
            hostname = $Global:StaticInfo.hostname
            timestamp = (Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
        }

        $Global:LastUpdate = Get-Date
        
        # Log slow updates
        $duration = ((Get-Date) - $startTime).TotalMilliseconds
        if ($duration -gt 1500) {
            Write-Log "WARNING: Update-HardwareData took ${duration}ms"
        }
    }
    catch {
        Write-Log "ERROR in Update-HardwareData: $_"
    }
}
