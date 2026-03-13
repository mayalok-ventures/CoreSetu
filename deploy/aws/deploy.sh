#!/bin/bash
# CoreSetu Backend - AWS ECS Fargate Deployment Script (Linux/Bash)
# Usage: bash deploy/aws/deploy.sh

set -e

# ============================================================
# CONFIGURATION - Edit these values before running
# ============================================================
REGION="ap-south-1"
CLUSTER_NAME="coreset-cluster"
SERVICE_NAME="coreset-core-api-service"
REPO_NAME="coreset-core-api"

MONGO_URI="mongodb+srv://mayalokventures_db_user:mflica2026kps@cluster0.j988j68.mongodb.net/coreset-app"
JWT_SECRET="5d933696f65dd7d90d8f84ef6d3c5fc1c17a5808b048a5eede784828a9ff1476"
CORS_ORIGINS="https://coresetu.com,https://coresetu.pages.dev,http://localhost:3000"
GOOGLE_CLIENT_ID="6750906250-dtin51q0uodgp9rirad69far0p7md50e.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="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"
FRONTEND_URL="https://coresetu.com"

echo ""
echo "========================================"
echo "  CoreSetu ECS Fargate Deployment"
echo "========================================"
echo ""

# Step 1: Verify AWS credentials
echo "[1/10] Checking AWS credentials..."
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
echo "  Account: $ACCOUNT_ID | Region: $REGION"
IMAGE_URI="$ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com/$REPO_NAME:latest"

# Step 2: Create ECR Repository
echo "[2/10] Creating ECR Repository..."
if aws ecr describe-repositories --repository-names "$REPO_NAME" --region "$REGION" > /dev/null 2>&1; then
    echo "  ECR repo '$REPO_NAME' already exists."
else
    aws ecr create-repository --repository-name "$REPO_NAME" --region "$REGION" --image-scanning-configuration scanOnPush=true > /dev/null
    echo "  ECR repo '$REPO_NAME' created."
fi

# Step 3: Build Docker Image
echo "[3/10] Building Docker Image..."
cd backend/core-api
docker build -t "$REPO_NAME:latest" .
cd ../..
echo "  Docker image built."

# Step 4: Login to ECR & Push Image
echo "[4/10] Pushing Image to ECR..."
aws ecr get-login-password --region "$REGION" | docker login --username AWS --password-stdin "$ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com"
docker tag "$REPO_NAME:latest" "$IMAGE_URI"
docker push "$IMAGE_URI"
echo "  Image pushed: $IMAGE_URI"

# Step 5: Create CloudWatch Log Group
echo "[5/10] Creating CloudWatch Log Group..."
aws logs create-log-group --log-group-name "/ecs/coreset-core-api" --region "$REGION" 2>/dev/null || true
echo "  Log group ready."

# Step 6: Create IAM Execution Role
echo "[6/10] Setting up IAM Execution Role..."
ROLE_NAME="ecsTaskExecutionRole"
if aws iam get-role --role-name "$ROLE_NAME" > /dev/null 2>&1; then
    echo "  IAM role already exists."
else
    cat > /tmp/trust-policy.json << 'EOF'
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Service": "ecs-tasks.amazonaws.com" },
    "Action": "sts:AssumeRole"
  }]
}
EOF
    aws iam create-role --role-name "$ROLE_NAME" --assume-role-policy-document file:///tmp/trust-policy.json > /dev/null
    aws iam attach-role-policy --role-name "$ROLE_NAME" --policy-arn "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy" > /dev/null
    rm /tmp/trust-policy.json
    echo "  IAM role created."
fi
EXECUTION_ROLE_ARN=$(aws iam get-role --role-name "$ROLE_NAME" --query "Role.Arn" --output text)

# Step 7: Create ECS Cluster
echo "[7/10] Creating ECS Cluster..."
EXISTING_CLUSTER=$(aws ecs describe-clusters --clusters "$CLUSTER_NAME" --region "$REGION" --query "clusters[?status=='ACTIVE'].clusterName" --output text 2>/dev/null || true)
if [ "$EXISTING_CLUSTER" = "$CLUSTER_NAME" ]; then
    echo "  Cluster '$CLUSTER_NAME' already exists."
else
    aws ecs create-cluster --cluster-name "$CLUSTER_NAME" --region "$REGION" > /dev/null
    echo "  Cluster '$CLUSTER_NAME' created."
fi

