# Vercel Deployment Guide

## Required Environment Variables

You need to add these **2 environment variables** to your Vercel project:

### 1. `NEXT_PUBLIC_SUPABASE_URL`
- **Description**: Your Supabase project URL
- **Where to find it**: Supabase Dashboard → Settings → API → Project URL
- **Example**: `https://xxxxxxxxxxxxx.supabase.co`

### 2. `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- **Description**: Your Supabase anonymous/public key
- **Where to find it**: Supabase Dashboard → Settings → API → Project API keys → `anon` `public`
- **Example**: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`

## Deployment Steps

### Option 1: Deploy via Vercel Dashboard

1. **Push your code to GitHub/GitLab/Bitbucket**
   ```bash
   git add .
   git commit -m "Ready for deployment"
   git push origin main
   ```

2. **Go to [vercel.com](https://vercel.com)** and sign in

3. **Click "Add New Project"**

4. **Import your repository**

5. **Configure Environment Variables:**
   - Click "Environment Variables"
   - Add `NEXT_PUBLIC_SUPABASE_URL` with your Supabase URL
   - Add `NEXT_PUBLIC_SUPABASE_ANON_KEY` with your Supabase anon key
   - Make sure to add them for **Production**, **Preview**, and **Development** environments

6. **Click "Deploy"**

### Option 2: Deploy via Vercel CLI

1. **Install Vercel CLI** (if not already installed):
   ```bash
   npm i -g vercel
   ```

2. **Login to Vercel:**
   ```bash
   vercel login
   ```

3. **Deploy:**
   ```bash
   vercel
   ```

4. **Add environment variables:**
   ```bash
   vercel env add NEXT_PUBLIC_SUPABASE_URL
   vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY
   ```

5. **Redeploy with environment variables:**
   ```bash
   vercel --prod
   ```

## Post-Deployment Checklist

- [ ] Verify environment variables are set correctly
- [ ] Test login/signup functionality
- [ ] Test note creation and editing
- [ ] Test offline functionality (PWA)
- [ ] Verify service worker is registered
- [ ] Test on mobile device (install as PWA)

## Important Notes

- Both variables use the `NEXT_PUBLIC_` prefix, which means they're exposed to the browser. This is safe for Supabase anon keys as they're meant to be public.
- Make sure your Supabase project has the correct RLS (Row Level Security) policies set up
- The service worker requires HTTPS, which Vercel provides automatically
- After deployment, update your Supabase project's allowed redirect URLs to include your Vercel domain

## Supabase Redirect URLs

After deployment, add your Vercel URL to Supabase:

1. Go to Supabase Dashboard → Authentication → URL Configuration
2. Add your Vercel URL to "Redirect URLs":
   - `https://your-project.vercel.app/auth/callback`
   - `https://your-project.vercel.app/**` (for all routes)

## Troubleshooting

- **Build fails**: Check that all environment variables are set
- **Auth not working**: Verify redirect URLs in Supabase match your Vercel domain
- **Service worker not working**: Ensure you're accessing via HTTPS (Vercel provides this automatically)

