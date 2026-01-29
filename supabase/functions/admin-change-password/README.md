# Admin Change Password Edge Function

This Edge Function allows admins to change user passwords securely using Supabase's service role.

## Deployment

1. Make sure you have the Supabase CLI installed:
   ```bash
   npm install -g supabase
   ```

2. Link your project (if not already linked):
   ```bash
   supabase link --project-ref your-project-ref
   ```

3. Deploy the function:
   ```bash
   supabase functions deploy admin-change-password
   ```

## Environment Variables

The function uses the following environment variables (automatically set by Supabase):
- `SUPABASE_URL` - Your Supabase project URL
- `SUPABASE_ANON_KEY` - Your Supabase anon key
- `SUPABASE_SERVICE_ROLE_KEY` - Your Supabase service role key (for admin operations)

## Usage

The function expects a POST request with:
- Authorization header: Bearer token of the admin user
- Body: `{ userId: string, newPassword: string }`

### Example Request

```javascript
const response = await supabase.functions.invoke('admin-change-password', {
  body: { userId: 'user-uuid', newPassword: 'newSecurePassword123' },
});
```

## Security

- Only users with `admin` or `super-admin` role can use this function
- The function verifies the caller's role before allowing password changes
- Uses service role key only for the actual password update operation
- Validates password length (minimum 6 characters)

