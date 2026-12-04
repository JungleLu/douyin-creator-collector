@echo off
setlocal
set "HERE=%~dp0"
set "HERE=%HERE:\=/%"
ego-browser nodejs -e "await import('file:///%HERE%collect.mjs')"
