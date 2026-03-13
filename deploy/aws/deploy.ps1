# CoreSetu Backend - AWS ECS Fargate Deployment Script
# Run: powershell -ExecutionPolicy Bypass -File deploy/aws/deploy.ps1

param(
    [string]$Region = "ap-south-1",
    [string]$MongoUri = "mongodb+srv://mayalokventures_db_user:mflica2026kps@cluster0.j988j68.mongodb.net/coreset-app",
    [string]$JwtSecret = "5d933696f65dd7d90d8f84ef6d3c5fc1c17a5808b048a5eede784828a9ff1476",
    [string]$CorsOrigins = "https://coresetu.com,https://coresetu.pages.dev,http://localhost:3000",
    [string]$GoogleClientId = "6750906250-dtin51q0uodgp9rirad69far0p7md50e.apps.googleusercontent.com",
    [string]$GoogleClientSecret = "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",
    [string]$FrontendUrl = "https://coresetu.com",
    [string]$ClusterName = "coreset-cluster",
    [string]$ServiceName = "coreset-core-api-service",
    [string]$RepoName = "coreset-core-api"
)

$ErrorActionPreference = "Continue"

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  CoreSetu ECS Fargate Deployment" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

# Step 1: Get AWS Account ID
Write-Host "[1/10] Getting AWS Account Info..." -ForegroundColor Yellow
$AccountId = (aws sts get-caller-identity --query Account --output text 2>&1)
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: AWS credentials not configured. Run 'aws configure' first." -ForegroundColor Red
    exit 1
}
Write-Host "  Account: $AccountId | Region: $Region" -ForegroundColor Green
$ImageUri = "$AccountId.dkr.ecr.$Region.amazonaws.com/${RepoName}:latest"

# Step 2: Create ECR Repository
Write-Host "[2/10] Creating ECR Repository..." -ForegroundColor Yellow
aws ecr describe-repositories --repository-names $RepoName --region $Region 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) {
    aws ecr create-repository --repository-name $RepoName --region $Region --image-scanning-configuration scanOnPush=true | Out-Null
    Write-Host "  ECR repo '$RepoName' created." -ForegroundColor Green
} else {
    Write-Host "  ECR repo '$RepoName' already exists." -ForegroundColor Green
}

# Step 3: Build Docker Image
Write-Host "[3/10] Building Docker Image..." -ForegroundColor Yellow
Push-Location "backend/core-api"
docker build -t "${RepoName}:latest" .
if ($LASTEXITCODE -ne 0) { Write-Host "Docker build failed!" -ForegroundColor Red; Pop-Location; exit 1 }
Pop-Location
Write-Host "  Docker image built." -ForegroundColor Green

# Step 4: Login to ECR & Push Image
Write-Host "[4/10] Pushing Image to ECR..." -ForegroundColor Yellow
$loginCmd = aws ecr get-login-password --region $Region
$loginCmd | docker login --username AWS --password-stdin "$AccountId.dkr.ecr.$Region.amazonaws.com"
docker tag "${RepoName}:latest" $ImageUri
docker push $ImageUri
Write-Host "  Image pushed: $ImageUri" -ForegroundColor Green

# Step 5: Create CloudWatch Log Group
Write-Host "[5/10] Creating CloudWatch Log Group..." -ForegroundColor Yellow
aws logs create-log-group --log-group-name "/ecs/coreset-core-api" --region $Region 2>$null
Write-Host "  Log group ready." -ForegroundColor Green

# Step 6: Create IAM Execution Role
Write-Host "[6/10] Setting up IAM Execution Role..." -ForegroundColor Yellow
$RoleName = "ecsTaskExecutionRole"
aws iam get-role --role-name $RoleName 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) {
    $trustPolicy = @'
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Service": "ecs-tasks.amazonaws.com" },
    "Action": "sts:AssumeRole"
  }]
}
'@
    $trustPolicy | Out-File -FilePath "$env:TEMP\trust-policy.json" -Encoding utf8
    aws iam create-role --role-name $RoleName --assume-role-policy-document "file://$env:TEMP\trust-policy.json" | Out-Null
    aws iam attach-role-policy --role-name $RoleName --policy-arn "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy" | Out-Null
    Remove-Item "$env:TEMP\trust-policy.json"
    Write-Host "  IAM role created." -ForegroundColor Green
} else {
    Write-Host "  IAM role already exists." -ForegroundColor Green
}
$ExecutionRoleArn = (aws iam get-role --role-name $RoleName --query "Role.Arn" --output text)

