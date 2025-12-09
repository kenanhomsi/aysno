import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Platform, ScrollView, SafeAreaView, Image, KeyboardAvoidingView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../state/ThemeContext';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';

interface LoginScreenProps {
  navigation?: any;
}

export default function LoginScreen({ navigation }: LoginScreenProps) {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const { signIn } = useAuth();
  const { showError, showSuccess } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [loading, setLoading] = useState(false);

  const passwordInputRef = useRef<TextInput | null>(null);

  const handleLogin = async () => {
    // تأكيد أن الزر يعمل حتى لو في مشكلة بالاتصال أو Supabase
    if (!email.trim() || !password.trim()) {
      showError(t('auth.fillAllFields') || 'Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      const { error } = await signIn(email.trim(), password);
      if (error) {
        showError(error.message || t('auth.loginError') || 'Login failed');
      } else {
        showSuccess(t('auth.loginSuccess') || 'Login successful!');
      }
      // عند النجاح، الـ AuthContext هو اللي بينقل المستخدم تلقائياً
    } catch (err: any) {
      showError(t('auth.loginError') || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  // TEMP: very simple UI to debug keyboard/focus issue on Expo Go
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView
          contentContainerStyle={{ 
            flexGrow: 1, 
            padding: 24,
            justifyContent: 'center',
            paddingBottom: 40
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.logoContainer]}>
            <View style={[styles.logoCircle, { backgroundColor: colors.primary }]}>
              <Image
                source={require('../../../assets/icon.png')}
                style={{ width: 40, height: 40, borderRadius: 20 }}
                resizeMode="contain"
              />
            </View>
            <Text style={[styles.logoText, { color: colors.primary }]}>
              aysno
            </Text>
          </View>

          <Text style={{ fontSize: 28, fontWeight: 'bold', marginBottom: 24, color: colors.textPrimary }}>
            {t('auth.welcomeBack')}
          </Text>

          <Text style={{ marginBottom: 8, color: colors.textSecondary }}>{t('auth.email')}</Text>
          <View
            style={{
              borderWidth: 1,
              borderColor: colors.cardBorder,
              borderRadius: 12,
              marginBottom: 16,
              paddingHorizontal: 12,
            }}
          >
            <TextInput
              style={{ height: 48, color: colors.textPrimary }}
              placeholder={t('auth.emailPlaceholder')}
              placeholderTextColor={colors.textMuted}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <Text style={{ marginBottom: 8, color: colors.textSecondary }}>{t('auth.password')}</Text>
          <View
            style={{
              borderWidth: 1,
              borderColor: colors.cardBorder,
              borderRadius: 12,
              marginBottom: 24,
              paddingHorizontal: 12,
            }}
          >
            <TextInput
              ref={passwordInputRef}
              style={{ height: 48, color: colors.textPrimary }}
              placeholder={t('auth.passwordPlaceholder')}
              placeholderTextColor={colors.textMuted}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
            />
          </View>

          <TouchableOpacity
            style={{
              backgroundColor: colors.primary,
              borderRadius: 12,
              paddingVertical: 14,
              alignItems: 'center',
              opacity: loading ? 0.6 : 1,
            }}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.8}
          >
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>
              {loading ? (t('auth.loggingIn') || 'Logging in...') : t('auth.login')}
            </Text>
          </TouchableOpacity>

          <View style={styles.footerRow}>
            <Text style={[styles.footerText, { color: colors.textSecondary }]}>
              ما عندك حساب؟
            </Text>
            <TouchableOpacity onPress={() => navigation?.navigate('Register')}>
              <Text style={[styles.footerLink, { color: colors.primary }]}>
                {' '}سجّل الآن
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 40,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 40,
    marginTop: 20,
  },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#6366f1',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  logoText: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  header: {
    marginBottom: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
  },
  form: {
    marginBottom: 24,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 2,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 4,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    fontSize: 15,
    flex: 1,
  },
  eyeIcon: {
    padding: 4,
  },
  forgotButton: {
    alignSelf: 'flex-end',
    marginTop: 8,
    marginBottom: 4,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: '600',
  },
  loginButton: {
    marginTop: 24,
    borderRadius: 16,
    overflow: 'hidden',
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  loginText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  divider: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 12,
  },
  socialRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    marginBottom: 32,
  },
  socialButton: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
  },
  footerLink: {
    fontSize: 14,
    fontWeight: '700',
  },
});

