# CoreSetu Deployment Guide

## Architecture
- **Frontend** (Next.js) → Cloudflare Pages
- **Backend** (NestJS) → AWS ECS Fargate with ALB

---

## 1. Backend - AWS ECS Deployment

### Prerequisites
- AWS CLI configured (`aws configure`)
- Docker installed & running

### Deploy
```powershell
powershell -ExecutionPolicy Bypass -File deploy/aws/deploy.ps1
```

### Custom Parameters
```powershell
powershell -ExecutionPolicy Bypass -File deploy/aws/deploy.ps1 `
  -Region "ap-south-1" `
  -MongoUri "mongodb+srv://user:pass@cluster.mongodb.net/coreset-app" `
  -JwtSecret "your-secret-here" `
  -CorsOrigins "https://your-frontend.pages.dev"
```

### After Deployment
The script will output your **Backend URL** (ALB DNS). Save it — you need it for the frontend.

### Re-deploy (code update)
Just run the same script again. It will rebuild, push, and force a new deployment.

---

## 2. Frontend - Cloudflare Pages

### Setup in Cloudflare Dashboard

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**

2. Select your GitHub repository

3. Configure Build Settings:
   | Setting | Value |
   |---------|-------|
   | **Framework preset** | Next.js |
   | **Root directory** | `frontend` |
   | **Build command** | `npm install && cd packages/web && npm run build` |
   | **Build output directory** | `packages/web/.next` |

4. Set **Environment Variables**:
   | Variable | Value |
   |----------|-------|
   | `NEXT_PUBLIC_API_URL` | `http://<your-alb-dns>` (from AWS deploy output) |
   | `BACKEND_URL` | `http://<your-alb-dns>` (same as above) |
   | `NODE_VERSION` | `20` |

5. Click **Save and Deploy**

### After Both Are Deployed
Update the backend CORS to allow your Cloudflare Pages domain:
```powershell
powershell -ExecutionPolicy Bypass -File deploy/aws/deploy.ps1 `
  -CorsOrigins "https://your-project.pages.dev,http://localhost:3000"
```

---

## Environment Variables Summary

### Backend (ECS Task Definition)
| Variable | Description |
|----------|-------------|
| `PORT` | Server port (default: 4000) |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Secret for JWT token signing |
| `CORS_ORIGINS` | Comma-separated allowed origins |

### Frontend (Cloudflare Pages)
| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_API_URL` | Backend API URL (ALB DNS) |
| `BACKEND_URL` | Backend URL for server-side API routes |
