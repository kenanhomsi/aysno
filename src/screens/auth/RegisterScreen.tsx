import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Platform, SafeAreaView, KeyboardAvoidingView, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../state/ThemeContext';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { ACCENT } from '../../styles/designSystem';

interface RegisterScreenProps {
  navigation?: any;
}

export default function RegisterScreen({ navigation }: RegisterScreenProps) {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const { signUp } = useAuth();
  const { showError, showSuccess } = useToast();

  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [focused, setFocused] = useState({ name: false, email: false, password: false, confirmPassword: false });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const emailInputRef = useRef<TextInput | null>(null);
  const passwordInputRef = useRef<TextInput | null>(null);
  const confirmPasswordInputRef = useRef<TextInput | null>(null);

  const handleChange = (key: string, value: string) => setForm((prev) => ({ ...prev, [key]: value }));
  const handleFocus = (field: string) => setFocused((prev) => ({ ...prev, [field]: true }));
  const handleBlur = (field: string) => setFocused((prev) => ({ ...prev, [field]: false }));

  const handleRegister = async () => {
    if (!form.name.trim() || !form.email.trim() || !form.password.trim() || !form.confirmPassword.trim()) {
      showError(t('auth.fillAllFields') || 'Please fill in all fields'); return;
    }
    if (form.password !== form.confirmPassword) { showError(t('auth.passwordsDontMatch') || 'Passwords do not match'); return; }
    if (form.password.length < 6) { showError(t('auth.passwordTooShort') || 'Password must be at least 6 characters'); return; }

    setLoading(true);
    try {
      const { error } = await signUp(form.email.trim(), form.password, form.name.trim());
      if (error) showError(error.message || t('auth.registerError') || 'Registration failed');
      else showSuccess(t('auth.registerSuccess') || 'Account created successfully!');
    } catch (err) { showError(t('auth.registerError') || 'Registration failed'); }
    finally { setLoading(false); }
  };

  const getFieldStyle = (field: keyof typeof focused) => ({
    backgroundColor: colors.cardBg,
    borderColor: focused[field] ? ACCENT.violet : `${colors.textPrimary}12`,
    ...(focused[field] && { borderWidth: 2 }),
  });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#0a0a0a' : '#f8fafc' }]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

          {/* Background Decorations */}
          <View style={styles.decorations}>
            <LinearGradient colors={[`${ACCENT.violet}15`, `${ACCENT.violet}05`]} style={styles.decoCircle1} />
            <LinearGradient colors={[`${ACCENT.teal}12`, `${ACCENT.teal}04`]} style={styles.decoCircle2} />
          </View>

          {/* Logo */}
          <View style={styles.logoContainer}>
            <View style={styles.logoWrapper}>
              <LinearGradient colors={[ACCENT.violet, ACCENT.violetDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.logoGradient}>
                <Ionicons name="person-add" size={32} color="#ffffff" />
              </LinearGradient>
              <LinearGradient colors={[ACCENT.violet, ACCENT.violetDark]} style={styles.logoGlow} />
            </View>
            <Text style={[styles.logoText, { color: colors.textPrimary }]}>Create Account</Text>
            <Text style={[styles.logoTagline, { color: colors.textMuted }]}>Join our CRM platform</Text>
          </View>

          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>{t('auth.registerTitle')}</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>{t('auth.registerSubtitle')}</Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            {/* Full Name */}
            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textMuted }]}>{t('auth.fullName')}</Text>
              <View style={[styles.inputWrapper, getFieldStyle('name')]}>
                <LinearGradient colors={focused.name ? [`${ACCENT.violet}20`, `${ACCENT.violet}10`] : [`${colors.textPrimary}10`, `${colors.textPrimary}05`]} style={styles.inputIcon}>
                  <Ionicons name="person-outline" size={18} color={focused.name ? ACCENT.violet : colors.textMuted} />
                </LinearGradient>
                <TextInput
                  style={[styles.input, { color: colors.textPrimary }]}
                  placeholder={t('auth.fullNamePlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  value={form.name}
                  onChangeText={(text) => handleChange('name', text)}
                  onFocus={() => handleFocus('name')}
                  onBlur={() => handleBlur('name')}
                  autoCapitalize="words"
                  returnKeyType="next"
                  onSubmitEditing={() => emailInputRef.current?.focus()}
                />
              </View>
            </View>

            {/* Email */}
            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textMuted }]}>{t('auth.email')}</Text>
              <View style={[styles.inputWrapper, getFieldStyle('email')]}>
                <LinearGradient colors={focused.email ? [`${ACCENT.violet}20`, `${ACCENT.violet}10`] : [`${colors.textPrimary}10`, `${colors.textPrimary}05`]} style={styles.inputIcon}>
                  <Ionicons name="mail-outline" size={18} color={focused.email ? ACCENT.violet : colors.textMuted} />
                </LinearGradient>
                <TextInput
                  ref={emailInputRef}
                  style={[styles.input, { color: colors.textPrimary }]}
                  placeholder={t('auth.emailPlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={form.email}
                  onChangeText={(text) => handleChange('email', text)}
                  onFocus={() => handleFocus('email')}
                  onBlur={() => handleBlur('email')}
                  returnKeyType="next"
                  onSubmitEditing={() => passwordInputRef.current?.focus()}
                />
              </View>
            </View>

            {/* Password */}
            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textMuted }]}>{t('auth.password')}</Text>
              <View style={[styles.inputWrapper, getFieldStyle('password')]}>
                <LinearGradient colors={focused.password ? [`${ACCENT.violet}20`, `${ACCENT.violet}10`] : [`${colors.textPrimary}10`, `${colors.textPrimary}05`]} style={styles.inputIcon}>
                  <Ionicons name="lock-closed-outline" size={18} color={focused.password ? ACCENT.violet : colors.textMuted} />
                </LinearGradient>
                <TextInput
                  ref={passwordInputRef}
                  style={[styles.input, { color: colors.textPrimary }]}
                  placeholder={t('auth.passwordPlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!showPassword}
                  value={form.password}
                  onChangeText={(text) => handleChange('password', text)}
                  onFocus={() => handleFocus('password')}
                  onBlur={() => handleBlur('password')}
                  autoCapitalize="none"
                  returnKeyType="next"
                  onSubmitEditing={() => confirmPasswordInputRef.current?.focus()}
                />
                <TouchableOpacity style={styles.eyeButton} onPress={() => setShowPassword(!showPassword)}>
                  <Ionicons name={showPassword ? 'eye-outline' : 'eye-off-outline'} size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Confirm Password */}
            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textMuted }]}>{t('auth.confirmPassword')}</Text>
              <View style={[styles.inputWrapper, getFieldStyle('confirmPassword')]}>
                <LinearGradient colors={focused.confirmPassword ? [`${ACCENT.violet}20`, `${ACCENT.violet}10`] : [`${colors.textPrimary}10`, `${colors.textPrimary}05`]} style={styles.inputIcon}>
                  <Ionicons name="lock-closed-outline" size={18} color={focused.confirmPassword ? ACCENT.violet : colors.textMuted} />
                </LinearGradient>
                <TextInput
                  ref={confirmPasswordInputRef}
                  style={[styles.input, { color: colors.textPrimary }]}
                  placeholder={t('auth.confirmPasswordPlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!showConfirmPassword}
                  value={form.confirmPassword}
                  onChangeText={(text) => handleChange('confirmPassword', text)}
                  onFocus={() => handleFocus('confirmPassword')}
                  onBlur={() => handleBlur('confirmPassword')}
                  autoCapitalize="none"
                  returnKeyType="done"
                />
                <TouchableOpacity style={styles.eyeButton} onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
                  <Ionicons name={showConfirmPassword ? 'eye-outline' : 'eye-off-outline'} size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Register Button */}
            <TouchableOpacity style={[styles.registerButton, loading && { opacity: 0.7 }]} onPress={handleRegister} disabled={loading} activeOpacity={0.85}>
              <LinearGradient colors={[ACCENT.violet, ACCENT.violetDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.registerGradient}>
                {loading ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Text style={styles.registerText}>{t('auth.createAccount')}</Text>
                    <Ionicons name="arrow-forward" size={18} color="#ffffff" style={{ marginLeft: 8 }} />
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Divider */}
          <View style={styles.dividerRow}>
            <View style={[styles.divider, { backgroundColor: `${colors.textPrimary}15` }]} />
            <Text style={[styles.dividerText, { color: colors.textMuted }]}>or</Text>
            <View style={[styles.divider, { backgroundColor: `${colors.textPrimary}15` }]} />
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: colors.textMuted }]}>{t('auth.alreadyHaveAccount')}</Text>
            <TouchableOpacity onPress={() => navigation?.replace('Login')}>
              <Text style={[styles.footerLink, { color: ACCENT.violet }]}> {t('auth.loginHere')}</Text>
            </TouchableOpacity>
          </View>

          {/* Password Requirements */}
          <View style={[styles.requirementsCard, { backgroundColor: `${colors.textPrimary}05`, borderColor: `${colors.textPrimary}10` }]}>
            <Text style={[styles.requirementsTitle, { color: colors.textMuted }]}>Password Requirements:</Text>
            <View style={styles.requirementItem}>
              <Ionicons name={form.password.length >= 6 ? 'checkmark-circle' : 'ellipse-outline'} size={14} color={form.password.length >= 6 ? ACCENT.emerald : colors.textMuted} />
              <Text style={[styles.requirementText, { color: form.password.length >= 6 ? ACCENT.emerald : colors.textMuted }]}>At least 6 characters</Text>
            </View>
            <View style={styles.requirementItem}>
              <Ionicons name={form.password === form.confirmPassword && form.confirmPassword.length > 0 ? 'checkmark-circle' : 'ellipse-outline'} size={14} color={form.password === form.confirmPassword && form.confirmPassword.length > 0 ? ACCENT.emerald : colors.textMuted} />
              <Text style={[styles.requirementText, { color: form.password === form.confirmPassword && form.confirmPassword.length > 0 ? ACCENT.emerald : colors.textMuted }]}>Passwords match</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { flexGrow: 1, padding: 24, paddingBottom: 40 },
  decorations: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  decoCircle1: { position: 'absolute', width: 300, height: 300, borderRadius: 150, top: -120, right: -100 },
  decoCircle2: { position: 'absolute', width: 200, height: 200, borderRadius: 100, bottom: -80, left: -80 },
  logoContainer: { alignItems: 'center', marginBottom: 28, marginTop: 12 },
  logoWrapper: { position: 'relative', marginBottom: 14 },
  logoGradient: { width: 72, height: 72, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  logoGlow: { position: 'absolute', top: 6, left: 6, right: 6, bottom: -6, borderRadius: 22, opacity: 0.3, zIndex: -1 },
  logoText: { fontSize: 26, fontWeight: '800', letterSpacing: -0.6 },
  logoTagline: { fontSize: 13, fontWeight: '500', marginTop: 4 },
  header: { marginBottom: 24 },
  title: { fontSize: 24, fontWeight: '800', letterSpacing: -0.4, marginBottom: 4 },
  subtitle: { fontSize: 14 },
  form: { marginBottom: 20 },
  field: { marginBottom: 16 },
  label: { fontSize: 11, fontWeight: '600', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.4 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, borderWidth: 1, paddingHorizontal: 4, paddingVertical: 4 },
  inputIcon: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  input: { flex: 1, fontSize: 14, paddingVertical: 8 },
  eyeButton: { padding: 8 },
  registerButton: { marginTop: 8, borderRadius: 14, overflow: 'hidden', ...Platform.select({ ios: { shadowColor: ACCENT.violet, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 10 }, android: { elevation: 6 } }) },
  registerGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 15 },
  registerText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 20 },
  divider: { flex: 1, height: 1 },
  dividerText: { marginHorizontal: 16, fontSize: 12, fontWeight: '500' },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  footerText: { fontSize: 14 },
  footerLink: { fontSize: 14, fontWeight: '700' },
  requirementsCard: { marginTop: 24, padding: 16, borderRadius: 14, borderWidth: 1 },
  requirementsTitle: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 10 },
  requirementItem: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  requirementText: { fontSize: 12, fontWeight: '500' },
});