# Step 8: Get Default VPC & Subnets, Create Security Groups & ALB
echo "[8/10] Getting VPC & Network Info..."
VPC_ID=$(aws ec2 describe-vpcs --filters "Name=isDefault,Values=true" --region "$REGION" --query "Vpcs[0].VpcId" --output text)
SUBNETS=$(aws ec2 describe-subnets --filters "Name=vpc-id,Values=$VPC_ID" --region "$REGION" --query "Subnets[*].SubnetId" --output text | tr '\t' ',')
echo "  VPC: $VPC_ID"

# ALB Security Group
ALB_SG_NAME="coreset-alb-sg"
ALB_SG_ID=$(aws ec2 describe-security-groups --filters "Name=group-name,Values=$ALB_SG_NAME" "Name=vpc-id,Values=$VPC_ID" --region "$REGION" --query "SecurityGroups[0].GroupId" --output text 2>/dev/null || echo "None")
if [ "$ALB_SG_ID" = "None" ] || [ -z "$ALB_SG_ID" ]; then
    ALB_SG_ID=$(aws ec2 create-security-group --group-name "$ALB_SG_NAME" --description "ALB Security Group for CoreSetu" --vpc-id "$VPC_ID" --region "$REGION" --query "GroupId" --output text)
    aws ec2 authorize-security-group-ingress --group-id "$ALB_SG_ID" --protocol tcp --port 80 --cidr 0.0.0.0/0 --region "$REGION" > /dev/null
    aws ec2 authorize-security-group-ingress --group-id "$ALB_SG_ID" --protocol tcp --port 443 --cidr 0.0.0.0/0 --region "$REGION" > /dev/null
fi
echo "  ALB SG: $ALB_SG_ID"

# ECS Security Group
ECS_SG_NAME="coreset-ecs-sg"
ECS_SG_ID=$(aws ec2 describe-security-groups --filters "Name=group-name,Values=$ECS_SG_NAME" "Name=vpc-id,Values=$VPC_ID" --region "$REGION" --query "SecurityGroups[0].GroupId" --output text 2>/dev/null || echo "None")
if [ "$ECS_SG_ID" = "None" ] || [ -z "$ECS_SG_ID" ]; then
    ECS_SG_ID=$(aws ec2 create-security-group --group-name "$ECS_SG_NAME" --description "ECS Tasks Security Group for CoreSetu" --vpc-id "$VPC_ID" --region "$REGION" --query "GroupId" --output text)
    aws ec2 authorize-security-group-ingress --group-id "$ECS_SG_ID" --protocol tcp --port 4000 --source-group "$ALB_SG_ID" --region "$REGION" > /dev/null
fi
echo "  ECS SG: $ECS_SG_ID"

# Step 9: Create ALB, Target Group, Listener
echo "[9/10] Creating Application Load Balancer..."
SUBNET_ARGS=$(echo "$SUBNETS" | tr ',' ' ')
ALB_ARN=$(aws elbv2 describe-load-balancers --names "coreset-api-alb" --region "$REGION" --query "LoadBalancers[0].LoadBalancerArn" --output text 2>/dev/null || echo "None")
if [ "$ALB_ARN" = "None" ] || [ -z "$ALB_ARN" ]; then
    ALB_ARN=$(aws elbv2 create-load-balancer --name "coreset-api-alb" --subnets $SUBNET_ARGS --security-groups "$ALB_SG_ID" --scheme internet-facing --type application --region "$REGION" --query "LoadBalancers[0].LoadBalancerArn" --output text)
    echo "  ALB created."
else
    echo "  ALB already exists."
fi

# Target Group
TG_ARN=$(aws elbv2 describe-target-groups --names "coreset-api-tg" --region "$REGION" --query "TargetGroups[0].TargetGroupArn" --output text 2>/dev/null || echo "None")
if [ "$TG_ARN" = "None" ] || [ -z "$TG_ARN" ]; then
    TG_ARN=$(aws elbv2 create-target-group --name "coreset-api-tg" --protocol HTTP --port 4000 --vpc-id "$VPC_ID" --target-type ip --health-check-path "/health" --health-check-interval-seconds 30 --healthy-threshold-count 2 --region "$REGION" --query "TargetGroups[0].TargetGroupArn" --output text)
    echo "  Target Group created."
else
    echo "  Target Group already exists."
fi

