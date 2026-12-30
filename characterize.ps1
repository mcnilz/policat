#requires -Version 7.0
param(
    [ValidatePattern('^[a-z][a-z0-9-]*$')][string]$Scenario = 'signing',
    [ValidateSet('local', 'chromium', 'firefox', 'webkit')][string]$Engine = 'local',
    [switch]$ForceFailure,
    [switch]$QueryCacheRace,
    [ValidateSet('off','probe','zero','unavailable','stack')][string]$Telemetry = 'off',
    [ValidateSet('none','spx','reli','reli-ptrace')][string]$Profiler = 'none'
)
$ErrorActionPreference = 'Stop'
if ($QueryCacheRace -and $Scenario -ne 'jmeter-mixed-warm') {
    throw 'The query cache race requires jmeter-mixed-warm.'
}
if ($Profiler -ne 'none' -and $Scenario -notmatch '^jmeter-(mixed-)?(cold|warm)$') {
    throw 'Profiling requires a measured JMeter scenario.'
}
$project = "policat-ct-$([guid]::NewGuid().ToString('N'))"
$run = Join-Path $PSScriptRoot ".local/$project"
$checks = "$PSScriptRoot/test/characterization"
$compose = 'compose','-p',$project,'-f',"$PSScriptRoot/docker-compose.yml",'-f',"$checks/compose.yaml"
if ($Telemetry -ne 'off') {
    $compose += '-f',"$checks/telemetry.yaml"
    if ($Telemetry -eq 'zero') { $compose += '-f',"$checks/zero-traces.yaml" }
    if ($Telemetry -eq 'stack') { $compose += '-f',"$checks/stack.yaml" }
}
if ($Scenario -ceq 'concurrency') {
    $compose += '-f',"$checks/concurrency.yaml"
}
if ($Scenario -ceq 'support-dashboard') {
    $compose += '-f',"$checks/support-dashboard.yaml"
}
if ($Scenario -cin 'exports-diagnostic', 'increments-diagnostic') {
    'Diagnostic only: disposable MySQL without STRICT_TRANS_TABLES.'
    $compose += '-f',"$checks/exports-diagnostic.yaml"
}

if ($Scenario -match '^jmeter-.*(cold|warm)$' -or $Scenario -eq 'open-form') {
    $compose += '-f',"$checks/jmeter/compose.yaml"
}

function Invoke-DockerCheck {
    & docker @args 2>$null
    if ($LASTEXITCODE) { throw 'Docker operation failed.' }
}

function Get-CollectorUsage {
    $values = Invoke-DockerCheck @compose exec -T lgtm sh -ec 'cat /sys/fs/cgroup/cpu.stat /sys/fs/cgroup/memory.peak; du -sk /data'
    if ($values[0] -notmatch '^usage_usec (\d+)$') { throw 'No collector CPU sample.' }
    [pscustomobject]@{
        CpuUsec = [long]$Matches[1]
        PeakBytes = [long]$values[-2]
        DataKiB = [long]($values[-1] -split '\s+')[0]
    }
}

