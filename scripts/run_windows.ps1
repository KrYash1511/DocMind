param(
    [ValidateSet('local','docker')]
    [string]$Mode = 'local'
)

function Ensure-CopyEnv {
    if (-not (Test-Path .env)) {
        if (Test-Path .env.example) {
            Copy-Item .env.example .env
            Write-Host "Created .env from .env.example. Edit .env to add your API keys."
        } else {
            New-Item -Path .env -ItemType File | Out-Null
            Write-Host "Created empty .env. Edit .env to add your API keys."
        }
    } else {
        Write-Host ".env already exists."
    }
}

if ($Mode -eq 'docker') {
    Write-Host "Starting full stack via Docker Compose..."
    if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
        Write-Error "Docker not found. Install Docker Desktop and ensure 'docker' is in PATH."
        exit 1
    }
    Ensure-CopyEnv
    docker compose up --build
    exit 0
}

# Local mode
Write-Host "Local mode: will create venv, install requirements, and print run commands."
Ensure-CopyEnv

$py = Get-Command py -ErrorAction SilentlyContinue
if (-not $py) { $py = Get-Command python -ErrorAction SilentlyContinue }
if (-not $py) {
    Write-Error "Python not found. Install Python 3.10+ and ensure 'py' or 'python' is in PATH: https://www.python.org/downloads/"
    exit 1
}

try {
    if ($py.Name -eq 'py') {
        Write-Host "Creating venv with 'py -3 -m venv .venv'"
        py -3 -m venv .venv
    } else {
        Write-Host "Creating venv with '$($py.Path) -m venv .venv'"
        & $py.Path -m venv .venv
    }
} catch {
    Write-Warning "Failed to create venv with py launcher, trying 'python -m venv .venv'"
    & $py.Path -m venv .venv
}

$venvPython = Join-Path -Path (Resolve-Path .venv).Path -ChildPath 'Scripts\python.exe'
if (-not (Test-Path $venvPython)) {
    Write-Error "Virtualenv not created correctly or path missing: $venvPython"
    exit 1
}

Write-Host "Upgrading pip and installing requirements (may take a few minutes)..."
& $venvPython -m pip install --upgrade pip
& $venvPython -m pip install -r requirements.txt

Write-Host "Setup complete. To run the app, open PowerShell and run the following commands:"
Write-Host "(1) Activate the venv:"
Write-Host "    .\.venv\Scripts\Activate.ps1"
Write-Host "(2) Start the API server:"
Write-Host "    uvicorn docmind.main:app --reload"
Write-Host "(3) In another terminal (same venv), start an RQ worker:"
Write-Host "    rq worker docmind --url redis://localhost:6379/0"

Write-Host "If you don't have Redis/Qdrant running locally, start them with Docker:"
Write-Host "    docker compose up qdrant valkey"
