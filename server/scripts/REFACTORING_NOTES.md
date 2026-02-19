# Hardware Module Refactoring

## What Changed?

The original `hardware.ps1` file (746 lines) has been split into three smaller, more focused modules:

### Before (1 file)
- `hardware.ps1` - All hardware monitoring logic in one large file

### After (3 files)
- `hardware-static.ps1` - Static hardware information (268 lines)
- `hardware-smart.ps1` - S.M.A.R.T. disk data (91 lines)
- `hardware-dynamic.ps1` - Real-time metrics (446 lines)

## Why?

1. **Better Organization** - Each module has a clear, single responsibility
2. **Easier Maintenance** - Finding and updating specific functionality is simpler
3. **Improved Readability** - Smaller files are easier to understand
4. **No Functional Changes** - All existing functionality works exactly the same

## Module Descriptions

### hardware-static.ps1
Collects hardware information that rarely changes:
- CPU specifications (name, cores, cache, architecture)
- RAM module details
- GPU static information
- Network adapter configuration
- Physical disk information

**Update frequency:** On startup and every 5 minutes

### hardware-smart.ps1
Collects S.M.A.R.T. data for disk health:
- Disk temperature
- Failure prediction
- Health status

**Update frequency:** Every 30 seconds

### hardware-dynamic.ps1
Collects real-time performance metrics:
- CPU load and frequency
- RAM usage
- Disk I/O statistics
- GPU utilization (memory, load, temperature, power)
- Network bandwidth

**Update frequency:** Based on configured refresh interval (default 2 seconds)

## Migration Notes

No changes are needed in your configuration or usage. The modules are automatically loaded by `agent.ps1` in the correct order.

If you have external scripts that source `hardware.ps1`, update them to source all three new modules:

```powershell
# Old way
. (Join-Path $ScriptDir "hardware.ps1")

# New way
. (Join-Path $ScriptDir "hardware-static.ps1")
. (Join-Path $ScriptDir "hardware-smart.ps1")
. (Join-Path $ScriptDir "hardware-dynamic.ps1")
```

## Testing

All functionality has been preserved. You can verify by:

1. Running `verify-setup.ps1` to check all files exist
2. Starting the agent with `.\agent.ps1`
3. Testing all endpoints work as before

See `HARDWARE_MODULES.md` for detailed technical documentation.
