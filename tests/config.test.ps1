$ErrorActionPreference = 'Stop'
. "$PSScriptRoot/../server/scripts/functions.ps1"

function Assert-True($Condition, $Message) {
    if (-not $Condition) { throw $Message }
}

$config = [pscustomobject]@{ enabled = $false; IPs = @(); subnet = '' }
Assert-True ((Get-ConfigValue $config 'enabled' $true) -eq $false) 'False must be preserved.'
Assert-True ((Get-ConfigValue $config 'IPs' @('127.0.0.1')).Count -eq 0) 'Empty array must be preserved.'
Assert-True ((Get-ConfigValue $config 'subnet' 'example') -ceq '') 'Empty string must be preserved.'
Assert-True (Test-ConfigValue 'allowedIPs' @()) 'Empty IP list is allowed.'
Assert-True (-not (Test-ConfigValue 'intervalSecondsDynamic' -1)) 'Negative interval must be rejected.'
Assert-True (-not (Test-ConfigValue 'intervalSecondsDynamic' '2')) 'String interval must be rejected.'
Assert-True (-not (Test-ConfigValue 'authToken' '')) 'Empty token must be rejected.'
Assert-True (-not (Test-ConfigValue 'authToken' 'your-password-here')) 'Placeholder token must be rejected.'
Assert-True (Test-ConfigValue 'enableCORS' $false) 'False is a valid CORS setting.'

$testDir = Join-Path ([System.IO.Path]::GetTempPath()) ('dashboard-config-test-' + [guid]::NewGuid().ToString('N'))
$null = New-Item -ItemType Directory -Path $testDir
try {
    $ScriptDir = $testDir
    $ConfigPath = Join-Path $testDir 'config.json'
    $Global:logFile = Join-Path $testDir 'agent.log'
    $Global:ConfigLastWrite = $null
    $Global:LogEntriesSinceTrimCheck = 0
    $Global:port = 8790
    $Global:scheme = 'http'
    $Global:allowInsecureHttp = $false
    $Global:intervalSecondsSmart = 10
    $Global:allowedIPs = @()
    $Global:allowedSubnet = ''
    $Global:authToken = ''
    $Global:enableCORS = $true
    $Global:allowedOrigin = '*'
    $Global:intervalSecondsDynamic = 2
    $Global:intervalSecondsStatic = 60
    $Global:intervalSecondsConfig = 30
    $Global:maxLogEntries = 500
    $Global:logTrimBatchSize = 100
    $config = @{ port = 8790; authToken = ''; enableCORS = $false; allowedIPs = @(); allowedSubnet = '' }
    $config | ConvertTo-Json | Set-Content -LiteralPath $ConfigPath
    Assert-True (-not (Load-Config)) 'Invalid initial configuration must fail.'
    $config.authToken = 'test-fixture-token'
    $config | ConvertTo-Json | Set-Content -LiteralPath $ConfigPath
    Assert-True (Load-Config) 'Valid configuration must load.'
    Assert-True ($Global:enableCORS -eq $false) 'Loading must preserve false.'
    Assert-True (Save-Config -Changes @{ intervalSecondsDynamic = 5; allowedIPs = @() }) 'Saving validated changes must succeed.'
    Assert-True ($Global:intervalSecondsDynamic -eq 5) 'Saved change must take effect.'
    Assert-True ($Global:allowedIPs.Count -eq 0) 'Saved empty IP list must be preserved.'
    Write-Host 'Configuration tests passed.'
}
finally {
    foreach ($file in @($ConfigPath, $Global:logFile)) {
        if (Test-Path -LiteralPath $file) { Remove-Item -LiteralPath $file }
    }
    Remove-Item -LiteralPath $testDir
}

. "$PSScriptRoot/../server/scripts/endpoints.ps1"
foreach ($path in @('/restart', '/shutdown')) {
    $request = [pscustomobject]@{ Url = [uri]"http://localhost$path"; HttpMethod = 'GET' }
    $response = [pscustomobject]@{ StatusCode = 200; Headers = [System.Net.WebHeaderCollection]::new() }
    Assert-True (-not (Handle-Endpoint -request $request -response $response -remoteIP '127.0.0.1')) 'GET must not stop or restart the agent.'
    Assert-True ($response.StatusCode -eq 405) 'GET must be rejected for state-changing endpoints.'
    Assert-True ($response.Headers['Allow'] -eq 'POST') 'The response must document the allowed method.'
}
Write-Host 'Endpoint method tests passed.'
