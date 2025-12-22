# Web Build & Deploy Guide for Expo

A quick reference guide for building and deploying your React Native web app to Expo Hosting.

## Prerequisites Checklist

Before deploying, ensure you have:

- ✅ Expo account (https://expo.dev)
- ✅ EAS CLI installed globally: `npm install -g eas-cli`
- ✅ Logged in to EAS: `eas login` or `npx expo login`
- ✅ All dependencies installed: `npm install`

## Quick Deployment Steps

### Step 1: Build the Web App

Build your web app to create static files:

```bash
npm run build:web
```

This command:
- Exports your app for web platform
- Creates a `web-build` folder with all static files
- Bundles all assets, JavaScript, and CSS

**Expected output:**
- `web-build/` folder created
- `web-build/index.html` - Main HTML file
- `web-build/_expo/` - Expo runtime files
- All static assets (images, fonts, etc.)

### Step 2: Deploy to Expo

#### Option A: Preview Deployment (Recommended for testing)

```bash
npm run deploy:expo
```

Or directly:
```bash
eas deploy --export-dir web-build
```

#### Option B: Production Deployment

```bash
npm run deploy:prod
```

Or directly:
```bash
eas deploy --prod --export-dir web-build
```

### Step 3: Access Your App

After deployment, you'll see:
- **Deployment URL**: `https://my-app-ts--xxxxx.expo.app`
- **Dashboard**: Link to view all deployments

## Complete Workflow (One Command)

For a complete build and deploy in one go:

```bash
npm run build:deploy
```

Or for production:

```bash
npm run build:deploy:prod
```

These commands will:
1. Build your web app (`build:web`)
2. Deploy it to Expo (`deploy:expo` or `deploy:prod`)

## Available Scripts

All scripts are defined in `package.json`:

| Script | Command | Description |
|--------|---------|-------------|
| `build:web` | `expo export --platform web --output-dir web-build` | Build web app |
| `deploy:expo` | `eas deploy --export-dir web-build` | Deploy preview |
| `deploy:prod` | `eas deploy --prod --export-dir web-build` | Deploy production |
| `build:deploy` | `build:web && deploy:expo` | Build and deploy (preview) |
| `build:deploy:prod` | `build:web && deploy:prod` | Build and deploy (production) |
| `deploy` | `npm run build:web && gh-pages -d dist` | Deploy to GitHub Pages |

## Configuration Files

### `app.json` - Web Configuration

```json
{
  "expo": {
    "web": {
      "favicon": "./assets/favicon.png",
      "baseUrl": "/",
      "bundler": "metro"
    }
  }
}
```

**Important:** 
- `baseUrl: "/"` is correct for Expo Hosting
- Change to `"/aysno"` only if deploying to GitHub Pages

### `eas.json` - EAS Configuration

Your `eas.json` should NOT include an `"update"` section when using `eas deploy`. Keep it simple:

```json
{
  "cli": {
    "version": ">= 5.2.0",
    "appVersionSource": "remote"
  },
  "build": { ... },
  "submit": { ... }
}
```

## Troubleshooting

### Issue: "Unable to resolve module"

**Solution:** Install missing dependencies
```bash
npm install <package-name>
```

Common missing packages:
- `react-native-safe-area-context`
- `@react-navigation/native`
- `@react-navigation/native-stack`
- `@react-navigation/bottom-tabs`
- `expo-linear-gradient`
- `expo-location`
- `react-i18next`, `i18next`
- `react-leaflet`, `leaflet`

### Issue: "expo publish is not supported"

**Solution:** Use `eas deploy` instead
```bash
eas deploy --export-dir web-build
```

### Issue: "eas.json is not valid - update is not allowed"

**Solution:** Remove the `"update"` section from `eas.json` if you're only using `eas deploy`

### Issue: Build fails with module errors

**Solution:** 
1. Clear cache: `npx expo start --clear`
2. Reinstall dependencies: `rm -rf node_modules && npm install`
3. Rebuild: `npm run build:web`

### Issue: Deployment fails - "EAS project not configured"

**Solution:** The CLI will prompt you to link the project. Answer `yes` when asked.

## Environment Variables

If your app uses environment variables (like Supabase keys):

1. **Local development**: Create `.env.local` file
2. **EAS builds**: Set in `eas.json` under `env` section
3. **Static hosting**: Set in your hosting service dashboard

Example in `eas.json`:
```json
{
  "build": {
    "production": {
      "env": {
        "EXPO_PUBLIC_SUPABASE_URL": "your-url",
        "EXPO_PUBLIC_SUPABASE_KEY": "your-key"
      }
    }
  }
}
```

## Deployment Checklist

Before each deployment:

- [ ] All dependencies installed (`npm install`)
- [ ] App builds successfully (`npm run build:web`)
- [ ] `baseUrl` in `app.json` is correct (`"/"` for Expo)
- [ ] Environment variables are set (if needed)
- [ ] Logged in to EAS (`eas login`)
- [ ] `eas.json` is valid (no `update` section if using `eas deploy`)

## Quick Reference Commands

```bash
# Check if logged in
eas whoami
# or
npx expo whoami

# Build web app
npm run build:web

# Deploy preview
npm run deploy:expo

# Deploy production
npm run deploy:prod

# View deployments
# Visit: https://expo.dev/projects/your-project-id/hosting/deployments
```

## Notes

- **Build time**: Usually takes 1-3 minutes
- **Deployment time**: Usually takes 1-2 minutes
- **Deployment URLs**: Each deployment gets a unique URL
- **Production vs Preview**: Use `--prod` flag for production deployments
- **Base URL**: Always use `"/"` for Expo Hosting deployments

## Need Help?

- Expo Docs: https://docs.expo.dev/deploy/web/
- EAS CLI Docs: https://docs.expo.dev/eas/
- Your project dashboard: https://expo.dev/projects/aeaaa521-9cb0-4267-a981-b564b96b3e05