# Step 7: Create ECS Cluster
Write-Host "[7/10] Creating ECS Cluster..." -ForegroundColor Yellow
$existingCluster = aws ecs describe-clusters --clusters $ClusterName --region $Region --query "clusters[?status=='ACTIVE'].clusterName" --output text 2>&1
if ($existingCluster -ne $ClusterName) {
    aws ecs create-cluster --cluster-name $ClusterName --region $Region | Out-Null
    Write-Host "  Cluster '$ClusterName' created." -ForegroundColor Green
} else {
    Write-Host "  Cluster '$ClusterName' already exists." -ForegroundColor Green
}

# Step 8: Get Default VPC & Subnets
Write-Host "[8/10] Getting VPC & Network Info..." -ForegroundColor Yellow
$VpcId = (aws ec2 describe-vpcs --filters "Name=isDefault,Values=true" --region $Region --query "Vpcs[0].VpcId" --output text)
$Subnets = (aws ec2 describe-subnets --filters "Name=vpc-id,Values=$VpcId" --region $Region --query "Subnets[*].SubnetId" --output text) -replace "`t", ","
Write-Host "  VPC: $VpcId" -ForegroundColor Green

# Create Security Group for ALB
$AlbSgName = "coreset-alb-sg"
$AlbSgId = (aws ec2 describe-security-groups --filters "Name=group-name,Values=$AlbSgName" "Name=vpc-id,Values=$VpcId" --region $Region --query "SecurityGroups[0].GroupId" --output text 2>$null)
if ($AlbSgId -eq "None" -or [string]::IsNullOrEmpty($AlbSgId)) {
    $AlbSgId = (aws ec2 create-security-group --group-name $AlbSgName --description "ALB Security Group for CoreSetu" --vpc-id $VpcId --region $Region --query "GroupId" --output text)
    aws ec2 authorize-security-group-ingress --group-id $AlbSgId --protocol tcp --port 80 --cidr 0.0.0.0/0 --region $Region | Out-Null
    aws ec2 authorize-security-group-ingress --group-id $AlbSgId --protocol tcp --port 443 --cidr 0.0.0.0/0 --region $Region | Out-Null
}
Write-Host "  ALB SG: $AlbSgId" -ForegroundColor Green

# Create Security Group for ECS Tasks
$EcsSgName = "coreset-ecs-sg"
$EcsSgId = (aws ec2 describe-security-groups --filters "Name=group-name,Values=$EcsSgName" "Name=vpc-id,Values=$VpcId" --region $Region --query "SecurityGroups[0].GroupId" --output text 2>$null)
if ($EcsSgId -eq "None" -or [string]::IsNullOrEmpty($EcsSgId)) {
    $EcsSgId = (aws ec2 create-security-group --group-name $EcsSgName --description "ECS Tasks Security Group for CoreSetu" --vpc-id $VpcId --region $Region --query "GroupId" --output text)
    aws ec2 authorize-security-group-ingress --group-id $EcsSgId --protocol tcp --port 4000 --source-group $AlbSgId --region $Region | Out-Null
}
Write-Host "  ECS SG: $EcsSgId" -ForegroundColor Green

# Create ALB
Write-Host "[9/10] Creating Application Load Balancer..." -ForegroundColor Yellow
$SubnetList = $Subnets -split ","
$AlbArn = (aws elbv2 describe-load-balancers --names "coreset-api-alb" --region $Region --query "LoadBalancers[0].LoadBalancerArn" --output text 2>$null)
if ($LASTEXITCODE -ne 0 -or $AlbArn -eq "None" -or [string]::IsNullOrEmpty($AlbArn)) {
    $AlbArn = (aws elbv2 create-load-balancer --name "coreset-api-alb" --subnets $SubnetList --security-groups $AlbSgId --scheme internet-facing --type application --region $Region --query "LoadBalancers[0].LoadBalancerArn" --output text)
    Write-Host "  ALB created." -ForegroundColor Green
} else {
    Write-Host "  ALB already exists." -ForegroundColor Green
}

# Create Target Group
$TgArn = (aws elbv2 describe-target-groups --names "coreset-api-tg" --region $Region --query "TargetGroups[0].TargetGroupArn" --output text 2>$null)
if ($LASTEXITCODE -ne 0 -or $TgArn -eq "None" -or [string]::IsNullOrEmpty($TgArn)) {
    $TgArn = (aws elbv2 create-target-group --name "coreset-api-tg" --protocol HTTP --port 4000 --vpc-id $VpcId --target-type ip --health-check-path "/health" --health-check-interval-seconds 30 --healthy-threshold-count 2 --region $Region --query "TargetGroups[0].TargetGroupArn" --output text)
    Write-Host "  Target Group created." -ForegroundColor Green
} else {
    Write-Host "  Target Group already exists." -ForegroundColor Green
}

