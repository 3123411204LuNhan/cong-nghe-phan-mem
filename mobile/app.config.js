module.exports = ({ config }) => {
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  const iosScheme = iosClientId?.match(/^([A-Za-z0-9-]+)\.apps\.googleusercontent\.com$/)?.[1];
  return {
    ...config,
    plugins: [
      ...(config.plugins ?? []),
      ...(iosScheme ? [["@react-native-google-signin/google-signin", { iosUrlScheme: `com.googleusercontent.apps.${iosScheme}` }]] : []),
    ],
  };
};
