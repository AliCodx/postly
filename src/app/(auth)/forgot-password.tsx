import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import EditorialInput from '@/components/ui/EditorialInput';
import EditorialNotice from '@/components/ui/EditorialNotice';
import EditorialOutlineButton from '@/components/ui/EditorialOutlineButton';
import EditorialPrimaryButton from '@/components/ui/EditorialPrimaryButton';
import EditorialText from '@/components/ui/EditorialText';
import EditorialTopBar from '@/components/ui/EditorialTopBar';
import ScreenWrapper from '@/components/ui/ScreenWrapper';
import authService from '@/features/auth/services/auth-service';
import { colors, layout, radius, spacing } from '@/theme/tokens';
import { getFriendlyErrorMessage } from '@/utils/error-messages';

interface ForgotPasswordValues {
  email: string;
}

export default function ForgotPasswordScreen() {
  const { email: initialEmail } = useLocalSearchParams<{ email?: string }>();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordValues>({
    defaultValues: {
      email: typeof initialEmail === 'string' ? initialEmail : '',
    },
  });

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [sentToEmail, setSentToEmail] = useState<string | null>(null);
  const [resentNotice, setResentNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | undefined>();

  const handleSendReset = async ({ email }: ForgotPasswordValues) => {
    const cleanEmail = email.trim();
    setError(undefined);
    setResentNotice(null);
    setLoading(true);
    try {
      await authService.sendPasswordReset(cleanEmail);
      setSentToEmail(cleanEmail);
    } catch (e) {
      console.error(e);
      setError(
        getFriendlyErrorMessage(e, 'Could not send the reset email. Try again.'),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!sentToEmail) return;
    setError(undefined);
    setResentNotice(null);
    setResending(true);
    try {
      await authService.sendPasswordReset(sentToEmail);
      setResentNotice('A new reset link has been sent.');
    } catch (e) {
      console.error(e);
      setError(
        getFriendlyErrorMessage(e, 'Could not send the reset email. Try again.'),
      );
    } finally {
      setResending(false);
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
            {sentToEmail ? (
              <View>
                <View
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: radius.sharp,
                    borderWidth: layout.borderWidth,
                    borderColor: colors.borderStrong,
                    backgroundColor: colors.bgSubtle,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: spacing.lg,
                  }}
                >
                  <Ionicons
                    name="mail-outline"
                    size={22}
                    color={colors.inkPrimary}
                  />
                </View>

                <EditorialText
                  accessibilityRole="header"
                  variant="display"
                  style={{ marginBottom: spacing.sm }}
                >
                  Check your inbox
                </EditorialText>
                <EditorialText variant="secondary" style={{ marginBottom: spacing.lg }}>
                  If an email and password account exists for the address below, we have sent password reset instructions.
                </EditorialText>

                <View
                  style={{
                    borderTopWidth: layout.borderWidth,
                    borderBottomWidth: layout.borderWidth,
                    borderColor: colors.borderHairline,
                    paddingVertical: spacing.base,
                    marginBottom: spacing.lg,
                  }}
                >
                  <EditorialText variant="meta" style={{ marginBottom: spacing.xs }}>
                    Reset link sent to
                  </EditorialText>
                  <EditorialText variant="monoStrong">{sentToEmail}</EditorialText>
                </View>

                <EditorialText variant="meta" style={{ marginBottom: spacing.lg }}>
                  Check your spam folder if it does not arrive within a couple of minutes. Google-only accounts should sign in with Google.
                </EditorialText>

                {error ? (
                  <EditorialNotice
                    tone="error"
                    message={error}
                    onDismiss={() => setError(undefined)}
                    style={{ marginBottom: spacing.base }}
                  />
                ) : null}

                {resentNotice ? (
                  <EditorialNotice
                    tone="success"
                    message={resentNotice}
                    onDismiss={() => setResentNotice(null)}
                    style={{ marginBottom: spacing.base }}
                  />
                ) : null}

                <View style={{ gap: spacing.md }}>
                  <EditorialOutlineButton
                    title="Resend email"
                    loading={resending}
                    onPress={() => void handleResend()}
                  />
                  <EditorialPrimaryButton
                    title="Back to sign in"
                    onPress={() => router.replace('/(auth)/login' as const)}
                  />
                </View>

                <View style={{ marginTop: spacing.lg, alignItems: 'center' }}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Use a different email"
                    onPress={() => {
                      setSentToEmail(null);
                      setResentNotice(null);
                      setError(undefined);
                    }}
                    style={({ pressed }) => ({
                      minHeight: layout.touchMin,
                      paddingHorizontal: spacing.md,
                      alignItems: 'center',
                      justifyContent: 'center',
                      opacity: pressed ? 0.65 : 1,
                    })}
                  >
                    <EditorialText variant="label" color={colors.accent}>
                      Use a different email
                    </EditorialText>
                  </Pressable>
                </View>
              </View>
            ) : (
              <View>
                <EditorialText
                  accessibilityRole="header"
                  variant="display"
                  style={{ marginBottom: spacing.sm }}
                >
                  Reset password
                </EditorialText>
                <EditorialText variant="secondary" style={{ marginBottom: spacing.lg }}>
                  Enter the email address for your account and we will send a password reset link. Google-only accounts should sign in with Google.
                </EditorialText>

                {error ? (
                  <EditorialNotice
                    tone="error"
                    message={error}
                    onDismiss={() => setError(undefined)}
                    style={{ marginBottom: spacing.lg }}
                  />
                ) : null}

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
                      returnKeyType="send"
                      onSubmitEditing={() => void handleSubmit(handleSendReset)()}
                      placeholder="name@example.com"
                      error={errors.email?.message}
                      containerStyle={{ marginBottom: spacing.lg }}
                    />
                  )}
                />

                <EditorialPrimaryButton
                  title="Send reset link"
                  loading={loading}
                  onPress={() => void handleSubmit(handleSendReset)()}
                />
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
}