# Create Listener
$ListenerArn = (aws elbv2 describe-listeners --load-balancer-arn $AlbArn --region $Region --query "Listeners[0].ListenerArn" --output text 2>$null)
if ($ListenerArn -eq "None" -or [string]::IsNullOrEmpty($ListenerArn)) {
    aws elbv2 create-listener --load-balancer-arn $AlbArn --protocol HTTP --port 80 --default-actions "Type=forward,TargetGroupArn=$TgArn" --region $Region | Out-Null
    Write-Host "  Listener created." -ForegroundColor Green
} else {
    Write-Host "  Listener already exists." -ForegroundColor Green
}

$AlbDns = $null
if ($AlbArn -and $AlbArn -ne "None") {
    $AlbDns = (aws elbv2 describe-load-balancers --load-balancer-arns $AlbArn --region $Region --query "LoadBalancers[0].DNSName" --output text 2>$null)
}

# Step 9: Register Task Definition
Write-Host "[10/10] Registering Task Definition & Creating Service..." -ForegroundColor Yellow
$taskDefJson = Get-Content "deploy/aws/task-definition.json" -Raw
$taskDefJson = $taskDefJson -replace "__EXECUTION_ROLE_ARN__", $ExecutionRoleArn
$taskDefJson = $taskDefJson -replace "__IMAGE_URI__", $ImageUri
$taskDefJson = $taskDefJson -replace "__MONGODB_URI__", $MongoUri
$taskDefJson = $taskDefJson -replace "__JWT_SECRET__", $JwtSecret
$taskDefJson = $taskDefJson -replace "__CORS_ORIGINS__", $CorsOrigins
$taskDefJson = $taskDefJson -replace "__GOOGLE_CLIENT_ID__", $GoogleClientId
$taskDefJson = $taskDefJson -replace "__GOOGLE_CLIENT_SECRET__", $GoogleClientSecret
$taskDefJson = $taskDefJson -replace "__GOOGLE_CALLBACK_URL__", "$FrontendUrl/auth/callback"
$taskDefJson = $taskDefJson -replace "__FRONTEND_URL__", $FrontendUrl
$taskDefJson = $taskDefJson -replace "__REGION__", $Region
# Write to C:\temp so AWS CLI on Windows accepts the file path (file://C:/temp/...)
if (-not (Test-Path "C:\temp")) { New-Item -ItemType Directory -Path "C:\temp" -Force | Out-Null }
$taskDefFile = "C:\temp\coreset-task-def.json"
$utf8NoBom = New-Object System.Text.UTF8Encoding $false
[System.IO.File]::WriteAllText($taskDefFile, $taskDefJson, $utf8NoBom)
$fileUri = "file://$($taskDefFile -replace '\\', '/')"
cmd /c "aws ecs register-task-definition --cli-input-json $fileUri --region $Region" 2>&1
if ($LASTEXITCODE -ne 0) { Write-Host "  WARNING: Task definition registration had an error. Check above." -ForegroundColor Yellow }
Remove-Item $taskDefFile -ErrorAction SilentlyContinue
Write-Host "  Task definition registered." -ForegroundColor Green

# Create or Update Service
$existingService = aws ecs describe-services --cluster $ClusterName --services $ServiceName --region $Region --query "services[?status=='ACTIVE'].serviceName" --output text 2>&1
if ($existingService -eq $ServiceName) {
    aws ecs update-service --cluster $ClusterName --service $ServiceName --task-definition "coreset-core-api" --force-new-deployment --region $Region | Out-Null
    Write-Host "  Service updated with new deployment." -ForegroundColor Green
} else {
    $networkConfig = "awsvpcConfiguration={subnets=[$Subnets],securityGroups=[$EcsSgId],assignPublicIp=ENABLED}"
    aws ecs create-service `
        --cluster $ClusterName `
        --service-name $ServiceName `
        --task-definition "coreset-core-api" `
        --desired-count 1 `
        --launch-type FARGATE `
        --network-configuration $networkConfig `
        --load-balancers "targetGroupArn=$TgArn,containerName=coreset-core-api,containerPort=4000" `
        --region $Region | Out-Null
    Write-Host "  Service created." -ForegroundColor Green
}

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  DEPLOYMENT COMPLETE!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
if ($AlbDns) {
    Write-Host "`n  Backend URL: http://$AlbDns" -ForegroundColor White
    Write-Host "  Set NEXT_PUBLIC_API_URL=http://$AlbDns in Cloudflare Pages env vars" -ForegroundColor White
} else {
    Write-Host "`n  ALB not available. Use ECS task public IP as backend URL." -ForegroundColor Yellow
    Write-Host "  To get it: AWS Console -> ECS -> Cluster -> Service -> Task -> Public IP" -ForegroundColor Yellow
    Write-Host "  Then set NEXT_PUBLIC_API_URL=http://<task-public-ip>:4000 in Cloudflare" -ForegroundColor White
}
Write-Host "`n  To update later, just re-run this script!" -ForegroundColor Yellow