# Listener
LISTENER_ARN=$(aws elbv2 describe-listeners --load-balancer-arn "$ALB_ARN" --region "$REGION" --query "Listeners[0].ListenerArn" --output text 2>/dev/null || echo "None")
if [ "$LISTENER_ARN" = "None" ] || [ -z "$LISTENER_ARN" ]; then
    aws elbv2 create-listener --load-balancer-arn "$ALB_ARN" --protocol HTTP --port 80 --default-actions "Type=forward,TargetGroupArn=$TG_ARN" --region "$REGION" > /dev/null
    echo "  Listener created."
else
    echo "  Listener already exists."
fi

ALB_DNS=$(aws elbv2 describe-load-balancers --load-balancer-arns "$ALB_ARN" --region "$REGION" --query "LoadBalancers[0].DNSName" --output text 2>/dev/null || echo "")

# Step 10: Register Task Definition & Create/Update Service
echo "[10/10] Registering Task Definition & Creating Service..."

# Generate resolved task definition
TASK_DEF=$(cat deploy/aws/task-definition.json)
TASK_DEF=$(echo "$TASK_DEF" | sed "s|__EXECUTION_ROLE_ARN__|$EXECUTION_ROLE_ARN|g")
TASK_DEF=$(echo "$TASK_DEF" | sed "s|__IMAGE_URI__|$IMAGE_URI|g")
TASK_DEF=$(echo "$TASK_DEF" | sed "s|__MONGODB_URI__|$MONGO_URI|g")
TASK_DEF=$(echo "$TASK_DEF" | sed "s|__JWT_SECRET__|$JWT_SECRET|g")
TASK_DEF=$(echo "$TASK_DEF" | sed "s|__CORS_ORIGINS__|$CORS_ORIGINS|g")
TASK_DEF=$(echo "$TASK_DEF" | sed "s|__GOOGLE_CLIENT_ID__|$GOOGLE_CLIENT_ID|g")
TASK_DEF=$(echo "$TASK_DEF" | sed "s|__GOOGLE_CLIENT_SECRET__|$GOOGLE_CLIENT_SECRET|g")
TASK_DEF=$(echo "$TASK_DEF" | sed "s|__GOOGLE_CALLBACK_URL__|$FRONTEND_URL/auth/callback|g")
TASK_DEF=$(echo "$TASK_DEF" | sed "s|__FRONTEND_URL__|$FRONTEND_URL|g")
TASK_DEF=$(echo "$TASK_DEF" | sed "s|__REGION__|$REGION|g")

echo "$TASK_DEF" > /tmp/coreset-task-def.json
aws ecs register-task-definition --cli-input-json file:///tmp/coreset-task-def.json --region "$REGION" > /dev/null
rm -f /tmp/coreset-task-def.json
echo "  Task definition registered."

# Create or Update Service
EXISTING_SERVICE=$(aws ecs describe-services --cluster "$CLUSTER_NAME" --services "$SERVICE_NAME" --region "$REGION" --query "services[?status=='ACTIVE'].serviceName" --output text 2>/dev/null || echo "")
if [ "$EXISTING_SERVICE" = "$SERVICE_NAME" ]; then
    aws ecs update-service --cluster "$CLUSTER_NAME" --service "$SERVICE_NAME" --task-definition "coreset-core-api" --force-new-deployment --region "$REGION" > /dev/null
    echo "  Service updated with new deployment."
else
    aws ecs create-service \
        --cluster "$CLUSTER_NAME" \
        --service-name "$SERVICE_NAME" \
        --task-definition "coreset-core-api" \
        --desired-count 1 \
        --launch-type FARGATE \
        --network-configuration "awsvpcConfiguration={subnets=[$SUBNETS],securityGroups=[$ECS_SG_ID],assignPublicIp=ENABLED}" \
        --load-balancers "targetGroupArn=$TG_ARN,containerName=coreset-core-api,containerPort=4000" \
        --region "$REGION" > /dev/null
    echo "  Service created."
fi

echo ""
echo "========================================"
echo "  DEPLOYMENT COMPLETE!"
echo "========================================"
if [ -n "$ALB_DNS" ] && [ "$ALB_DNS" != "None" ]; then
    echo ""
    echo "  Backend URL: http://$ALB_DNS"
    echo "  Set NEXT_PUBLIC_API_URL=http://$ALB_DNS in Cloudflare Pages env vars"
else
    echo ""
    echo "  ALB not available. Check AWS Console for task public IP."
    echo "  ECS -> Cluster -> Service -> Task -> Public IP"
fi
echo ""
echo "  To update later, just re-run this script!"
