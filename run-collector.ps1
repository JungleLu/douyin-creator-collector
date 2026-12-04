$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$scriptUrl = "file:///" + ((Join-Path $here "collect.mjs") -replace "\\", "/")
ego-browser nodejs -e "await import('$scriptUrl')"
