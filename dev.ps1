#requires -Version 7.0
param(
    [ValidateSet('start','status','logs','stop','smoke','init','assets','clear','mail','browser','reset')]
    [string]$Action = 'status',
    [switch]$ConfirmReset,
    [switch]$NoTelemetry
)
$ErrorActionPreference = 'Stop'
$project = 'policat-local'
if ($env:POLICAT_TEST_ID) {
    if ($env:POLICAT_TEST_ID -cnotmatch '^[a-f0-9]{32}$') { throw 'Expected a disposable test ID.' }
    $project = "policat-test-$env:POLICAT_TEST_ID"
}
$compose = 'compose','-p',$project,'-f',"$PSScriptRoot/docker-compose.yml"
$compose += '-f',"$PSScriptRoot/compose.development.yaml"
if (!$NoTelemetry -or $Action -ne 'start') {
    $compose += '-f',"$PSScriptRoot/compose.telemetry.yaml"
}
function Invoke-Compose {
    & docker @compose @args
    if ($LASTEXITCODE) { throw 'Compose failed. Check ./dev.ps1 status.' }
}
function Test-Ready {
    $result = Invoke-WebRequest http://127.0.0.1:18080/ready -SkipHttpErrorCheck -TimeoutSec 8
    if ($result.StatusCode -eq 503) { throw $result.Content }
    if ($result.Content -ne 'ready') { throw 'Check nginx and php.' }
    'All services ready'
}
switch ($Action) {
    reset {
        if (!$ConfirmReset) { throw 'Reset deletes the local database. Pass -ConfirmReset to proceed.' }
        Invoke-Compose down --volumes
        & $PSCommandPath start -NoTelemetry:$NoTelemetry
        & $PSCommandPath init
    }
    logs {
        # Report health history without exposing request paths or application output.
        foreach ($id in (Invoke-Compose ps -aq)) {
            docker inspect --format '{{.Name}} {{.State.Status}} {{range .State.Health.Log}}{{.End}} exit={{.ExitCode}} {{end}}' $id
        }
    }
    browser {
        Test-Ready
        docker build -f "$PSScriptRoot/docker/local/browser.Dockerfile" -t policat-browser "$PSScriptRoot/docker/local"
        if ($LASTEXITCODE) { throw 'Browser build failed.' }
        $gateway = Invoke-Compose ps -q nginx
        docker run --rm --network "container:$gateway" `
            -v "$PSScriptRoot/.local/admin:/run/admin:ro" `
            -v "$PSScriptRoot/docker/local/browser.cjs:/test/browser.cjs:ro" policat-browser |
            ForEach-Object {
                if ($_ -eq 'PROCESS_QUEUE') { & $PSCommandPath mail }
                else { $_ }
            }
        if ($LASTEXITCODE) { throw 'Browser check failed.' }
    }
    start {
        $null = New-Item -ItemType Directory -Force "$PSScriptRoot/.local"
        foreach ($name in 'root','database','application','admin') {
            $path = "$PSScriptRoot/.local/$name"
            if (!(Test-Path -LiteralPath $path)) {
                $bytes = [byte[]]::new(32)
                [Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
                # Doctrine parses some punctuation in connection credentials.
                [IO.File]::WriteAllText($path, [BitConverter]::ToString($bytes).Replace('-', ''))
            }
        }
        if ($NoTelemetry) {
            # Remove only the local collector before replacing its PHP network namespace.
            docker @compose -f "$PSScriptRoot/compose.telemetry.yaml" rm -sf lgtm
            if ($LASTEXITCODE) { throw 'Could not stop local telemetry.' }
        }
        Invoke-Compose up -d --wait --build
        Test-Ready
    }
    assets {
        docker build -f "$PSScriptRoot/docker/local/assets.Dockerfile" --output "type=local,dest=$PSScriptRoot/web" $PSScriptRoot
        if ($LASTEXITCODE) { throw 'Asset build failed.' }
    }
    clear { Invoke-Compose exec -T php php symfony cc }
    mail { Invoke-Compose exec -T php php symfony policat:send-emails --repeats=1 > $null }
    init {
        Test-Ready
        Invoke-Compose exec -T php php symfony doctrine:build-sql > $null
        Get-Content -Raw "$PSScriptRoot/.local/admin" | docker @compose exec -T php php /probe/init.php --demo
        if ($LASTEXITCODE) { throw 'Database initialization failed.' }
        Invoke-Compose exec -T php php symfony policat:open-actions
    }
    status { Invoke-Compose ps -a; Test-Ready }
    stop { Invoke-Compose down }
    smoke {
        Test-Ready
        foreach ($app in 'frontend','widget') {
            Invoke-Compose exec -T php php /probe/routes.php $app
        }
        $subject = "probe-$([guid]::NewGuid())"
        Invoke-Compose exec -T php php /probe/smoke.php $subject
        $response = Invoke-RestMethod "http://127.0.0.1:18025/api/v1/search?query=subject:$subject"
        if ($response.messages.Subject -notcontains $subject) { throw 'Mailpit did not capture the probe.' }
        'SMTP delivery verified'
    }
}
