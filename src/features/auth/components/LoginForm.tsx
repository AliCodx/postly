import EditorialInput from '@/components/ui/EditorialInput';
import EditorialNotice from '@/components/ui/EditorialNotice';
import EditorialOutlineButton from '@/components/ui/EditorialOutlineButton';
import EditorialPrimaryButton from '@/components/ui/EditorialPrimaryButton';
import EditorialText from '@/components/ui/EditorialText';
import EditorialTopBar from '@/components/ui/EditorialTopBar';
import HairlineDivider from '@/components/ui/HairlineDivider';
import { GoogleMark } from '@/components/ui/PlatformIcon';
import ScreenWrapper from '@/components/ui/ScreenWrapper';
import authService from '@/features/auth/services/auth-service';
import type { LoginFormValues } from '@/features/auth/types/auth.types';
import { colors, fonts, layout, spacing } from '@/theme/tokens';
import { getFriendlyErrorMessage } from '@/utils/error-messages';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';

export default function LoginForm() {
  const {
    control,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<LoginFormValues>({
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const busy = loading || googleLoading;

  const handleLogin = async ({ email, password }: LoginFormValues) => {
    setError(undefined);
    setLoading(true);
    try {
      await authService.signIn(email.trim(), password);
      router.replace('/(tabs)' as const);
    } catch (e) {
      console.error(e);
      setError(getFriendlyErrorMessage(e, 'Could not sign in. Try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(undefined);
    setGoogleLoading(true);
    try {
      const user = await authService.signInWithGoogle();
      if (user) router.replace('/(tabs)' as const);
    } catch (e) {
      console.error(e);
      setError(getFriendlyErrorMessage(e, 'Could not sign in. Try again.'));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleOpenForgotPassword = () => {
    const typedEmail = getValues('email').trim();
    router.push({
      pathname: '/(auth)/forgot-password' as never,
      params: typedEmail ? { email: typedEmail } : undefined,
    } as never);
  };

  return (
    <ScreenWrapper edges={['top', 'bottom', 'left', 'right']}>
      <EditorialTopBar
        left={
          <EditorialText
            variant="h2"
            style={{ fontFamily: fonts.headingBold, letterSpacing: -0.4 }}
          >
            Postly
          </EditorialText>
        }
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'web' ? undefined : 'padding'}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: spacing.screen,
            paddingTop: spacing.xl,
            paddingBottom: spacing.xl,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={{ width: '100%', maxWidth: 440, alignSelf: 'center', flex: 1 }}>
            {/* Headline & 1-line subtitle */}
            <EditorialText
              accessibilityRole="header"
              variant="display"
              style={{ marginBottom: spacing.sm }}
            >
              Welcome back
            </EditorialText>
            <EditorialText variant="secondary" style={{ marginBottom: spacing.lg }}>
              Sign in to manage and publish across your channels.
            </EditorialText>

            {error ? (
              <EditorialNotice
                tone="error"
                message={error}
                onDismiss={() => setError(undefined)}
                style={{ marginBottom: spacing.lg }}
              />
            ) : null}

            {/* Continue with Google */}
            <EditorialOutlineButton
              title="Continue with Google"
              loading={googleLoading}
              disabled={loading}
              onPress={() => void handleGoogleLogin()}
              leftSlot={<GoogleMark size={18} color={colors.inkPrimary} />}
            />

            {/* Quiet hairline divider */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.md,
                marginVertical: spacing.lg,
              }}
            >
              <HairlineDivider style={{ flex: 1 }} />
              <EditorialText variant="meta" color={colors.inkMuted}>
                or with email
              </EditorialText>
              <HairlineDivider style={{ flex: 1 }} />
            </View>

            {/* Email input */}
            <Controller
              control={control}
              name="email"
              rules={{
                required: 'Email is required',
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: 'Enter a valid email address',
                },
              }}
              render={({ field: { onChange, onBlur, value } }) => (
                <EditorialInput
                  label="Email"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  autoCapitalize="none"
                  autoComplete="email"
                  keyboardType="email-address"
                  returnKeyType="next"
                  submitBehavior="submit"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                  placeholder="name@example.com"
                  error={errors.email?.message}
                  containerStyle={{ marginBottom: spacing.base }}
                />
              )}
            />

            {/* Password input with show/hide toggle and inline Forgot password? link */}
            <Controller
              control={control}
              name="password"
              rules={{
                required: 'Password is required',
                minLength: {
                  value: 6,
                  message: 'Password must be at least 6 characters',
                },
              }}
              render={({ field: { onChange, onBlur, value } }) => (
                <EditorialInput
                  ref={passwordRef}
                  label="Password"
                  labelRight={
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Forgot password?"
                      onPress={handleOpenForgotPassword}
                      disabled={busy}
                      hitSlop={{ top: 14, bottom: 14, left: 10, right: 6 }}
                      style={({ pressed }) => ({
                        justifyContent: 'center',
                        opacity: pressed ? 0.65 : 1,
                      })}
                    >
                      <EditorialText
                        variant="label"
                        color={colors.accent}
                      >
                        Forgot password?
                      </EditorialText>
                    </Pressable>
                  }
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="password"
                  returnKeyType="go"
                  onSubmitEditing={() => void handleSubmit(handleLogin)()}
                  placeholder="Enter your password"
                  error={errors.password?.message}
                  containerStyle={{ marginBottom: spacing.lg }}
                  rightAction={
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                      onPress={() => setShowPassword((prev) => !prev)}
                      style={({ pressed }) => ({
                        width: layout.touchMin,
                        height: layout.touchMin,
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: pressed ? 0.6 : 1,
                      })}
                    >
                      <Ionicons
                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={20}
                        color={colors.inkMuted}
                      />
                    </Pressable>
                  }
                />
              )}
            />

            {/* Primary Sign in CTA */}
            <EditorialPrimaryButton
              title="Sign in"
              loading={loading}
              disabled={googleLoading}
              onPress={() => void handleSubmit(handleLogin)()}
            />

            {/* Footer link */}
            <View style={{ marginTop: spacing.lg, alignItems: 'center' }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Create an account"
                onPress={() => router.push('/(auth)/signup' as const)}
                style={({ pressed }) => ({
                  minHeight: layout.touchMin,
                  paddingHorizontal: spacing.md,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? 0.65 : 1,
                })}
              >
                <EditorialText variant="secondary">New here? </EditorialText>
                <EditorialText variant="label" color={colors.accent}>
                  Create an account
                </EditorialText>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
}
