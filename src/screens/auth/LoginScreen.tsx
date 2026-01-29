import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Platform, ScrollView, SafeAreaView, Image, KeyboardAvoidingView, ActivityIndicator, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../state/ThemeContext';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { ACCENT } from '../../styles/designSystem';

const { width, height } = Dimensions.get('window');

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
    if (!email.trim() || !password.trim()) {
      showError(t('auth.fillAllFields') || 'Please fill in all fields');
      return;
    }
    setLoading(true);
    try {
      const { error } = await signIn(email.trim(), password);
      if (error) showError(error.message || t('auth.loginError') || 'Login failed');
      else showSuccess(t('auth.loginSuccess') || 'Login successful!');
    } catch (err: any) { showError(t('auth.loginError') || 'Login failed'); }
    finally { setLoading(false); }
  };

  return (
    <View style={styles.container}>
      {/* Animated Background */}
      <LinearGradient
        colors={isDark ? ['#030712', '#0f172a', '#020617'] : ['#f0fdfa', '#e0f2fe', '#f5f3ff']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Decorative Elements */}
      <View style={styles.decorations}>
        {/* Top-right large circle */}
        <LinearGradient
          colors={[`${ACCENT.teal}25`, `${ACCENT.teal}08`, 'transparent']}
          style={[styles.decoOrb, styles.decoOrb1]}
          start={{ x: 0.3, y: 0.3 }}
          end={{ x: 1, y: 1 }}
        />
        {/* Bottom-left circle */}
        <LinearGradient
          colors={[`${ACCENT.violet}20`, `${ACCENT.violet}05`, 'transparent']}
          style={[styles.decoOrb, styles.decoOrb2]}
          start={{ x: 0.7, y: 0.3 }}
          end={{ x: 0, y: 1 }}
        />
        {/* Center-right small accent */}
        <LinearGradient
          colors={[`${ACCENT.emerald}20`, 'transparent']}
          style={[styles.decoOrb, styles.decoOrb3]}
        />
        {/* Floating dots pattern */}
        <View style={styles.dotsPattern}>
          {[...Array(20)].map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                {
                  left: `${(i % 5) * 25 + Math.random() * 10}%`,
                  top: `${Math.floor(i / 5) * 25 + Math.random() * 10}%`,
                  opacity: 0.1 + Math.random() * 0.15,
                  width: 3 + Math.random() * 4,
                  height: 3 + Math.random() * 4,
                  backgroundColor: isDark ? '#ffffff' : ACCENT.teal,
                },
              ]}
            />
          ))}
        </View>
      </View>

      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
          <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

            {/* Logo Section */}
            <View style={styles.logoSection}>
              <View style={styles.logoContainer}>
                {/* Outer ring */}
                <View style={[styles.logoRing, { borderColor: `${ACCENT.teal}20` }]} />
                <View style={[styles.logoRing2, { borderColor: `${ACCENT.teal}10` }]} />

                {/* Logo */}
                <LinearGradient
                  colors={[ACCENT.teal, '#0d9488', '#0f766e']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.logoGradient}
                >
                  <Image source={require('../../../assets/icon.png')} style={styles.logoImage} resizeMode="contain" />
                </LinearGradient>

                {/* Glow effect */}
                <LinearGradient
                  colors={[`${ACCENT.teal}40`, `${ACCENT.teal}00`]}
                  style={styles.logoGlow}
                />
              </View>

              <Text style={[styles.brandName, { color: colors.textPrimary }]}>aysno</Text>
              <View style={styles.taglineContainer}>
                <View style={[styles.taglineLine, { backgroundColor: ACCENT.teal }]} />
                <Text style={[styles.tagline, { color: colors.textMuted }]}>CRM & Sales Platform</Text>
                <View style={[styles.taglineLine, { backgroundColor: ACCENT.teal }]} />
              </View>
            </View>

            {/* Welcome Text */}
            <View style={styles.welcomeSection}>
              <Text style={[styles.welcomeText, { color: colors.textPrimary }]}>
                {t('auth.welcomeBack') || 'Welcome Back'}
              </Text>
              <Text style={[styles.welcomeSubtext, { color: colors.textMuted }]}>
                {t('auth.loginSubtitle') || 'Sign in to continue to your dashboard'}
              </Text>
            </View>

            {/* Form Card */}
            <View style={[styles.formCard, { backgroundColor: isDark ? 'rgba(15, 23, 42, 0.8)' : 'rgba(255, 255, 255, 0.9)', borderColor: `${colors.textPrimary}08` }]}>
              {/* Email Field */}
              <View style={styles.field}>
                <View style={styles.labelRow}>
                  <Ionicons name="mail" size={14} color={ACCENT.teal} />
                  <Text style={[styles.label, { color: colors.textMuted }]}>{t('auth.email')}</Text>
                </View>
                <View style={[
                  styles.inputWrapper,
                  {
                    backgroundColor: isDark ? 'rgba(30, 41, 59, 0.6)' : 'rgba(248, 250, 252, 0.8)',
                    borderColor: emailFocused ? ACCENT.teal : 'transparent',
                    borderWidth: emailFocused ? 2 : 0,
                  }
                ]}>
                  <TextInput
                    style={[styles.input, { color: colors.textPrimary }]}
                    placeholder={t('auth.emailPlaceholder') || 'Enter your email'}
                    placeholderTextColor={colors.textMuted}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    onFocus={() => setEmailFocused(true)}
                    onBlur={() => setEmailFocused(false)}
                    returnKeyType="next"
                    onSubmitEditing={() => passwordInputRef.current?.focus()}
                  />
                  {email.length > 0 && (
                    <TouchableOpacity onPress={() => setEmail('')} style={styles.clearButton}>
                      <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              {/* Password Field */}
              <View style={styles.field}>
                <View style={styles.labelRow}>
                  <Ionicons name="lock-closed" size={14} color={ACCENT.teal} />
                  <Text style={[styles.label, { color: colors.textMuted }]}>{t('auth.password')}</Text>
                </View>
                <View style={[
                  styles.inputWrapper,
                  {
                    backgroundColor: isDark ? 'rgba(30, 41, 59, 0.6)' : 'rgba(248, 250, 252, 0.8)',
                    borderColor: passwordFocused ? ACCENT.teal : 'transparent',
                    borderWidth: passwordFocused ? 2 : 0,
                  }
                ]}>
                  <TextInput
                    ref={passwordInputRef}
                    style={[styles.input, { color: colors.textPrimary }]}
                    placeholder={t('auth.passwordPlaceholder') || 'Enter your password'}
                    placeholderTextColor={colors.textMuted}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    onFocus={() => setPasswordFocused(true)}
                    onBlur={() => setPasswordFocused(false)}
                    returnKeyType="done"
                    onSubmitEditing={handleLogin}
                  />
                  <TouchableOpacity style={styles.eyeButton} onPress={() => setShowPassword(!showPassword)}>
                    <Ionicons name={showPassword ? 'eye' : 'eye-off'} size={20} color={colors.textMuted} />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Forgot Password */}
              <TouchableOpacity style={styles.forgotButton}>
                <Text style={[styles.forgotText, { color: ACCENT.teal }]}>{t('auth.forgotPassword') || 'Forgot password?'}</Text>
              </TouchableOpacity>

              {/* Login Button */}
              <TouchableOpacity
                style={[styles.loginButton, loading && { opacity: 0.8 }]}
                onPress={handleLogin}
                disabled={loading}
                activeOpacity={0.9}
              >
                <LinearGradient
                  colors={['#14b8a6', '#0d9488', '#0f766e']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.loginGradient}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <Text style={styles.loginText}>{t('auth.login') || 'Sign In'}</Text>
                      <View style={styles.loginArrow}>
                        <Ionicons name="arrow-forward" size={18} color="#ffffff" />
                      </View>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>

            {/* Divider */}
            <View style={styles.dividerContainer}>
              <LinearGradient colors={['transparent', `${colors.textPrimary}15`, 'transparent']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={styles.dividerLine} />
              <View style={[styles.dividerBadge, { backgroundColor: isDark ? '#0f172a' : '#f8fafc' }]}>
                <Text style={[styles.dividerText, { color: colors.textMuted }]}>OR</Text>
              </View>
            </View>

            {/* Register Link */}
            <View style={styles.registerSection}>
              <Text style={[styles.registerText, { color: colors.textMuted }]}>
                {t('auth.noAccount') || "Don't have an account?"}
              </Text>
              <TouchableOpacity onPress={() => navigation?.navigate('Register')} style={styles.registerButton}>
                <LinearGradient
                  colors={[`${ACCENT.violet}15`, `${ACCENT.violet}08`]}
                  style={styles.registerGradient}
                >
                  <Text style={[styles.registerLink, { color: ACCENT.violet }]}>
                    {t('auth.registerNow') || 'Create Account'}
                  </Text>
                  <Ionicons name="arrow-forward-circle" size={18} color={ACCENT.violet} />
                </LinearGradient>
              </TouchableOpacity>
            </View>

            {/* Features Row */}
            <View style={styles.featuresSection}>
              <View style={[styles.featureCard, { backgroundColor: isDark ? 'rgba(16, 185, 129, 0.08)' : 'rgba(16, 185, 129, 0.1)' }]}>
                <LinearGradient colors={ACCENT.gradientEmerald} style={styles.featureIconGradient}>
                  <Ionicons name="shield-checkmark" size={16} color="#ffffff" />
                </LinearGradient>
                <Text style={[styles.featureTitle, { color: colors.textPrimary }]}>Secure</Text>
                <Text style={[styles.featureDesc, { color: colors.textMuted }]}>256-bit encryption</Text>
              </View>

              <View style={[styles.featureCard, { backgroundColor: isDark ? 'rgba(14, 165, 233, 0.08)' : 'rgba(14, 165, 233, 0.1)' }]}>
                <LinearGradient colors={ACCENT.gradientSky} style={styles.featureIconGradient}>
                  <Ionicons name="cloud-done" size={16} color="#ffffff" />
                </LinearGradient>
                <Text style={[styles.featureTitle, { color: colors.textPrimary }]}>Cloud Sync</Text>
                <Text style={[styles.featureDesc, { color: colors.textMuted }]}>Real-time data</Text>
              </View>

              <View style={[styles.featureCard, { backgroundColor: isDark ? 'rgba(139, 92, 246, 0.08)' : 'rgba(139, 92, 246, 0.1)' }]}>
                <LinearGradient colors={ACCENT.gradientViolet} style={styles.featureIconGradient}>
                  <Ionicons name="flash" size={16} color="#ffffff" />
                </LinearGradient>
                <Text style={[styles.featureTitle, { color: colors.textPrimary }]}>Fast</Text>
                <Text style={[styles.featureDesc, { color: colors.textMuted }]}>Instant access</Text>
              </View>
            </View>

            {/* Footer */}
            <View style={styles.footer}>
              <Text style={[styles.footerText, { color: colors.textMuted }]}>
                By signing in, you agree to our{' '}
                <Text style={{ color: ACCENT.teal }}>Terms</Text> &{' '}
                <Text style={{ color: ACCENT.teal }}>Privacy Policy</Text>
              </Text>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  scrollContent: { flexGrow: 1, padding: 24, paddingBottom: 40 },

  // Decorations
  decorations: { ...StyleSheet.absoluteFillObject, overflow: 'hidden' },
  decoOrb: { position: 'absolute', borderRadius: 999 },
  decoOrb1: { width: width * 0.9, height: width * 0.9, top: -width * 0.3, right: -width * 0.3 },
  decoOrb2: { width: width * 0.7, height: width * 0.7, bottom: -width * 0.2, left: -width * 0.3 },
  decoOrb3: { width: 120, height: 120, top: height * 0.4, right: -40 },
  dotsPattern: { ...StyleSheet.absoluteFillObject },
  dot: { position: 'absolute', borderRadius: 99 },

  // Logo
  logoSection: { alignItems: 'center', marginTop: 20, marginBottom: 32 },
  logoContainer: { position: 'relative', width: 100, height: 100, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  logoRing: { position: 'absolute', width: 100, height: 100, borderRadius: 50, borderWidth: 1, borderStyle: 'dashed' },
  logoRing2: { position: 'absolute', width: 120, height: 120, borderRadius: 60, borderWidth: 1 },
  logoGradient: { width: 76, height: 76, borderRadius: 24, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  logoGlow: { position: 'absolute', width: 100, height: 100, borderRadius: 50, opacity: 0.5 },
  logoImage: { width: 48, height: 48, borderRadius: 12 },
  brandName: { fontSize: 36, fontWeight: '800', letterSpacing: -1 },
  taglineContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 12 },
  taglineLine: { width: 24, height: 2, borderRadius: 1 },
  tagline: { fontSize: 13, fontWeight: '600', letterSpacing: 0.5 },

  // Welcome
  welcomeSection: { marginBottom: 24 },
  welcomeText: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5, marginBottom: 6 },
  welcomeSubtext: { fontSize: 15, lineHeight: 22 },

  // Form Card
  formCard: { borderRadius: 24, padding: 24, borderWidth: 1, marginBottom: 24, ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.08, shadowRadius: 24 }, android: { elevation: 8 } }) },
  field: { marginBottom: 20 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  label: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, paddingHorizontal: 16, height: 56 },
  input: { flex: 1, fontSize: 16, paddingVertical: 0 },
  clearButton: { padding: 4 },
  eyeButton: { padding: 8 },
  forgotButton: { alignSelf: 'flex-end', marginBottom: 20, marginTop: -8 },
  forgotText: { fontSize: 13, fontWeight: '600' },

  // Login Button
  loginButton: { borderRadius: 16, overflow: 'hidden', ...Platform.select({ ios: { shadowColor: ACCENT.teal, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.35, shadowRadius: 16 }, android: { elevation: 8 } }) },
  loginGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 18, gap: 12 },
  loginText: { color: '#ffffff', fontSize: 17, fontWeight: '700', letterSpacing: 0.3 },
  loginArrow: { width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },

  // Divider
  dividerContainer: { alignItems: 'center', marginVertical: 28, position: 'relative' },
  dividerLine: { width: '100%', height: 1 },
  dividerBadge: { position: 'absolute', paddingHorizontal: 16, paddingVertical: 4 },
  dividerText: { fontSize: 12, fontWeight: '700', letterSpacing: 1 },

  // Register
  registerSection: { alignItems: 'center', marginBottom: 32 },
  registerText: { fontSize: 14, marginBottom: 12 },
  registerButton: { borderRadius: 14, overflow: 'hidden' },
  registerGradient: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12, paddingHorizontal: 20 },
  registerLink: { fontSize: 15, fontWeight: '700' },

  // Features
  featuresSection: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  featureCard: { flex: 1, borderRadius: 16, padding: 14, alignItems: 'center', gap: 8 },
  featureIconGradient: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  featureTitle: { fontSize: 12, fontWeight: '700' },
  featureDesc: { fontSize: 10, textAlign: 'center' },

  // Footer
  footer: { alignItems: 'center' },
  footerText: { fontSize: 12, textAlign: 'center', lineHeight: 18 },
});
