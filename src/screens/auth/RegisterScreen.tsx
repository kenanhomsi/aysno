import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Platform, SafeAreaView, KeyboardAvoidingView, ColorValue } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../state/ThemeContext';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';

interface RegisterScreenProps {
  navigation?: any;
}

export default function RegisterScreen({ navigation }: RegisterScreenProps) {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const { signUp } = useAuth();
  const { showError, showSuccess } = useToast();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [focused, setFocused] = useState({
    name: false,
    email: false,
    password: false,
    confirmPassword: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const emailInputRef = useRef<TextInput | null>(null);
  const passwordInputRef = useRef<TextInput | null>(null);
  const confirmPasswordInputRef = useRef<TextInput | null>(null);

  const handleChange = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleFocus = (field: string) => {
    setFocused((prev) => ({ ...prev, [field]: true }));
  };

  const handleBlur = (field: string) => {
    setFocused((prev) => ({ ...prev, [field]: false }));
  };

  const handleRegister = async () => {
    if (!form.name.trim() || !form.email.trim() || !form.password.trim() || !form.confirmPassword.trim()) {
      showError(t('auth.fillAllFields') || 'Please fill in all fields');
      return;
    }

    if (form.password !== form.confirmPassword) {
      showError(t('auth.passwordsDontMatch') || 'Passwords do not match');
      return;
    }

    if (form.password.length < 6) {
      showError(t('auth.passwordTooShort') || 'Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      const { error } = await signUp(form.email.trim(), form.password, form.name.trim());
      if (error) {
        showError(error.message || t('auth.registerError') || 'Registration failed');
      } else {
        showSuccess(t('auth.registerSuccess') || 'Account created successfully!');
        // Navigation will happen automatically via AuthContext state change
      }
    } catch (err) {
      showError(t('auth.registerError') || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const gradientColors = isDark
    ? [colors.gradientStart, colors.gradientEnd]
    : ['#f0f4ff', '#ffffff'];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
      <LinearGradient
        colors={gradientColors as [ColorValue, ColorValue]}
        style={[styles.gradient, { backgroundColor: colors.surface }]}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          >
            <View style={styles.logoContainer}>
              <View style={[styles.logoCircle, { backgroundColor: colors.primary }]}>
                <Ionicons name="person-add" size={28} color="#ffffff" />
              </View>
              <Text style={[styles.logoText, { color: colors.primary }]}>Newforce</Text>
            </View>

            <View style={styles.header}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>
                {t('auth.registerTitle')}
              </Text>
              <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                {t('auth.registerSubtitle')}
              </Text>
            </View>

            <View style={styles.form}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t('auth.fullName')}
              </Text>
              <View
                style={[
                  styles.inputWrapper,
                  {
                    backgroundColor: colors.cardBg,
                    borderColor: focused.name ? colors.primary : colors.cardBorder,
                    ...Platform.select({
                      ios: {
                        shadowColor: focused.name ? colors.primary : 'transparent',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.1,
                        shadowRadius: 4,
                      },
                      android: {
                        elevation: focused.name ? 2 : 0,
                      },
                    }),
                  },
                ]}
              >
                <Ionicons
                  name="person-outline"
                  size={18}
                  color={focused.name ? colors.primary : colors.textMuted}
                  style={styles.inputIcon}
                />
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
                  blurOnSubmit={false}
                  onSubmitEditing={() => emailInputRef.current?.focus()}
                />
              </View>

              <Text style={[styles.label, { color: colors.textSecondary, marginTop: 16 }]}>
                {t('auth.email')}
              </Text>
              <View
                style={[
                  styles.inputWrapper,
                  {
                    backgroundColor: colors.cardBg,
                    borderColor: focused.email ? colors.primary : colors.cardBorder,
                    ...Platform.select({
                      ios: {
                        shadowColor: focused.email ? colors.primary : 'transparent',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.1,
                        shadowRadius: 4,
                      },
                      android: {
                        elevation: focused.email ? 2 : 0,
                      },
                    }),
                  },
                ]}
              >
                <Ionicons
                  name="mail-outline"
                  size={18}
                  color={focused.email ? colors.primary : colors.textMuted}
                  style={styles.inputIcon}
                />
                <TextInput
                  ref={emailInputRef}
                  style={[styles.input, { color: colors.textPrimary }]}
                  placeholder={t('auth.emailPlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  value={form.email}
                  onChangeText={(text) => handleChange('email', text)}
                  onFocus={() => handleFocus('email')}
                  onBlur={() => handleBlur('email')}
                  returnKeyType="next"
                  blurOnSubmit={false}
                  onSubmitEditing={() => passwordInputRef.current?.focus()}
                />
              </View>

              <Text style={[styles.label, { color: colors.textSecondary, marginTop: 16 }]}>
                {t('auth.password')}
              </Text>
              <View
                style={[
                  styles.inputWrapper,
                  {
                    backgroundColor: colors.cardBg,
                    borderColor: focused.password ? colors.primary : colors.cardBorder,
                    ...Platform.select({
                      ios: {
                        shadowColor: focused.password ? colors.primary : 'transparent',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.1,
                        shadowRadius: 4,
                      },
                      android: {
                        elevation: focused.password ? 2 : 0,
                      },
                    }),
                  },
                ]}
              >
                <Ionicons
                  name="lock-closed-outline"
                  size={18}
                  color={focused.password ? colors.primary : colors.textMuted}
                  style={styles.inputIcon}
                />
                <TextInput
                  ref={passwordInputRef}
                  style={[styles.input, { color: colors.textPrimary, flex: 1 }]}
                  placeholder={t('auth.passwordPlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!showPassword}
                  value={form.password}
                  onChangeText={(text) => handleChange('password', text)}
                  onFocus={() => handleFocus('password')}
                  onBlur={() => handleBlur('password')}
                  autoCapitalize="none"
                  autoComplete="off"
                  autoCorrect={false}
                  textContentType="password"
                  importantForAutofill="no"
                  returnKeyType="next"
                  blurOnSubmit={false}
                  onSubmitEditing={() => confirmPasswordInputRef.current?.focus()}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.eyeIcon}
                >
                  <Ionicons
                    name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                    size={20}
                    color={colors.textMuted}
                  />
                </TouchableOpacity>
              </View>

              <Text style={[styles.label, { color: colors.textSecondary, marginTop: 16 }]}>
                {t('auth.confirmPassword')}
              </Text>
              <View
                style={[
                  styles.inputWrapper,
                  {
                    backgroundColor: colors.cardBg,
                    borderColor: focused.confirmPassword ? colors.primary : colors.cardBorder,
                    ...Platform.select({
                      ios: {
                        shadowColor: focused.confirmPassword ? colors.primary : 'transparent',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.1,
                        shadowRadius: 4,
                      },
                      android: {
                        elevation: focused.confirmPassword ? 2 : 0,
                      },
                    }),
                  },
                ]}
              >
                <Ionicons
                  name="lock-closed-outline"
                  size={18}
                  color={focused.confirmPassword ? colors.primary : colors.textMuted}
                  style={styles.inputIcon}
                />
                <TextInput
                  ref={confirmPasswordInputRef}
                  style={[styles.input, { color: colors.textPrimary, flex: 1 }]}
                  placeholder={t('auth.confirmPasswordPlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!showConfirmPassword}
                  value={form.confirmPassword}
                  onChangeText={(text) => handleChange('confirmPassword', text)}
                  onFocus={() => handleFocus('confirmPassword')}
                  onBlur={() => handleBlur('confirmPassword')}
                  autoCapitalize="none"
                  autoComplete="off"
                  autoCorrect={false}
                  textContentType="password"
                  importantForAutofill="no"
                  returnKeyType="done"
                  blurOnSubmit
                />
                <TouchableOpacity
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  style={styles.eyeIcon}
                >
                  <Ionicons
                    name={showConfirmPassword ? 'eye-outline' : 'eye-off-outline'}
                    size={20}
                    color={colors.textMuted}
                  />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[
                  styles.registerButton,
                  {
                    backgroundColor: colors.primary,
                    opacity: loading ? 0.6 : 1,
                    ...Platform.select({
                      ios: {
                        shadowColor: colors.primary,
                        shadowOffset: { width: 0, height: 4 },
                        shadowOpacity: 0.3,
                        shadowRadius: 8,
                      },
                      android: {
                        elevation: 4,
                      },
                    }),
                  },
                ]}
                onPress={handleRegister}
                activeOpacity={0.8}
                disabled={loading}
              >
                <LinearGradient
                  colors={[colors.primary, colors.primaryLight]}
                  style={styles.buttonGradient}
                >
                  <Text style={styles.registerText}>
                    {loading ? (t('auth.creatingAccount') || 'Creating account...') : t('auth.createAccount')}
                  </Text>
                  {!loading && <Ionicons name="arrow-forward" size={18} color="#ffffff" style={{ marginLeft: 8 }} />}
                </LinearGradient>
              </TouchableOpacity>
            </View>

            <View style={styles.footerRow}>
              <Text style={[styles.footerText, { color: colors.textMuted }]}>
                {t('auth.alreadyHaveAccount')}
              </Text>
              <TouchableOpacity onPress={() => navigation?.replace('Login')}>
                <Text style={[styles.footerLink, { color: colors.primary }]}>
                  {' '}{t('auth.loginHere')}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </LinearGradient>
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
  registerButton: {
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
  registerText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
  },
  footerText: {
    fontSize: 14,
  },
  footerLink: {
    fontSize: 14,
    fontWeight: '700',
  },
});

