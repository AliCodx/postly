import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => {
  const androidPackage = process.env.POSTLY_ANDROID_PACKAGE;
  const iosBundleIdentifier = process.env.POSTLY_IOS_BUNDLE_IDENTIFIER;
  const androidGoogleServicesFile = process.env.GOOGLE_SERVICES_JSON;
  const iosGoogleServicesFile = process.env.GOOGLE_SERVICE_INFO_PLIST;
  const androidGoogleAuthConfigured = Boolean(
    androidPackage && androidGoogleServicesFile,
  );
  const iosGoogleAuthConfigured = Boolean(
    iosBundleIdentifier && iosGoogleServicesFile,
  );

  const plugins: ExpoConfig['plugins'] = [...(config.plugins ?? [])];
  if (androidGoogleAuthConfigured || iosGoogleAuthConfigured) {
    plugins.push([
      'react-native-nitro-google-signin',
      {
        ...(androidGoogleAuthConfigured ? { androidGoogleServicesFile } : {}),
        ...(iosGoogleAuthConfigured ? { iosGoogleServicesFile } : {}),
      },
    ]);
  }

  return {
    ...config,
    name: config.name ?? 'postly',
    slug: config.slug ?? 'postly',
    version: config.version ?? '1.0.0',
    plugins,
    android: {
      ...config.android,
      ...(androidPackage ? { package: androidPackage } : {}),
      ...(androidGoogleAuthConfigured
        ? { googleServicesFile: androidGoogleServicesFile }
        : {}),
    },
    ios: {
      ...config.ios,
      ...(iosBundleIdentifier ? { bundleIdentifier: iosBundleIdentifier } : {}),
      ...(iosGoogleAuthConfigured
        ? { googleServicesFile: iosGoogleServicesFile }
        : {}),
    },
  };
};
