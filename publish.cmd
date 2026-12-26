@echo off
setlocal
cd /d "%~dp0" || exit /b 1
set "PATH=%CD%\..\oi-blog-tools\git\cmd;%CD%\..\oi-blog-tools\node\bin;%PATH%"
git status -sb || goto fail
for /f "delims=" %%B in ('git branch --show-current') do set "blogbranch=%%B"
if not "%blogbranch%"=="master" goto fail
for /f "delims=" %%R in ('git remote get-url --push origin') do set "blogremote=%%R"
if not "%blogremote%"=="https://github.com/nullptr-qwq/nullptr-qwq.github.io.git" goto fail
git diff --cached --quiet || goto fail
node pack.mjs || goto fail
if /i "%~1"=="--check" exit /b 0
set "files=notes.json app.js index.html src/app.js src/unlock.js problems/auth.js problems/links.json problems/sources.json associate.mjs pack.mjs publish.cmd README.md"
git add -- %files% || goto fail
git diff --cached --quiet
if errorlevel 1 (
  git -c user.name=nullptr-qwq -c user.email=nullptr-qwq@users.noreply.github.com commit --only -m "Publish encrypted OI notes" -- %files% || goto fail
)
git push origin master:master || goto fail
echo Sent to GitHub. Check the Pages workflow for deployment.
pause
exit /b 0
:fail
echo Publish stopped. Check errors, staged files and GitHub login.
pause
exit /b 1
