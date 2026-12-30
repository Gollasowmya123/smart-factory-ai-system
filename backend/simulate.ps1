$baseUrl = "https://smart-factory-ai-system-1.onrender.com"

$email = Read-Host "Enter your registered email"
$password = Read-Host "Enter your password" -AsSecureString

$credential = New-Object System.Management.Automation.PSCredential($email, $password)
$plainPassword = $credential.GetNetworkCredential().Password

try {
    $login = Invoke-RestMethod `
        -Uri "$baseUrl/auth/login" `
        -Method Post `
        -ContentType "application/json" `
        -Body (@{
            email = $email
            password = $plainPassword
        } | ConvertTo-Json)

    $headers = @{
        Authorization = "Bearer $($login.access_token)"
    }

    Write-Host "Login successful!" -ForegroundColor Green

    $endTime = (Get-Date).AddMinutes(5)

    while ((Get-Date) -lt $endTime) {
        foreach ($machineId in 1..4) {
            $temperature = Get-Random -Minimum 45 -Maximum 101
            $healthScore = Get-Random -Minimum 40 -Maximum 101

            $body = @{
                machine_id = $machineId
                temperature = $temperature
                health_score = $healthScore
            } | ConvertTo-Json

            Invoke-RestMethod `
                -Uri "$baseUrl/simulate-sensors" `
                -Method Post `
                -Headers $headers `
                -ContentType "application/json" `
                -Body $body | Out-Null

            Write-Host "Machine $machineId | Temp: $temperature C | Health: $healthScore%" -ForegroundColor Green
        }

        $remaining = ($endTime - (Get-Date)).TotalSeconds

        if ($remaining -gt 0) {
            Start-Sleep -Seconds ([Math]::Min(30, $remaining))
        }
    }

    Write-Host "5-minute simulation completed!" -ForegroundColor Green
}
catch {
    Write-Host "Simulation failed: $_" -ForegroundColor Red
}