$stage = 'setup'
$started = $false
try {
    $revision = git -C $PSScriptRoot rev-parse --short HEAD
    if ($LASTEXITCODE) { throw 'Missing revision.' }
    "Scenario $Scenario at $revision"
    "Expected starting state: fresh schema and synthetic administrator."
    $null = New-Item -ItemType Directory -Path "$run/exchange"
    if ($Scenario -in 'bounces','bounce-disabled','partners') {
        $gatewayConfig = Get-Content -Raw "$PSScriptRoot/docker/local/nginx.conf"
        $hook = Get-Content -Raw "$checks/bounce-location.conf"
        if ($Scenario -eq 'partners') {
            $hook = $hook.Replace('location = /api/v2/incomming/bounce', 'location ^~ /api/v2/actions/')
        }
        $gatewayConfig.Replace('    location = /ready {', $hook + [Environment]::NewLine + "    location = /ready {") | Set-Content "$run/registration.conf"
        $compose += '-f',"$checks/protection.yaml"
    }
    if ($Scenario -in 'isolation','telemetry-widget') {
        # Use the shipped cache and widget location inside the portless gateway.
        $gatewayConfig = Get-Content -Raw "$PSScriptRoot/docker/local/nginx.conf"
        $example = Get-Content -Raw "$PSScriptRoot/docker/nginx/default.conf"
        $maps = $example.Substring(0, $example.IndexOf('server {'))
        $start = $example.IndexOf('    location = /widget.php {')
        $widget = $example.Substring($start, $example.IndexOf('    location = /frontend.php {') - $start)
        $routes = '    root /app/web;
    rewrite ^/api/js/widget/[0-9]+$ /widget.php last;
    rewrite ^/(validate|unsubscribe|delete)/[a-z0-9-]+$ /widget.php last;'
        $maps + $gatewayConfig.Replace('    location = /ready {', $routes + [Environment]::NewLine + $widget + '    location = /ready {') | Set-Content "$run/registration.conf"
        $compose += '-f',"$checks/protection.yaml"
    }
    if ($Scenario -ceq 'protection') {
        # Only the disposable gateway with no published ports accepts registration.
        $gatewayConfig = Get-Content -Raw "$PSScriptRoot/docker/local/nginx.conf"
        $gatewayConfig.Replace('|register|', '|register/.+|') | Set-Content "$run/registration.conf"
        $compose += '-f',"$checks/protection.yaml"
    }
    foreach ($name in 'root','database','application','admin') {
        $bytes = [byte[]]::new(32)
        [Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
        [IO.File]::WriteAllText("$run/$name", [BitConverter]::ToString($bytes).Replace('-', ''))
    }
    $stage = 'assets'
    Invoke-DockerCheck build -f "$PSScriptRoot/docker/local/assets.Dockerfile" --output "type=local,dest=$run/assets" $PSScriptRoot > $null
    foreach ($directory in 'css','js') {
        Get-ChildItem "$PSScriptRoot/web/$directory" -Exclude dist |
            Copy-Item -Destination "$run/assets/$directory" -Recurse
    }
    $stage = 'browser build'
    $image = if ($Engine -eq 'local') { 'browser' } else { 'engines' }
    Invoke-DockerCheck build -f "$PSScriptRoot/docker/local/$image.Dockerfile" -t "$project-browser" "$PSScriptRoot/docker/local" > $null
    if ($Scenario -match '^jmeter(-|$)') {
        $stage = 'JMeter build'
        Invoke-DockerCheck build -f "$checks/jmeter/Dockerfile" --build-arg "BROWSER=$project-browser" -t "$project-browser" "$checks/jmeter" > $null
    }
    if ($Profiler -eq 'spx') {
        $stage = 'SPX build'
        Invoke-DockerCheck build -f "$checks/jmeter/spx.Dockerfile" --output "type=local,dest=$run/spx" "$checks/jmeter" > $null
        $key = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
        Set-Content "$run/exchange/spx-key" $key -NoNewline
        @(
            'extension=/spx/spx.so'
            'spx.data_dir=/tmp/spx'
            'spx.http_enabled=1'
            'spx.http_ip_whitelist=127.0.0.1'
            "spx.http_key=$key"
        ) | Set-Content "$run/spx/profile.ini"
        $compose += '-f',"$checks/jmeter/spx.yaml"
    }
    $stage = 'startup'
    $started = $true
    Invoke-DockerCheck @compose up -d --wait --build > $null
    if ($QueryCacheRace) {
        Invoke-DockerCheck @compose exec -T php php /checks/jmeter/query-cache.php
        Invoke-DockerCheck @compose exec -T php touch /tmp/query-race
    }
    if ($Telemetry -ne 'off') {
        Invoke-DockerCheck @compose exec -T php php -r 'foreach (["", ".errors"] as $suffix) file_put_contents("/tmp/trace-budget".$suffix, "0\n");'
    }
    if ($Telemetry -in 'probe','zero') {
        Invoke-DockerCheck @compose exec -d php php -S 127.0.0.1:4318 /checks/telemetry.php
    }
    $stage = 'initialization'
    if ($Scenario -eq 'bounces') {
        Invoke-DockerCheck @compose exec -T php php /checks/bounce-setup.php
    }
    if ($Scenario -in 'maintenance','resumed') {
        Invoke-DockerCheck @compose exec -T php php /checks/jmeter/install.php --errors-only
    }
    if ($Scenario -eq 'mail-recovery') {
        Invoke-DockerCheck @compose exec -T php php /checks/queue-smtp.php
    }
    Invoke-DockerCheck @compose exec -T php php symfony doctrine:build-sql > $null
    Get-Content -Raw "$run/admin" | docker @compose exec -T php php /probe/init.php 2>$null
    if ($LASTEXITCODE) { throw 'Initialization failed.' }
    $gateway = Invoke-DockerCheck @compose ps -q nginx
    if ($Profiler -like 'reli*') {
        $stage = 'Reli attachment'
        $php = Invoke-DockerCheck @compose ps -q php
        $worker = Invoke-DockerCheck @compose exec -T php php -r 'echo explode(" ",trim(file_get_contents("/proc/1/task/1/children")))[0];'
        if ($worker -notmatch '^[1-9][0-9]*$') { throw 'No FPM worker.' }
        $rights = if ($Profiler -eq 'reli-ptrace') { '--cap-add','SYS_PTRACE','--user','0:0' } else { '--user','82:82' }
        Invoke-DockerCheck run -d --name "$project-reli" --network none --pid "container:$php" --cap-drop ALL @rights `
            --log-driver local --log-opt max-size=5m --log-opt max-file=2 --memory=640m --entrypoint php `
            reliforp/reli-prof:0.12.0@sha256:85833c0ee09b496645423ef1570dd0f7a165bea61a1adb789a01982de4f36738 `
            -d memory_limit=512M /app/reli inspector:trace --pid=$worker > $null
    }
    if ($Telemetry -eq 'stack') { $initialUsage = Get-CollectorUsage }
    $stage = 'browser'
    $passed = $false
    docker run --rm --name "$project-browser" --network "container:$gateway" `
        -v "${run}/admin:/run/admin:ro" -v "${run}/exchange:/exchange" `
        -v "${checks}:/test/checks:ro" -v "$PSScriptRoot/docker/local/browser.cjs:/test/browser.cjs:ro" `
        "$project-browser" node checks/run.cjs $Scenario $Engine 2>$null | ForEach-Object {
            switch -Regex ($_) {
                '^DAILY_COUNTS$' {
                    Invoke-DockerCheck @compose exec -T php php symfony policat:signings24 > $null
                }
                '^PROCESS_QUEUE$' {
                    Invoke-DockerCheck @compose exec -T php php symfony policat:send-emails --repeats=1 > $null
                }
                '^PROCESS_WAVES$' {
                    Invoke-DockerCheck @compose exec -T php php symfony policat:geo-cron > $null
                }
                '^JOB$' {
                    if ($ForceFailure) { $stage = 'forced failure'; throw 'Forced failure.' }
                    Invoke-DockerCheck @compose exec -T php php /checks/job.php > $null
                }
                '^REPORT ' { $_.Substring(7) }
                '^PASS$' { $passed = $true }
            }
        }
    if ($LASTEXITCODE -or !$passed) { throw 'Scenario failed.' }
    if ($QueryCacheRace) {
        Invoke-DockerCheck @compose exec -T php test -f /tmp/query-race-inserted
        'Concurrent SQLite insert verified during export.'
    }
    if ($Telemetry -eq 'stack') {
        $stage = 'collector verification'
        $usage = Get-CollectorUsage
        $cost = [math]::Round(($usage.CpuUsec-$initialUsage.CpuUsec)/1000),
            ($usage.PeakBytes/1024), ($usage.DataKiB-$initialUsage.DataKiB)
        "LGTM CPU ms, peak KiB, data delta KiB $($cost -join ',')"
        $drops = Invoke-DockerCheck @compose logs --no-color php |
            Select-String 'Local telemetry drops: (\d+)' |
            ForEach-Object { [int]$_.Matches[0].Groups[1].Value } | Measure-Object -Sum
        "Signals reported lost in PHP container logs $([int]$drops.Sum)"
        Invoke-DockerCheck @compose exec -T php php /checks/stack.php $Scenario
    }
    if ($Telemetry -in 'probe','zero') {
        $stage = 'local OTLP verification'
        Invoke-DockerCheck @compose exec -T php php /checks/telemetry.php $Scenario $Telemetry
    }
    if ($Profiler -eq 'spx') {
        Invoke-DockerCheck @compose exec -T php php /checks/jmeter/spx.php
    }
    if ($Profiler -like 'reli*') {
        $stage = 'Reli verification'
        $running = Invoke-DockerCheck inspect -f '{{.State.Running}}' "$project-reli"
        $exitCode = Invoke-DockerCheck inspect -f '{{.State.ExitCode}}' "$project-reli"
        $children = Invoke-DockerCheck @compose exec -T php cat /proc/1/task/1/children
        $present = $worker -in ($children -split ' ')
        if ($running -eq 'true') {
            $peak = Invoke-DockerCheck exec "$project-reli" cat /sys/fs/cgroup/memory.peak
            "Reli cgroup peak bytes $peak"
        }
        $lines = docker logs "$project-reli" 2>&1
        $bytes = [Text.Encoding]::UTF8.GetByteCount(($lines -join "`n"))
        $frames = ($lines | Select-String '/app/' | Measure-Object).Count
        $database = ($lines | Select-String 'PDO|Doctrine' | Measure-Object).Count
        $denied = ($lines | Select-String 'permission denied|operation not permitted' | Measure-Object).Count
        "Reli running $running, exit $exitCode, worker present $present"
        "Application lines $frames, database lines $database, permission errors $denied, log payload bytes $bytes"
        if ($running -ne 'true' -or !$present -or $denied -or !$frames) {
            # Never include arguments, paths or stack traces in shared diagnostics.
            $lines | Select-String -AllMatches 'out of memory|Allowed memory size|Maximum execution time|[A-Za-z]+Exception|[A-Za-z]+Error' |
                ForEach-Object { $_.Matches.Value } | Sort-Object -Unique | Select-Object -First 5
            throw 'Incomplete Reli capture.'
        }
    }
    if ($Scenario -eq 'accounts') {
        $stage = 'account redaction'
        $exposed = Invoke-DockerCheck @compose logs --no-color |
            Select-String -Pattern 'ResetCanary1|ProfileCanary1|/forgotten/[0-9]+/[a-f0-9]{64}',(Get-Content -Raw "$run/admin") |
            Measure-Object
        if ($exposed.Count) { throw 'Credential in local service diagnostics.' }
    }
    if ($Scenario -in 'expiring-links','withdrawal','verification','fixed-delivery') {
        $stage = 'supporter link redaction'
        $exposed = Invoke-DockerCheck @compose logs --no-color |
            Select-String -Pattern '[0-9]+-[0-9]{10,11}-[0-9a-f]{32}-[0-9a-f]{64}' |
            Measure-Object
        if ($exposed.Count) { throw 'Credential in local service diagnostics.' }
    }
    if ($Scenario -eq 'protection') {
        $stage = 'form protection redaction'
        $exposed = Invoke-DockerCheck @compose logs --no-color |
            Select-String -Pattern 'signcanary|newcanary|Protection.Canary|[0-9]{10}\.[a-f0-9]{32}\.[a-f0-9]{64}' |
            Measure-Object
        if ($exposed.Count) { throw 'Private form data in local service diagnostics.' }
    }
    if ($Scenario -eq 'localization') {
        $screens = Join-Path $PSScriptRoot ".local/screenshots/$project"
        $null = New-Item -ItemType Directory -Path $screens
        foreach ($name in 'translations','pledge','widget-en','widget-de') {
            Copy-Item -LiteralPath "$run/exchange/$name.png" -Destination $screens
        }
        "Local captures in .local/screenshots/$project"
    }
    'Scenario passed.'
} catch {
    if (($Scenario -like 'jmeter-*' -or $Scenario -in 'maintenance','resumed') -and $stage -eq 'browser') {
        docker @compose logs --no-color php 2>$null |
            Select-String 'Allowed memory size of [0-9]+ bytes exhausted' |
            ForEach-Object { $_.Matches[0].Value }
        docker @compose exec -T php cat /tmp/load-failures 2>$null |
            Where-Object { $_ -match '^[A-Za-z_]+ -?[0-9]+ [A-Za-z_.]+:[0-9]+$' } |
            Select-Object -First 5
    }
    [Console]::Error.WriteLine("Characterization failed during $stage.")
    exit 1
} finally {
    if ($Profiler -like 'reli*') { docker rm -f "$project-reli" *> $null }
    docker rm -f "$project-browser" *> $null
    if ($started) { docker @compose down --volumes *> $null }
    $cleanup = if ($started) { $LASTEXITCODE } else { 0 }
    foreach ($tag in "$project-browser","$project-php") {
        docker image inspect $tag *> $null
        if (!$LASTEXITCODE) { docker image rm $tag *> $null; $cleanup += $LASTEXITCODE }
    }
    if ((Test-Path -LiteralPath $run) -and (Resolve-Path -LiteralPath $run).Path -eq [IO.Path]::GetFullPath($run)) {
        Remove-Item -LiteralPath $run -Recurse -Force
    }
    if ($cleanup) { throw "Check cleanup of $project." }
}
