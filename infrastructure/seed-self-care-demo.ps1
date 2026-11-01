param(
    [string]$GatewayUrl = 'http://localhost:8079',
    [string]$DemoEmail = 'user2@mindcare.local',
    [string]$Password = 'MindCare@123',
    [string]$DatabaseUser = 'postgres_admin',
    [string]$DatabaseName = 'mindcare_db'
)

$ErrorActionPreference = 'Stop'
$gateway = [Uri]$GatewayUrl
if (-not $gateway.IsLoopback -or $DemoEmail -notmatch '^user[1-9]@mindcare\.local$' -or
    $env:SPRING_PROFILES_ACTIVE -match '(^|[,\s])(prod|production)([,\s]|$)') {
    throw 'Self-care demo seeding requires a loopback gateway and an existing local seed user outside production.'
}

function Invoke-DemoSql([string]$Sql) {
    $result = & docker exec mindcare_postgres psql -X -A -t -v ON_ERROR_STOP=1 -U $DatabaseUser -d $DatabaseName -c $Sql
    if ($LASTEXITCODE -ne 0) { throw 'Self-care demo database operation failed.' }
    return ($result -join "`n").Trim()
}

# The main seed uses the account's email as its stable key. It can preserve an
# existing local demo account ID when PostgreSQL data has been retained.
$userIdText = Invoke-DemoSql @"
SELECT u.id FROM auth_schema.users u JOIN auth_schema.roles r ON r.id=u.role_id
WHERE u.email='$DemoEmail' AND r.name='ROLE_USER' AND u.is_active;
"@
if (-not $userIdText) { throw 'The requested existing ROLE_USER demo account was not found.' }
$demoUserId = ([Guid]$userIdText).ToString()

$login = Invoke-RestMethod -Uri "$GatewayUrl/api/auth/login" -Method Post -ContentType 'application/json' -Body (@{ email=$DemoEmail; password=$Password } | ConvertTo-Json)
$token = if ($login.data.accessToken) { $login.data.accessToken } else { $login.accessToken }
if (-not $token) { throw 'Demo authentication failed.' }
$headers = @{ Authorization="Bearer $token" }
$registryResponse = Invoke-RestMethod -Uri "$GatewayUrl/api/v1/self-care-plans/templates" -Headers $headers
$registry = @($registryResponse)
$plansResponse = Invoke-RestMethod -Uri "$GatewayUrl/api/v1/self-care-plans" -Headers $headers
$plans = @($plansResponse)
$codes = @('STRESS_WHO_V1', 'SLEEP_WELLNESS_V1')
if (@($plans | Where-Object { $_.status -eq 'ACTIVE' -and $_.templateCode -notin $codes }).Count) {
    throw 'This demo user has another active plan. Select an unused local seed user; existing plans will be preserved.'
}
foreach ($code in $codes) {
    if (-not ($registry | Where-Object templateCode -eq $code)) { throw "Missing static template $code." }
}

$countsSql = @"
SELECT json_build_object('plans', (SELECT count(*) FROM emotion_schema.self_care_plans WHERE user_id='$demoUserId'::uuid),
'completions', (SELECT count(*) FROM emotion_schema.self_care_completions c JOIN emotion_schema.self_care_activities a ON a.id=c.activity_id JOIN emotion_schema.self_care_plans p ON p.id=a.plan_id WHERE p.user_id='$demoUserId'::uuid));
"@
$before = Invoke-DemoSql $countsSql | ConvertFrom-Json
$selectedPlans = @{}
foreach ($code in $codes) {
    # Include archived plans in reuse lookup; do not replace their activities/history.
    $existingId = Invoke-DemoSql @"
SELECT id FROM emotion_schema.self_care_plans WHERE user_id='$demoUserId'::uuid AND template_code='$code'
ORDER BY CASE status WHEN 'ACTIVE' THEN 0 WHEN 'PAUSED' THEN 1 ELSE 2 END, created_at, id LIMIT 1;
"@
    if ($existingId) {
        $planId = ([Guid]$existingId).ToString()
        $plan = Invoke-RestMethod -Uri "$GatewayUrl/api/v1/self-care-plans/$planId" -Headers $headers
        $canonical = $registry | Where-Object templateCode -eq $code
        if ($plan.activities.Count -ne $canonical.activities.Count) { throw 'Existing demo plan does not match the registry. Its data will be preserved.' }
        foreach ($activity in $plan.activities) {
            $definition = $canonical.activities | Where-Object activityCode -eq $activity.activityCode
            if (-not $definition -or $activity.targetPerWeek -ne $definition.targetPerWeek -or $activity.completedThisWeek -gt $activity.targetPerWeek) {
                throw 'Existing activity data cannot safely be merged with the demo. Select another local demo user.'
            }
        }
        if ($code -eq 'SLEEP_WELLNESS_V1' -and $plan.completedThisWeek -gt 0.8 * $plan.targetThisWeek) {
            throw 'Existing sleep progress exceeds the demo range. Select another local seed user; completions will be preserved.'
        }
        $selectedPlans[$code] = $plan
    }
}
# Validate both reuse candidates before creating or activating either plan.
foreach ($code in $codes) {
    $plan = $selectedPlans[$code]
    if (-not $plan) {
        $plan = Invoke-RestMethod -Uri "$GatewayUrl/api/v1/self-care-plans/templates/${code}:apply" -Headers $headers -Method Post
    } elseif ($plan.status -ne 'ACTIVE') {
        $plan = Invoke-RestMethod -Uri "$GatewayUrl/api/v1/self-care-plans/$($plan.id)/status" -Headers $headers -Method Patch -ContentType 'application/json' -Body '{"status":"ACTIVE"}'
    }
    $selectedPlans[$code] = $plan
}
$stressId = ([Guid]$selectedPlans['STRESS_WHO_V1'].id).ToString()
$sleepId = ([Guid]$selectedPlans['SLEEP_WELLNESS_V1'].id).ToString()

