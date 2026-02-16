# Create task (Task Scheduler) to run agent at system startup
# Must run this script with administrator rights
$action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-ExecutionPolicy Bypass -File C:\monitor\agent.ps1"
$trigger = New-ScheduledTaskTrigger -AtStartup
Register-ScheduledTask -TaskName "HWMonitorAgent" -Action $action -Trigger $trigger -User "SYSTEM" -RunLevel Highest

# Start agent immediately
# powershell -ExecutionPolicy Bypass -File "C:\monitor\agent.ps1"
# Or use Start-Process to run in background
# Start-Process powershell -ArgumentList "-ExecutionPolicy Bypass -File C:\monitor\agent.ps1"

# Working with task, if needed
# Stop-ScheduledTask -TaskName "HWMonitorAgent"
# Start-ScheduledTask -TaskName "HWMonitorAgent"
# Unregister-ScheduledTask -TaskName "HWMonitorAgent" -Confirm:$false
