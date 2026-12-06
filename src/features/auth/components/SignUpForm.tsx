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
import type { SignUpFormValues } from '@/features/auth/types/auth.types';
import { colors, layout, spacing } from '@/theme/tokens';
import { getPasswordHint } from '@/utils/editorial-helpers';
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

export default function SignUpForm() {
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<SignUpFormValues>({
    defaultValues: {
      name: '',
      email: '',
      password: '',
    },
  });

  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const handleSignUp = async ({ name, email, password }: SignUpFormValues) => {
    setError(undefined);
    setLoading(true);
    try {
      await authService.signUp(email.trim(), password, name.trim());
      router.replace('/(tabs)' as const);
    } catch (e) {
      console.error(e);
      setError(
        getFriendlyErrorMessage(e, 'Could not create your account. Try again.'),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setError(undefined);
    setGoogleLoading(true);
    try {
      const user = await authService.signInWithGoogle();
      if (user) router.replace('/(tabs)' as const);
    } catch (e) {
      console.error(e);
      setError(
        getFriendlyErrorMessage(e, 'Could not create your account. Try again.'),
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <ScreenWrapper edges={['top', 'bottom', 'left', 'right']}>
      <EditorialTopBar
        onBack={() => {
          if (router.canGoBack()) {
            router.back();
          } else {
            router.replace('/(auth)/login' as const);
          }
        }}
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
            <EditorialText
              accessibilityRole="header"
              variant="display"
              style={{ marginBottom: spacing.sm }}
            >
              Create account
            </EditorialText>
            <EditorialText variant="secondary" style={{ marginBottom: spacing.lg }}>
              Set up your workspace to publish across platforms.
            </EditorialText>

            {error ? (
              <EditorialNotice
                tone="error"
                message={error}
                onDismiss={() => setError(undefined)}
                style={{ marginBottom: spacing.lg }}
              />
            ) : null}

            <EditorialOutlineButton
              title="Continue with Google"
              loading={googleLoading}
              disabled={loading}
              onPress={() => void handleGoogleSignUp()}
              leftSlot={<GoogleMark size={18} color={colors.inkPrimary} />}
            />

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

            <Controller
              control={control}
              name="name"
              rules={{
                required: 'Full name is required',
                minLength: {
                  value: 2,
                  message: 'Name must be at least 2 characters',
                },
              }}
              render={({ field: { onChange, onBlur, value } }) => (
                <EditorialInput
                  label="Full name"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  autoCapitalize="words"
                  autoComplete="name"
                  returnKeyType="next"
                  submitBehavior="submit"
                  onSubmitEditing={() => emailRef.current?.focus()}
                  placeholder="Alex Rivers"
                  error={errors.name?.message}
                  containerStyle={{ marginBottom: spacing.base }}
                />
              )}
            />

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
                  ref={emailRef}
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
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="new-password"
                  returnKeyType="go"
                  onSubmitEditing={() => void handleSubmit(handleSignUp)()}
                  placeholder="At least 6 characters"
                  helperText={getPasswordHint(value)}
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

            <EditorialPrimaryButton
              title="Create account"
              loading={loading}
              disabled={googleLoading}
              onPress={() => void handleSubmit(handleSignUp)()}
            />

            <View style={{ marginTop: spacing.lg, alignItems: 'center' }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Sign in to an existing account"
                onPress={() => router.replace('/(auth)/login' as const)}
                style={({ pressed }) => ({
                  minHeight: layout.touchMin,
                  paddingHorizontal: spacing.md,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? 0.65 : 1,
                })}
              >
                <EditorialText variant="secondary">
                  Already have an account?{' '}
                </EditorialText>
                <EditorialText variant="label" color={colors.accent}>
                  Sign in
                </EditorialText>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
}
