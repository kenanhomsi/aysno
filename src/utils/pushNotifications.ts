import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { supabase, isSupabaseConfigured } from './supabase';

// Show notifications while app is foregrounded
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,  
    shouldShowBanner: true,
    shouldShowList: true,
    shouldSetBadge: true,
  }),
});

export async function registerForPushNotificationsAsync(userId: string) {
  if (!isSupabaseConfigured) return { token: null as string | null, error: new Error('Supabase not configured') };

  if (!Device.isDevice) {
    // Expo push tokens require a physical device for best reliability
    return { token: null as string | null, error: new Error('Must use physical device for push notifications') };
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== 'granted') {
    return { token: null as string | null, error: new Error('Push notification permission not granted') };
  }

  const tokenResp = await Notifications.getExpoPushTokenAsync();
  const token = tokenResp.data;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  // Upsert push_device by expo_push_token (unique)
  const { error } = await supabase.from('push_device').upsert(
    {
      user_id: userId,
      expo_push_token: token,
      platform: Platform.OS,
      last_seen_at: new Date().toISOString(),
    },
    { onConflict: 'expo_push_token' }
  );

  if (error) return { token: null as string | null, error };
  return { token, error: null as any };
}



