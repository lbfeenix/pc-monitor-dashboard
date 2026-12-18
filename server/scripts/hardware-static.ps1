# =========================
# HW Static Data Collection
# =========================
# This module collects static hardware information that rarely changes
# (CPU specs, RAM modules, GPU info, network adapters, physical disks)

function Update-StaticInfo {
    try {
        $processor = Get-CimInstance Win32_Processor | Select-Object -First 1
        $cpu = @{
            name = $processor.Name
            manufacturer = $processor.Manufacturer
            processorId = $processor.ProcessorId
            socketDesignation = $processor.SocketDesignation
            numberOfCores = $processor.NumberOfCores
            numberOfLogicalProcessors = $processor.NumberOfLogicalProcessors
            architecture = switch ($processor.Architecture) {
                0 { "x86" }
                1 { "MIPS" }
                2 { "Alpha" }
                3 { "PowerPC" }
                5 { "ARM" }
                6 { "ia64" }
                9 { "x64" }
                12 { "ARM64" }
                default { "Unknown ($($processor.Architecture))" }
            }
            l2CacheSize = if ($processor.L2CacheSize) { $processor.L2CacheSize * 1KB } else { 0 } # Convert from KB to Bytes
            l3CacheSize = if ($processor.L3CacheSize) { $processor.L3CacheSize * 1KB } else { 0 } # Convert from KB to Bytes
            stepping = $processor.Stepping
            revision = $processor.Revision
        }
        
        # Detect virtualization - check both firmware setting and hypervisor presence
        # If hypervisor is present, virtualization is enabled (even if firmware reports false)
        $virtualizationEnabled = $false
        if ($null -ne $processor.VirtualizationFirmwareEnabled -and $processor.VirtualizationFirmwareEnabled) {
            $virtualizationEnabled = $true
        } else {
            # Check if hypervisor is present (Hyper-V, WSL2, etc.)
            try {
                $computerInfo = Get-ComputerInfo -Property HyperVisorPresent -ErrorAction SilentlyContinue
                if ($computerInfo.HyperVisorPresent) {
                    $virtualizationEnabled = $true
                }
            } catch {
                # Fallback: Check if Hyper-V services are running
                $hyperv = Get-Service -Name vmms -ErrorAction SilentlyContinue
                if ($hyperv -and $hyperv.Status -eq 'Running') {
                    $virtualizationEnabled = $true
                }
            }
        }
        $cpu.virtualizationEnabled = $virtualizationEnabled
        
        # Add placeholders for dynamic fields that will be updated in hardware-dynamic.ps1
        $cpu.clockSpeedMax = $processor.MaxClockSpeed * 1e6  # Convert MHz to Hz
        $cpu.clockSpeedCurrent = 0  # Will be updated dynamically
        $cpu.usedPercent = 0  # Will be updated dynamically
        $cpu.temperature = 0  # Will be updated dynamically
        $cpu.fanSpeed = 0  # Will be updated dynamically
        
        # Parse ProcessorId to get stepping and model information if not available from WMI
        if ([string]::IsNullOrEmpty($cpu.stepping) -and $processor.ProcessorId -match '^[0-9A-F]{8}([0-9A-F]{8})$') {
            try {
                $signature = $matches[1]
                $sigInt = [Convert]::ToUInt32($signature, 16)
                $steppingNum = $sigInt -band 0xF
                $modelNum = ($sigInt -shr 4) -band 0xF
                $familyNum = ($sigInt -shr 8) -band 0xF
                $extModelNum = ($sigInt -shr 16) -band 0xF
                $extFamilyNum = ($sigInt -shr 20) -band 0xFF
                
                $displayFamily = $familyNum + $extFamilyNum
                $displayModel = ($extModelNum -shl 4) + $modelNum
                
                # Set stepping as numeric value (e.g., "12")
                $cpu.stepping = $steppingNum.ToString()
                
                # Set revision as Family-Model-Stepping format (e.g., "06-9E-0C")
                if ($null -eq $cpu.revision -or $cpu.revision -eq 0) {
                    $cpu.revision = "{0:X2}-{1:X2}-{2:X2}" -f $displayFamily, $displayModel, $steppingNum
                }
            }
            catch {
                Write-Log "Warning: Could not parse ProcessorId: $_"
            }
        }

        $os = Get-CimInstance Win32_OperatingSystem
        
        # RAM - get detailed info about physical memory modules
        $ramModules = @()
        try {
            Get-CimInstance Win32_PhysicalMemory | ForEach-Object {
                $module = @{
                    bankLabel = $_.BankLabel
                    deviceLocator = $_.DeviceLocator
                    capacity = $_.Capacity
                    speed = if ($_.Speed) { $_.Speed * 1000000 } else { 0 } # Convert from MHz to Hz
                    configuredSpeed = if ($_.ConfiguredClockSpeed) { $_.ConfiguredClockSpeed * 1000000 } else { 0 } # Convert from MHz to Hz
                    manufacturer = if ($_.Manufacturer) { $_.Manufacturer.Trim() } else { "Unknown" }
                    partNumber = if ($_.PartNumber) { $_.PartNumber.Trim() } else { "Unknown" }
                    serialNumber = if ($_.SerialNumber) { $_.SerialNumber.Trim() } else { "Unknown" }
                    formFactor = switch ($_.FormFactor) {
                        8 { "DIMM" }
                        12 { "SODIMM" }
                        13 { "RIMM" }
                        default { "Unknown ($($_.FormFactor))" }
                    }
                    memoryType = switch ($_.SMBIOSMemoryType) {
                        20 { "DDR" }
                        21 { "DDR2" }
                        24 { "DDR3" }
                        26 { "DDR4" }
                        34 { "DDR5" }
                        default { "Unknown ($($_.SMBIOSMemoryType))" }
                    }
                }
                $ramModules += $module
            }
        }
        catch {
            Write-Log "ERROR getting RAM module details: $_"
        }
        
        $ram = @{
            total = $os.TotalVisibleMemorySize * 1KB
            modules = $ramModules
        }
        
        # GPU static info
        $gpuAdapters = @()
        try {
            # Get nvidia-smi data for memory total and static info
            $nvidiaStaticData = @{}
            if ($Global:HasNvidiaSmi) {
                $gpuRaw = nvidia-smi --query-gpu=index,name,memory.total,driver_version,compute_cap,pci.bus_id --format=csv,noheader,nounits 2>$null
                
                if ($gpuRaw) {
                    $gpuLines = if ($gpuRaw -is [array]) { $gpuRaw } else { @($gpuRaw) }
                    
                    foreach ($line in $gpuLines) {
                        $parts = $line.Split(",")
                        $index = [int]$parts[0].Trim()
                        $nvidiaStaticData[$index] = @{
                            name = $parts[1].Trim()
                            memoryTotal = [int]$parts[2].Trim() * 1MB # Convert from MB to Bytes
                            nvidiaDriverVersion = $parts[3].Trim()
                            computeCapability = $parts[4].Trim()
                            pciBusId = $parts[5].Trim()
                        }
                    }
                }
            }

            # Get all GPU adapters and their static info
            $nvidiaIndex = 0
            Get-CimInstance Win32_VideoController | Where-Object { 
                $_.Name -notmatch 'Virtual|Remote|Pseudo|Mirror|TeamViewer|Parsec|Meta Virtual'
            } | ForEach-Object {
                $gpuInfo = @{
                    name = $_.Name
                    driverVersion = $_.DriverVersion
                    driverDate = if ($_.DriverDate) { 
                        try {
                            [Management.ManagementDateTimeConverter]::ToDateTime($_.DriverDate).ToString('yyyy-MM-dd')
                        } catch {
                            "Unknown"
                        }
                    } else { "Unknown" }
                    videoProcessor = if ($_.VideoProcessor) { $_.VideoProcessor } else { "Unknown" }
                    videoArchitecture = if ($_.VideoArchitecture) { $_.VideoArchitecture } else { "Unknown" }
                    adapterCompatibility = if ($_.AdapterCompatibility) { $_.AdapterCompatibility } else { "Unknown" }
                    pnpDeviceId = if ($_.PNPDeviceID) { $_.PNPDeviceID } else { "Unknown" }
                }
                
                # If it's NVIDIA card, use nvidia-smi data for accurate info
                if ($_.Name -match "NVIDIA" -and $nvidiaStaticData.ContainsKey($nvidiaIndex)) {
                    $nvidiaInfo = $nvidiaStaticData[$nvidiaIndex]
                    $gpuInfo.memoryTotal = $nvidiaInfo.memoryTotal
                    $gpuInfo.nvidiaDriverVersion = $nvidiaInfo.nvidiaDriverVersion
                    $gpuInfo.computeCapability = $nvidiaInfo.computeCapability
                    $gpuInfo.pciBusId = $nvidiaInfo.pciBusId
                    $gpuInfo.isNvidia = $true
                    $gpuInfo.nvidiaIndex = $nvidiaIndex
                    $nvidiaIndex++
                } else {
                    # For non-NVIDIA cards, use AdapterRAM if available (may be inaccurate for >4GB cards)
                    $gpuInfo.memoryTotal = if ($_.AdapterRAM) { $_.AdapterRAM } else { 0 }
                    $gpuInfo.isNvidia = $false
                    $gpuInfo.nvidiaIndex = -1
                }
                
                $gpuAdapters += $gpuInfo
            }
        }
        catch {
            Write-Log "ERROR getting GPU static info: $_"
        }
        
        # Network adapters static info
        $networkAdapters = @()
        try {
            Get-NetAdapter | Where-Object { $_.ConnectorPresent -eq $true } | ForEach-Object {
                $adapter = $_
                $networkInfo = @{
                    name = $adapter.Name
                    description = $adapter.InterfaceDescription
                    status = $adapter.Status
                    linkSpeed = if ($adapter.LinkSpeed) { 
                        # Convert LinkSpeed string (e.g., "1 Gbps") to bits per second
                        $speedStr = $adapter.LinkSpeed
                        if ($speedStr -match '(\d+(?:\.\d+)?)\s*(Mbps|Gbps|Kbps)') {
                            $value = [double]$matches[1]
                            $unit = $matches[2]
                            switch ($unit) {
                                'Kbps' { $value * 1000 }
                                'Mbps' { $value * 1000000 }
                                'Gbps' { $value * 1000000000 }
                                default { 0 }
                            }
                        } else { 0 }
                    } else { 0 }
                    macAddress = $adapter.MacAddress
                    mediaType = $adapter.MediaType
                    physicalAdapter = $adapter.ConnectorPresent
                    interfaceIndex = $adapter.InterfaceIndex
                }
                
                # Get IP configuration
                try {
                    $ipConfig = Get-NetIPAddress -InterfaceIndex $adapter.InterfaceIndex -ErrorAction SilentlyContinue | 
                                Where-Object { $_.AddressFamily -eq 'IPv4' } | 
                                Select-Object -First 1
                    
                    if ($ipConfig) {
                        $networkInfo.ipAddress = $ipConfig.IPAddress
                        $networkInfo.prefixLength = $ipConfig.PrefixLength
                    } else {
                        $networkInfo.ipAddress = "N/A"
                        $networkInfo.prefixLength = 0
                    }
                }
                catch {
                    $networkInfo.ipAddress = "N/A"
                    $networkInfo.prefixLength = 0
                }
                
                $networkAdapters += $networkInfo
            }
        }
        catch {
            Write-Log "ERROR getting network adapter static info: $_"
        }
        
        # Physical disks static info (for mapping to logical disks)
        $physicalDisks = @{}
        try {
            Get-CimInstance Win32_DiskDrive | Where-Object { 
                $_.Model -notmatch 'Virtual|VMware|VirtualBox|RAM Disk|Microsoft Virtual|Msft Virtual'
            } | ForEach-Object {
                $diskInfo = @{
                    model = $_.Model
                    mediaType = $_.MediaType
                    interfaceType = $_.InterfaceType
                    size = $_.Size
                    serialNumber = if ($_.SerialNumber) { $_.SerialNumber.Trim() } else { "Unknown" }
                    firmwareRevision = if ($_.FirmwareRevision) { $_.FirmwareRevision.Trim() } else { "Unknown" }
                    partitions = if ($_.Partitions) { $_.Partitions } else { 0 }
                    capabilityDescriptions = if ($_.CapabilityDescriptions) { $_.CapabilityDescriptions -join ", " } else { "Unknown" }
                    bytesPerSector = if ($_.BytesPerSector) { $_.BytesPerSector } else { 0 }
                    totalCylinders = if ($_.TotalCylinders) { $_.TotalCylinders } else { 0 }
                    totalHeads = if ($_.TotalHeads) { $_.TotalHeads } else { 0 }
                    totalSectors = if ($_.TotalSectors) { $_.TotalSectors } else { 0 }
                    totalTracks = if ($_.TotalTracks) { $_.TotalTracks } else { 0 }
                }
                
                # Extract disk index for SMART data lookup
                if ($_.DeviceID -match 'PHYSICALDRIVE(\d+)') {
                    $diskInfo.diskIndex = [int]$matches[1]
                }
                
                $physicalDisks[$_.DeviceID] = $diskInfo
            }
        }
        catch {
            Write-Log "ERROR getting physical disk static info: $_"
        }
        
        # Logical disks - create complete structure with static info
        # Mapping logical to physical disks
        $logicalToPhysical = @{}
        try {
            Get-CimInstance Win32_LogicalDiskToPartition | ForEach-Object {
                $partitionID = $_.Antecedent.DeviceID
                $logicalID = $_.Dependent.DeviceID
                
                if ($logicalID -match '^([A-Z]):$') {
                    $driveLetter = $matches[1]
                    if ($partitionID -match 'Disk #(\d+)') {
                        $diskNumber = $matches[1]
                        $physicalDiskID = "\\.\PHYSICALDRIVE$diskNumber"
                        $logicalToPhysical[$driveLetter] = $physicalDiskID
                    }
                }
            }
        }
        catch {
            Write-Log "ERROR mapping logical to physical disks: $_"
        }
        
        # Build complete disk structures with all fields
        $logicalDisks = @()
        Get-PSDrive -PSProvider FileSystem | Where-Object { $null -ne $_.Free -and $_.Name -match '^[A-Z]$' } | ForEach-Object {
            $disk = @{
                name = $_.Name
                description = $_.Description
                total = 0  # Will be updated dynamically
                used = 0  # Will be updated dynamically
                free = 0  # Will be updated dynamically
                usedPercent = 0  # Will be updated dynamically
                readBps = 0  # Will be updated dynamically
                writeBps = 0  # Will be updated dynamically
                busyPercent = 0  # Will be updated dynamically
                temperature = 0  # Will be updated dynamically
                status = "Unknown"  # Will be updated dynamically
                model = "Unknown"
                mediaType = "Unknown"
                interfaceType = "Unknown"
                physicalSize = 0
                serialNumber = "Unknown"
                firmwareRevision = "Unknown"
                partitions = 0
                capabilityDescriptions = "Unknown"
                predictFailure = $false
                healthStatus = "Unknown"
            }
            
            # Add physical disk information if available
            if ($logicalToPhysical.ContainsKey($_.Name) -and $physicalDisks.ContainsKey($logicalToPhysical[$_.Name])) {
                $physInfo = $physicalDisks[$logicalToPhysical[$_.Name]]
                $disk.model = $physInfo.model
                $disk.mediaType = $physInfo.mediaType
                $disk.interfaceType = $physInfo.interfaceType
                $disk.physicalSize = $physInfo.size
                $disk.serialNumber = $physInfo.serialNumber
                $disk.firmwareRevision = $physInfo.firmwareRevision
                $disk.partitions = $physInfo.partitions
                $disk.capabilityDescriptions = $physInfo.capabilityDescriptions
                
                # Store mapping for dynamic updates
                $disk._physicalDiskID = $logicalToPhysical[$_.Name]
                if ($physInfo.ContainsKey('diskIndex')) {
                    $disk._diskIndex = $physInfo.diskIndex
                }
            }
            
            $logicalDisks += $disk
        }
        
        $Global:StaticInfo = @{
            cpu = $cpu
            ram = $ram
            gpu = $gpuAdapters
            network = $networkAdapters
            physicalDisks = $physicalDisks  # Keep for reference
            disks = $logicalDisks  # Complete disk structures
            osCaption = $os.Caption
            hostname = $env:COMPUTERNAME
        }
        
        $Global:LastStaticUpdate = Get-Date
    }
    catch {
        Write-Log "ERROR in Update-StaticInfo: $_"
    }
}