# Only insert missing dated rows. Targets come from activities created by the
# static registry through the API. UTC matches the backend application Clock.
$sql = @"
WITH calendar AS (
  SELECT (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')::date AS today,
         date_trunc('week', CURRENT_TIMESTAMP AT TIME ZONE 'UTC')::date AS monday
), activity_weeks AS (
  SELECT a.id, a.target_per_week, c.monday AS week_start, c.today AS last_day,
         CASE WHEN p.id='$stressId'::uuid THEN LEAST(a.target_per_week,c.today-c.monday+1)
              ELSE LEAST(GREATEST(1,round(a.target_per_week * 0.65)::int),c.today-c.monday+1) END AS desired
  FROM emotion_schema.self_care_activities a JOIN emotion_schema.self_care_plans p ON p.id=a.plan_id CROSS JOIN calendar c
  WHERE p.user_id='$demoUserId'::uuid AND p.id IN ('$stressId'::uuid,'$sleepId'::uuid) AND p.status='ACTIVE'
  UNION ALL
  SELECT a.id,a.target_per_week,c.monday-7,c.monday-1,a.target_per_week
  FROM emotion_schema.self_care_activities a JOIN emotion_schema.self_care_plans p ON p.id=a.plan_id CROSS JOIN calendar c
  WHERE p.user_id='$demoUserId'::uuid AND p.id='$stressId'::uuid
), missing AS (
  SELECT w.id,(w.week_start+d.day_index)::date AS completed_on,
         row_number() OVER (PARTITION BY w.id,w.week_start ORDER BY d.day_index) AS missing_rank,
         w.desired-(SELECT count(*) FROM emotion_schema.self_care_completions existing WHERE existing.activity_id=w.id AND existing.completed_on BETWEEN w.week_start AND w.last_day) AS needed
  FROM activity_weeks w CROSS JOIN LATERAL generate_series(0,w.last_day-w.week_start) AS d(day_index)
  WHERE NOT EXISTS (SELECT 1 FROM emotion_schema.self_care_completions existing WHERE existing.activity_id=w.id AND existing.completed_on=w.week_start+d.day_index)
)
INSERT INTO emotion_schema.self_care_completions(id,activity_id,completed_on,created_at)
SELECT md5('mindcare-demo-care-' || id::text || '-' || completed_on::text)::uuid,id,completed_on,
       LEAST(CURRENT_TIMESTAMP,(completed_on + time '12:00') AT TIME ZONE 'UTC')
FROM missing WHERE missing_rank<=needed
ON CONFLICT (activity_id,completed_on) DO NOTHING;
"@
$null = Invoke-DemoSql $sql
$after = Invoke-DemoSql $countsSql | ConvertFrom-Json
$verifiedResponse = Invoke-RestMethod -Uri "$GatewayUrl/api/v1/self-care-plans" -Headers $headers
$verified = @($verifiedResponse | Where-Object status -eq 'ACTIVE')
if ($verified.Count -ne 2) { throw 'Expected exactly two active demo plans.' }
foreach ($code in $codes) {
    $plan = $verified | Where-Object templateCode -eq $code
    $progress = [Math]::Round(100 * $plan.completedThisWeek / $plan.targetThisWeek, 1)
    Write-Host "$code : $($plan.completedThisWeek)/$($plan.targetThisWeek) ($progress%)"
    if ($code -eq 'STRESS_WHO_V1' -and $plan.completedThisWeek -lt $plan.targetThisWeek) {
        Write-Warning 'Current week has too few elapsed days for the stress targets. Previous-week stress history is complete; current progress reaches 100% from Friday onward.'
    }
    if ($code -eq 'SLEEP_WELLNESS_V1' -and ($progress -le 0 -or $progress -ge 100)) {
        throw 'Existing sleep completions prevent a safe in-progress demo; no data was deleted.'
    }
}
Write-Host "Demo user: $DemoEmail (ROLE_USER). Rows before/after: plans $($before.plans)/$($after.plans), completions $($before.completions)/$($after.completions)."
