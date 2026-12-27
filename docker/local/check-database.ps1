#requires -Version 7.0
param([string]$ExpectedFingerprint)
$ErrorActionPreference = 'Stop'
$root = Resolve-Path "$PSScriptRoot/../.."
function Invoke-Disposable {
    docker compose -f "$root/docker-compose.yml" -p $project @args
    if ($LASTEXITCODE) { throw 'Disposable database check failed' }
}
function Invoke-Query([string]$sql) {
    $sql | docker compose -f "$root/docker-compose.yml" -p $project exec -T mysql sh -ec 'MYSQL_PWD=$(cat /run/secrets/password) mysql -N -upolicat policat'
    if ($LASTEXITCODE) { throw 'Database query failed' }
}
function Assert-SameDump([string]$first, [string]$second, [string]$message) {
    $hashes = @(Invoke-Disposable exec -T mysql sha256sum $first $second)
    if ($hashes.Count -ne 2 -or $hashes[0].Split(' ')[0] -ne $hashes[1].Split(' ')[0]) {
        throw $message
    }
}
$previous = $null
foreach ($run in 1,2) {
    $project = "policat-db-$([guid]::NewGuid().ToString('N'))"
    try {
        Invoke-Disposable up -d --wait mysql memcached mail
        # Compose normally names images per project. Reuse the installed development image.
        Invoke-Disposable up -d --wait --no-build php
        Invoke-Disposable exec -T php php symfony doctrine:build-sql > $null
        [guid]::NewGuid().ToString('N') | docker compose -f "$root/docker-compose.yml" -p $project exec -T php php /probe/init.php --demo
        if ($LASTEXITCODE) { throw 'Fixture load failed' }
        $ddl = (Invoke-Disposable exec -T php cat data/sql/schema.sql) -join "`n"
        $snapshot = (Get-Content "$root/data/sql/schema.sql") -join "`n"
        if ($ddl.Trim() -cne $snapshot.Trim()) { throw 'Generated SQL differs from the tracked schema' }
        $tables = Invoke-Query 'SELECT table_name FROM information_schema.tables WHERE table_schema=DATABASE()'
        $keys = Invoke-Query 'SELECT constraint_name FROM information_schema.referential_constraints WHERE constraint_schema=DATABASE()'
        $indexes = Invoke-Query 'SELECT DISTINCT CONCAT(table_name,".",index_name) FROM information_schema.statistics WHERE table_schema=DATABASE()'
        $expectedTables = [regex]::Matches($ddl,'CREATE TABLE `?(\w+)').ForEach({ $_.Groups[1].Value })
        $expectedKeys = [regex]::Matches($ddl,'CONSTRAINT `?(\w+)`? FOREIGN KEY').ForEach({ $_.Groups[1].Value })
        if ($tables.Count -ne 64 -or (Compare-Object $tables $expectedTables)) { throw 'Table mismatch' }
        if ($keys.Count -ne 112 -or (Compare-Object $keys $expectedKeys)) { throw 'Foreign key mismatch' }
        foreach ($line in $ddl.Split("`n")) {
            if ($line -match '^CREATE TABLE `?(\w+)') {
                $table = $Matches[1]
                foreach ($index in [regex]::Matches($line,'\bINDEX `?(\w+)')) {
                    if ("$table.$($index.Groups[1].Value)" -notin $indexes) { throw "Missing index on $table" }
                }
            }
        }
        $summary = Invoke-Query @'
SELECT VERSION(), @@sql_mode, @@character_set_database, @@collation_database;
SELECT table_name,column_name,ordinal_position,column_type,is_nullable,column_default,extra,collation_name FROM information_schema.columns WHERE table_schema=DATABASE() ORDER BY 1,3;
SELECT table_name,constraint_name,update_rule,delete_rule FROM information_schema.referential_constraints WHERE constraint_schema=DATABASE() ORDER BY 1,2;
SELECT table_name,table_collation FROM information_schema.tables WHERE table_schema=DATABASE() ORDER BY 1;
SELECT table_name,column_name,referenced_table_name,referenced_column_name FROM information_schema.key_column_usage WHERE table_schema=DATABASE() AND referenced_table_name IS NOT NULL ORDER BY 1,2,3;
SELECT table_name,index_name,seq_in_index,column_name,non_unique,index_type,sub_part FROM information_schema.statistics WHERE table_schema=DATABASE() ORDER BY 1,2,3;
SELECT id,name,order_number,active FROM language ORDER BY id;
SELECT name FROM sf_guard_permission ORDER BY name;
SELECT id,is_active,is_super_admin FROM sf_guard_user;
'@
        if ($previous -and (Compare-Object $previous $summary -SyncWindow 0)) { throw 'Installations differ' }
        $previous = $summary
        $reference = $summary -join "`n"
        $hash = [Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes($reference))
        $fingerprint = [Convert]::ToHexString($hash)
        "Schema and seed fingerprint $fingerprint"
        if ($ExpectedFingerprint -and $fingerprint -ne $ExpectedFingerprint) {
            throw 'Installation differs from the reference schema and seed data'
        }
        $summary[0]
        $permissions = Invoke-Query @'
SELECT g.name,p.name FROM sf_guard_group g JOIN sf_guard_group_permission gp ON gp.group_id=g.id JOIN sf_guard_permission p ON gp.permission_id=p.id;
SELECT p.name FROM sf_guard_user u JOIN sf_guard_user_permission up ON up.user_id=u.id JOIN sf_guard_permission p ON p.id=up.permission_id WHERE u.is_active=1 AND u.is_super_admin=1 ORDER BY p.name;
'@
        if (($permissions -join ',') -cne "admin`tadmin,admin,system,user") { throw 'Missing seed permissions' }
        Invoke-Query 'SELECT COUNT(*) FROM information_schema.columns WHERE table_schema=DATABASE(); SELECT COUNT(DISTINCT table_name,index_name) FROM information_schema.statistics WHERE table_schema=DATABASE(); SELECT COUNT(*) FROM language; SELECT COUNT(*) FROM sf_guard_permission;'
        if ((Invoke-Query 'SELECT GROUP_CONCAT(version) FROM migration_version') -ne '0') { throw 'Wrong version' }
        $demo = Invoke-Query @'
SELECT GROUP_CONCAT(CONCAT(p.kind,'-',t.language_id) ORDER BY p.kind,t.language_id)
FROM petition p JOIN petition_text t ON t.petition_id=p.id
JOIN widget w ON w.id=t.widget_id AND w.petition_text_id=t.id AND w.petition_id=p.id AND w.campaign_id=p.campaign_id
WHERE p.status=4 AND t.status=4 AND w.status=4 AND t.title<>'' AND t.body<>''
AND JSON_EXTRACT(w.stylings,'$.type')='embed' AND JSON_EXTRACT(w.stylings,'$.width')='auto';
SELECT CONCAT_WS(',',COUNT(*),SUM(status=1),SUM(status=2 AND verified),SUM(status=3),SUM(status=4),SUM(subscribe))
FROM petition_signing WHERE EXISTS (SELECT 1 FROM petition_signing_search s WHERE s.id=petition_signing.id);
SELECT COUNT(*) FROM contact;
SELECT COUNT(*) FROM pledge_text;
'@
        if (($demo -join '|') -cne '9-de,9-en,10-de,10-en,11-de,11-en,12-de,12-en|30,2,24,2,2,8|2|2') {
            throw "Unexpected demo fixtures: $demo"
        }
        Invoke-Disposable exec -T php php symfony policat:open-actions
        Invoke-Disposable exec -T php php -r @'
require "config/ProjectConfiguration.class.php";
$config = ProjectConfiguration::getApplicationConfiguration("frontend", "prod", false);
$manager = new sfDatabaseManager($config);
[$rows, $styles] = UtilOpenActions::dataChunks();
$actions = array_merge(...$rows);
$kinds = array_column($actions, "kind");
sort($kinds);
if (array_map("count", $rows) !== [2, 2] || implode(",", $kinds) !== "9,10,11,12") {
    throw new RuntimeException("Missing demo actions on the homepage");
}
foreach ($actions as $action) {
    if (str_contains($action["text"], "]()")) {
        throw new RuntimeException("Empty link in the action preview");
    }
    if ($action["counter_value"] != 6 || empty($styles[$action["widget_id"]]["url"])) {
        throw new RuntimeException("Missing demo count or widget URL");
    }
}
'@
        Invoke-Query @'
INSERT INTO campaign(name,created_at,updated_at) VALUES ('Test',NOW(),NOW());
UPDATE petition_signing SET created_at=NOW()-INTERVAL 25 HOUR WHERE status=2 AND subscribe=0;
'@
        Invoke-Disposable exec -T php php symfony policat:signings24
        $counts = Invoke-Query 'SELECT CONCAT(p.cron_signings24,",",w.cron_signings24) FROM petition p JOIN widget w ON w.petition_id=p.id WHERE p.kind=9'
        if (($counts -join '|') -ne '2,1|2,1') { throw 'Unexpected 24-hour totals' }
        $dump = 'export MYSQL_PWD=$(cat /run/secrets/password); mysqldump --skip-comments --no-tablespaces --set-gtid-purged=OFF -upolicat policat'
        Invoke-Disposable exec -T mysql sh -ec "$dump > /tmp/initial.sql"
        Invoke-Disposable cp "$PSScriptRoot/1000000000_version1.php" php:/app/lib/migration/doctrine/
        foreach ($attempt in 1,2) {
            Invoke-Disposable exec -T php php symfony doctrine:migrate --application=frontend --env=prod
            $state = Invoke-Query "SELECT CONCAT_WS(',',version,migration_probe,name) FROM campaign,migration_version WHERE name='Changed'"
            if ($state.Count -ne 1 -or $state -cne '1,42,Changed') { throw "Migration attempt $attempt failed" }
            Invoke-Disposable exec -T mysql sh -ec "$dump > /tmp/after-$attempt.sql"
        }
        Assert-SameDump /tmp/after-1.sql /tmp/after-2.sql 'Second migration changed the database'
        Invoke-Disposable exec -T mysql sh -ec 'MYSQL_PWD=$(cat /run/secrets/password) mysql -upolicat policat < /tmp/initial.sql'
        Invoke-Disposable exec -T mysql sh -ec "$dump > /tmp/restored.sql"
        Assert-SameDump /tmp/initial.sql /tmp/restored.sql 'Restored dump differs'
        "Installation $run passed"
    } finally {
        Invoke-Disposable down -v
    }
}
