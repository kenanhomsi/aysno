# Web Deployment Guide for Expo

This guide covers deploying your React Native web app to Expo hosting.

## Prerequisites

1. **Expo Account**: Make sure you have an Expo account (create one at https://expo.dev)
2. **EAS CLI**: Already installed ✅
3. **Login to Expo**: Run `npx expo login` or `eas login`

## Deployment Methods

### Method 1: Using EAS Deploy (Recommended for Expo Hosting)

**Note**: `expo publish` is deprecated. Use `eas deploy` for deploying web apps to Expo Hosting.

#### Steps:

1. **Login to EAS** (if not already logged in):
   ```bash
   eas login
   ```
   Or if you're using Expo CLI:
   ```bash
   npx expo login
   ```

2. **Build the web app**:
   ```bash
   npm run build:web
   ```
   This creates a `web-build` folder with static files.

3. **Deploy to Expo using EAS Deploy**:
   
   For preview deployment:
   ```bash
   eas deploy
   ```
   Or use the script:
   ```bash
   npm run deploy:expo
   ```
   
   For production deployment:
   ```bash
   eas deploy --prod
   ```
   Or use the script:
   ```bash
   npm run deploy:prod
   ```

4. **Access your app**:
   - Check your Expo dashboard for the deployment URL
   - Your app will be available at: `my-app-ts--xxx.expo.app` (check your Expo dashboard)
   - You can also view it at: `https://expo.dev/@kenanhomsi/my-app-ts`

### Method 2: Using EAS Hosting (Alternative)

For static web hosting, you can also use EAS Hosting which provides dedicated hosting URLs.

#### Steps:

1. **Login to EAS**:
   ```bash
   eas login
   ```

2. **Build the web app**:
   ```bash
   npm run build:web
   ```

3. **Deploy using EAS Hosting** (if configured):
   - Go to your Expo dashboard → Deploy section
   - Upload the `web-build` folder or use the EAS CLI

### Method 3: Export Static Files and Deploy Manually

This method exports static files that you can deploy to any hosting service.

#### Steps:

1. **Build the web app**:
   ```bash
   npm run build:web
   ```
   This creates a `web-build` folder.

2. **Deploy the `web-build` folder** to your preferred hosting service:
   - **Vercel**: `npx vercel --prod`
   - **Netlify**: `npx netlify deploy --prod --dir=web-build`
   - **GitHub Pages**: Already configured in your `deploy` script
   - **Any static hosting**: Upload the `web-build` folder contents

## Important Notes

1. **Base URL Configuration**: 
   - **For Expo Hosting**: Use `"baseUrl": "/"` (root path) ✅ Currently configured
   - **For GitHub Pages**: Use `"baseUrl": "/aysno"` (subpath matching your repo)
   - **How to determine**: 
     - If your app URL is `my-app-ts--xxx.expo.app` → baseUrl should be `/`
     - If your app URL is `username.github.io/repo-name` → baseUrl should be `/repo-name`

2. **Environment Variables**: If you're using environment variables (like Supabase keys), make sure they're set in:
   - `.env` file for local development
   - EAS environment variables for EAS builds
   - Your hosting service's environment variables for static hosting

3. **Build Output**: The `web-build` folder contains:
   - `index.html` - Main HTML file
   - `_expo/` - Expo runtime files
   - Static assets (JS, CSS, images)

## Quick Commands Reference

```bash
# Build web app
npm run build:web

# Deploy to Expo using EAS Deploy (preview)
npm run deploy:expo

# Deploy to Expo using EAS Deploy (production)
npm run deploy:prod

# Deploy to GitHub Pages (already configured)
npm run deploy
```

## Troubleshooting

1. **Build fails**: Make sure all dependencies are installed (`npm install`)
2. **Deploy fails**: 
   - Check that you're logged in (`eas whoami` or `npx expo whoami`)
   - Make sure EAS CLI is installed (`npm install -g eas-cli`)
   - If you see "expo publish is not supported", use `eas deploy` instead
   - Make sure you've built the web app first (`npm run build:web`)
3. **App not loading**: Verify the `baseUrl` in `app.json` matches your deployment path
4. **Environment variables missing**: Set them in your hosting service or EAS dashboard

